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
import { openPage, type Page } from '@culmjs/ui-base'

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
// the form blocks: a contact form with a required tick box (posts as subject, free in `contact`)
const form = insertBlock(registry, 'ui.form', 'contact', 'frm')
assert.ok(form.ok)
const tick = applySetting(registry, (() => { const c = insertBlock(registry, 'ui.checkbox', 'default', 'tick'); assert.ok(c.ok); return c.root })(), 'required', true)
assert.ok(tick.ok)
form.root.children!.splice(3, 0, tick.root)
// a required select (shares the posted name `name` with the text field, which a select may) and, in a second form, a required radio group
const sel = applySetting(registry, (() => { const c = insertBlock(registry, 'ui.select', 'default', 'sel'); assert.ok(c.ok); return c.root })(), 'required', true)
assert.ok(sel.ok)
const selName = applySetting(registry, sel.root, 'posts', 'name')
assert.ok(selName.ok)
form.root.children!.splice(3, 0, selName.root)
const form2 = insertBlock(registry, 'ui.form', 'signup', 'frm2')
assert.ok(form2.ok)
const radio = applySetting(registry, (() => { const c = insertBlock(registry, 'ui.radio-group', 'default', 'rad'); assert.ok(c.ok); return c.root })(), 'required', true)
assert.ok(radio.ok)
form2.root.children!.splice(1, 0, radio.root)
// a badge of each variant and an alert of each, found by their words
const notices: Node[] = [
  ['ui.badge', 'soft', 'bdg-soft'], ['ui.badge', 'outline', 'bdg-outline'], ['ui.badge', 'danger', 'bdg-danger'], ['ui.alert', 'info', 'alt-info'], ['ui.alert', 'danger', 'alt-danger'],
].map(([b, v, words], i) => {
  const r = insertBlock(registry, b, 'default', `n${i}`)
  assert.ok(r.ok)
  let root = applySetting(registry, r.root, 'variant', v)
  assert.ok(root.ok)
  const set = (k: string, val: string) => { const x = applySetting(registry, (root as { root: Node }).root, k, val); assert.ok(x.ok, x.ok ? '' : JSON.stringify(x.problems)); root = x }
  if (b === 'ui.badge') set('label', words)
  else { set('title', `${words} title`); set('body', `${words} body`) }
  return (root as { root: Node }).root
})
// a stat: its muted label and delta, and its ink value, sit on the page
const stat = insertBlock(registry, 'ui.stat', 'single', 'stat')
assert.ok(stat.ok)
let statRoot = stat.root
for (const [k, v] of [['label', 'stat-label'], ['value', 'stat-value'], ['delta', 'stat-delta']]) {
  const x = applySetting(registry, statRoot, k, v)
  assert.ok(x.ok)
  statRoot = x.root
}
notices.push(statRoot)
// an accordion: the first summary and its answer, on the page (the answer is in the DOM even while the item is closed)
const acc = insertBlock(registry, 'ui.accordion', 'faq', 'acc')
assert.ok(acc.ok)
let accRoot = acc.root
for (const [k, v] of [['question1', 'acc-question'], ['answer1', 'acc-answer']]) {
  const x = applySetting(registry, accRoot, k, v)
  assert.ok(x.ok)
  accRoot = x.root
}
notices.push(accRoot)
// a table: the header cell's words on accentSoft, a body cell's words on the page
const tbl = insertBlock(registry, 'ui.table', 'simple', 'tbl')
assert.ok(tbl.ok)
const wordsAt = (n: Node, id: string, words: string): void => {
  if (n.id === id) n.props = { ...n.props, runs: [{ text: words }] }
  n.children?.forEach((c) => wordsAt(c, id, words))
}
wordsAt(tbl.root, 'tbl.r0c0t', 'tbl-head')
wordsAt(tbl.root, 'tbl.r1c0t', 'tbl-body')
notices.push(tbl.root)
// a progress bar: its label and "70%" on the page, and the fill (value 70) inside the track
const prog = insertBlock(registry, 'ui.progress', 'static', 'prog')
assert.ok(prog.ok)
let progRoot = prog.root
for (const [k, v] of [['label', 'prog-label'], ['valueText', 'prog-value']]) {
  const x = applySetting(registry, progRoot, k, v)
  assert.ok(x.ok)
  progRoot = x.root
}
notices.push(progRoot)
// the reading look draws the same track and fill, so its pair is measured too
const reading = insertBlock(registry, 'ui.progress', 'reading', 'rdg')
assert.ok(reading.ok)
notices.push(reading.root)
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
    const f = emptySite('t', t)
    f.pages[0].root.children = [form.root, form2.root]
    const fc = compilePage(f, 'home', { registry })
    assert.ok(fc.ok, fc.ok ? '' : JSON.stringify(fc.problems))
    await writeFile(join(dir, `form-${t.id}.html`), fc.html)
    const n = emptySite('t', t)
    n.pages[0].root.children = notices
    const nc = compilePage(n, 'home', { registry })
    assert.ok(nc.ok, nc.ok ? '' : JSON.stringify(nc.problems))
    await writeFile(join(dir, `notice-${t.id}.html`), nc.html)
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

for (const t of themes) {
  test(`${t.id}: every badge, alert, stat, accordion, table and progress text reads (contrast >= 4.5) on its fill, light and dark`, async () => {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, `notice-${t.id}.html`)).href })
    await new Promise((r) => setTimeout(r, 300))
    // one data-w per leaf element, named by its words, so a lookup does not depend on the tag
    await page.eval(`document.querySelectorAll('.s-site *').forEach((e) => { if (!e.children.length && e.textContent.trim()) e.dataset.w = e.textContent.trim() })`)
    const failures: string[] = []
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      await new Promise((r) => setTimeout(r, 400))
      for (const words of ['bdg-soft', 'bdg-outline', 'bdg-danger', 'alt-info title', 'alt-info body', 'alt-danger title', 'alt-danger body', 'stat-label', 'stat-value', 'stat-delta', 'acc-question', 'acc-answer', 'tbl-head', 'tbl-body', 'prog-label', 'prog-value']) {
        const got = await page.eval<{ color: number[]; bg: number[]; css: string }>(READ(`document.querySelector('[data-w=${JSON.stringify(words)}]')`))
        const c = contrast(got.color, got.bg)
        console.log(`${t.id} ${scheme} ${words}: ${c.toFixed(2)} (${got.css})`)
        if (c < 4.5) failures.push(`${scheme} ${words}: ${c.toFixed(2)} (${got.css})`)
      }
    }
    assert.deepEqual(failures, [])
  })
}

// The progress fill is a graphic, not text: it must show against its track at 3:1 (WCAG 1.4.11). Both looks: the static bar, then the reading bar.
const FILLS = ['static', 'reading']
for (const t of themes) {
  test(`${t.id}: each progress fill shows against its track (contrast >= 3), light and dark`, async () => {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, `notice-${t.id}.html`)).href })
    await new Promise((r) => setTimeout(r, 300))
    // a fill is a childless 8px box that is the only child of its track
    assert.equal(await page.eval(`(() => { let i = 0; document.querySelectorAll('div').forEach((d) => { if (!d.children.length && d.parentElement.children.length === 1 && d.offsetHeight === 8) d.dataset.fill = ${JSON.stringify(FILLS)}[i++] }); return i })()`), FILLS.length)
    const failures: string[] = []
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      await new Promise((r) => setTimeout(r, 400))
      for (const look of FILLS) {
        const FILL = `document.querySelector('[data-fill=${look}]')`
        const fill = await page.eval<{ bg: number[]; css: string }>(READ(FILL))
        const track = await page.eval<{ bg: number[]; css: string }>(READ(`${FILL}.parentElement`))
        const c = contrast(fill.bg, track.bg)
        console.log(`${t.id} ${scheme} ${look} progress fill vs track: ${c.toFixed(2)} (${fill.css} / ${track.css})`)
        if (c < 3) failures.push(`${scheme} ${look} fill vs track: ${c.toFixed(2)} (${fill.css} / ${track.css})`)
      }
    }
    assert.deepEqual(failures, [])
  })
}

// A control's focus or invalid ring (a spread-only box-shadow: colour and spread), its border width, and the page colour, as plain sRGB through a canvas.
const RING = (el: string) => `(() => {
  const cx = document.createElement('canvas').getContext('2d')
  const rgb = (v) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = v; cx.fillRect(0, 0, 1, 1); return Array.from(cx.getImageData(0, 0, 1, 1).data).slice(0, 3) }
  const el = ${el}
  const probe = document.createElement('i')
  probe.style.color = 'var(--s-bg)'
  document.querySelector('.s-site').appendChild(probe)
  const page = rgb(getComputedStyle(probe).color)
  probe.remove()
  const cs = getComputedStyle(el)
  const m = /^(rgba?\\([^)]*\\))\\s+(-?[\\d.]+)px\\s+(-?[\\d.]+)px\\s+(-?[\\d.]+)px\\s+(-?[\\d.]+)px$/.exec(cs.boxShadow)
  return { ring: m ? rgb(m[1]) : page, spread: m ? parseFloat(m[5]) : 0, blur: m ? parseFloat(m[4]) : 0, width: parseFloat(cs.borderTopWidth), page, css: cs.boxShadow + ', border ' + cs.borderTopWidth }
})()`

const EMAIL = `document.querySelector('input[name=email]')`
const TICK = `document.querySelector('input[name=subject]').closest('label')`
const SELECT = `document.querySelector('select')`
const RADIO = `document.querySelector('input[type=radio]').closest('fieldset')`
type Ring = { ring: number[]; spread: number; blur: number; width: number; page: number[]; css: string }

const LABELS = [
  ['label Name', `document.querySelector('input[name=name]').closest('label')`],
  ['label Email', `${EMAIL}.closest('label')`],
  ['label Message', `document.querySelector('textarea').closest('label')`],
  ['label tick box', TICK],
] as const

for (const t of themes) {
  test(`${t.id}: form labels read (>= 4.5), and the focus and invalid rings show against the page (>= 3), light and dark`, async () => {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, `form-${t.id}.html`)).href })
    await new Promise((r) => setTimeout(r, 300))
    const failures: string[] = []
    const scheme = (s: string) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: s }] })
    const row = (s: string, label: string, c: number, min: number) => {
      console.log(`${t.id} ${s} ${label}: ${c.toFixed(2)}`)
      if (c < min) failures.push(`${s} ${label}: ${c.toFixed(2)} < ${min}`)
    }
    // focus is read before the submit: an invalid control's red border comes later in the cascade and would hide the focus one
    for (const s of ['light', 'dark']) {
      await scheme(s)
      for (const [name, el] of LABELS) {
        const got = await page.eval<{ color: number[]; page: number[] }>(READ(el))
        row(s, name, contrast(got.color, got.page), 4.5)
      }
      // the kit's focus layer is a 2px ring (box-shadow), not a border: the border keeps its width, so nothing shifts
      for (const [name, el, forced] of [['focus email', EMAIL, 'focus-visible'], ['focus select', SELECT, 'focus-visible'], ['focus tick box', TICK, 'focus-within'], ['focus radio group', RADIO, 'focus-within']] as const) {
        await page.eval(`(${el}).dataset.f = '1'`)
        const { root } = await page.send('DOM.getDocument')
        const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-f]' })
        const rest = await page.eval<Ring>(RING(el))
        await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [forced] })
        const got = await page.eval<Ring>(RING(el))
        await page.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] })
        await page.eval(`delete (${el}).dataset.f`)
        if (got.spread !== 2 || got.blur !== 0) failures.push(`${s} ${name}: shadow is ${got.css}, not the 2px focus ring`)
        if (got.width !== rest.width) failures.push(`${s} ${name}: border width moves from ${rest.width} to ${got.width}`)
        row(s, name, contrast(got.ring, got.page), 3)
      }
    }
    // empty required fields: submitting sets :user-invalid on the email, select, tick box and radio group
    await page.eval(`document.querySelectorAll('form').forEach((f) => f.requestSubmit())`)
    for (const s of ['light', 'dark']) {
      await scheme(s)
      for (const [name, el, sel] of [['invalid email', EMAIL, 'input[name=email]'], ['invalid select', SELECT, 'select'], ['invalid tick box', TICK, 'input[name=subject]'], ['invalid radio group', RADIO, 'input[type=radio]']] as const) {
        assert.equal(await page.eval(`document.querySelector('${sel}').matches(':user-invalid')`), true, `${name} is not :user-invalid`)
        const got = await page.eval<Ring>(RING(el))
        if (got.spread !== 2 || got.blur !== 0) failures.push(`${s} ${name}: shadow is ${got.css}, not the 2px invalid ring`)
        if (got.width > 1) failures.push(`${s} ${name}: border grew to ${got.width}`)
        row(s, name, contrast(got.ring, got.page), 3)
      }
    }
    assert.deepEqual(failures, [])
  })
}
