import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { themes } from '../src/themes.ts'
import { openPage, type Page } from './chrome.ts'

// WCAG contrast over [r, g, b] 0-255, local: core does not export `contrast`.
const lum = (rgb: number[]) => rgb.map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const registry = createRegistry()
registry.use(ui)
const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive']
const buttons: Node[] = VARIANTS.map((v, i) => {
  const r = insertBlock(registry, 'ui.button', 'default', `b${i}`)
  assert.ok(r.ok)
  const s = applySetting(registry, r.root, 'variant', v)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  const l = applySetting(registry, s.root, 'label', `btn-${v}`) // the label is how the test finds the button
  assert.ok(l.ok)
  return l.root
})
const dialog = insertBlock(registry, 'ui.dialog', 'default', 'dlg')
assert.ok(dialog.ok)
const FILLED = ['button default', 'button secondary', 'button destructive', 'dialog trigger'] // secondary is a soft tint (accentSoft, then line): the nearest readable-text fills still sit near the page, so its floor is lower
const targets = [...VARIANTS.map((v) => `button ${v}`), 'dialog trigger']

let dir: string
let page: Page

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-ui-themes-'))
  for (const t of themes) {
    const site = emptySite('t', t)
    site.pages[0].root.children = [...buttons, dialog.root]
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok)
    await writeFile(join(dir, `${t.id}.html`), c.html)
  }
  page = await openPage('about:blank', 800, 600)
  await page.send('DOM.enable')
  await page.send('CSS.enable')
})

after(async () => {
  await page?.close()
  await rm(dir, { recursive: true, force: true })
})

// Computed colour as [r, g, b], through a canvas so color-mix() results come back as plain sRGB.
const READ = (el: string) => `(() => {
  const cx = document.createElement('canvas').getContext('2d')
  const rgb = (v) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = v; cx.fillRect(0, 0, 1, 1); return Array.from(cx.getImageData(0, 0, 1, 1).data) }
  const el = ${el}
  const color = rgb(getComputedStyle(el).color).slice(0, 3)
  let n = el, bg = [0, 0, 0, 0]
  while (n && (bg = rgb(getComputedStyle(n).backgroundColor))[3] === 0) n = n.parentElement
  const probe = document.createElement('i')
  probe.style.color = 'var(--s-bg)'
  document.querySelector('.s-site').appendChild(probe)
  const page = rgb(getComputedStyle(probe).color).slice(0, 3)
  probe.remove()
  // opacity fades the text and the fill together, so both are blended over the page before they are compared
  const o = Number(getComputedStyle(el).opacity)
  const mix = (c) => c.map((v, i) => o * v + (1 - o) * page[i])
  return { color: mix(color), bg: mix(bg.slice(0, 3)), page, opacity: o, css: getComputedStyle(el).color + ' on ' + getComputedStyle(n || el).backgroundColor + ', opacity ' + o }
})()`

for (const t of themes) {
  test(`${t.id}: every button reads (contrast >= 4.5) at rest and on hover, light and dark`, async () => {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${t.id}.html`)).href })
    await new Promise((r) => setTimeout(r, 300))
    await page.eval(`document.querySelectorAll('a, button').forEach((b) => {
      const t = b.textContent.trim()
      b.dataset.t = t.startsWith('btn-') ? 'button ' + t.slice(4) : t === 'Open dialog' ? 'dialog trigger' : ''
    })`)
    const failures: string[] = []
    const rest: Record<string, number[]> = {}
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      for (const target of targets) {
        const sel = `[data-t="${target}"]`
        for (const state of ['rest', 'hover']) {
          const { root } = await page.send('DOM.getDocument')
          const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel })
          assert.ok(nodeId, `no element for ${target} (${sel})`)
          await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: state === 'hover' ? ['hover'] : [] })
          await new Promise((r) => setTimeout(r, 400)) // let any transition settle
          const got = await page.eval<{ color: number[]; bg: number[]; page: number[]; opacity: number; css: string }>(READ(`document.querySelector(${JSON.stringify(sel)})`))
          const c = contrast(got.color, got.bg)
          console.log(`${t.id} ${scheme} ${target} ${state}: ${c.toFixed(2)} (${got.css})`)
          if (c < 4.5) failures.push(`${scheme} ${target} ${state}: ${c.toFixed(2)} (${got.css})`)
          // A filled button must still show its shape against the page, at rest and on hover.
          if (FILLED.includes(target)) {
            const edge = contrast(got.bg, got.page)
            console.log(`${t.id} ${scheme} ${target} ${state} fill vs page: ${edge.toFixed(2)}`)
            if (state === 'rest') rest[`${scheme} ${target}`] = got.bg
            else if (got.bg.every((v, i) => Math.abs(v - rest[`${scheme} ${target}`][i]) < 0.5)) failures.push(`${scheme} ${target}: the hover fill is the same as at rest`)
            if (edge < (target === 'button secondary' ? (state === 'hover' ? 1.3 : 1.1) : 1.5)) failures.push(`${scheme} ${target} ${state}: fill vs page ${edge.toFixed(2)}`)
          }
        }
      }
    }
    assert.deepEqual(failures, [])
  })
}
