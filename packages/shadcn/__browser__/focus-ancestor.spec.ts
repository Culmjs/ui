// gap focus-mark-on-ancestor: four controls remove their outline and draw only `RING_ELSEWHERE` (nothing to see); the ring a visitor sees is an ancestor's `focusWithin`. This is the proof that it is there.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// [block, look, settings, the focused child, the styles where its ring is an ancestor's]: New York's item link draws its own ring
const PLACES: [string, string, [string, string][], string, StyleName[]][] = [
  ['item', 'default', [['linked', 'link']], 'a[href]', ['nova', 'rhea']],
  ['attachment', 'default', [['trigger', 'show']], 'a[href]', ['new-york', 'nova', 'rhea']],
  ['input-group', 'start', [], 'input:not([type=hidden]):not([tabindex])', ['new-york', 'nova', 'rhea']],
  ['input-group', 'textarea', [], 'textarea', ['new-york', 'nova', 'rhea']],
  ['chart-pie-interactive', 'default', [], 'button[popovertarget]', ['new-york', 'nova', 'rhea']],
]

/** An ancestor's shadow layers that show (spread 1 px or more, alpha 0.1 or more), run in the page. */
const RINGS = `(e) => { const out = []; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) for (const l of getComputedStyle(p).boxShadow.split(/,(?![^(]*\\))/)) {
  const lengths = [...l.replace(/[a-z-]+\\([^)]*\\)/g, '').matchAll(/-?[\\d.]+px/g)].map((m) => parseFloat(m[0]))
  const alpha = /\\/\\s*([\\d.]+)\\)/.exec(l)?.[1] ?? /rgba\\([^)]*,\\s*([\\d.]+)\\)/.exec(l)?.[1] ?? 1
  if (lengths[3] >= 1 && Number(alpha) >= 0.1) out.push(l.trim()) } return out }`

/** The child as the page shows it: the first match that has a box. */
const EL = (child: string) => `[...document.querySelectorAll(${JSON.stringify(child)})].find((e) => e.getBoundingClientRect().width > 0)`

let page: Page
let dir = ''
let n = 0
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-ancestor-'))
  page = await openPage('about:blank', 1280, 900)
})
after(async () => {
  await page?.close()
  await rm(dir, { recursive: true, force: true })
})

/** Whether keyboard focus on the child makes an ancestor draw a ring it does not draw without focus, per scheme. `plant` takes the ancestors' `focusWithin` away. */
async function marked(style: StyleName, [block, look, settings, child]: (typeof PLACES)[number], plant: boolean): Promise<boolean[]> {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const r = insertBlock(registry, `shadcn.${block}`, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root: Node = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, k)
    root = s.root
  }
  root = structuredClone(root)
  const strip = (x: Node) => { delete (x.style as { focusWithin?: unknown } | undefined)?.focusWithin; x.children?.forEach(strip) }
  if (plant) strip(root)
  const site = emptySite('Ada', { ...plugin.looks!.find((l) => l.id === 'shadcn-neutral')!, dark: 'auto' })
  site.pages[0].root.style = { base: { padding: 24 } }
  site.pages[0].root.children = [block === 'input-group' ? ({ kind: 'form', id: 'fm1', name: 'Form', slot: {}, props: { formId: 'f1' }, children: [root] } as unknown as Node) : root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const file = join(dir, `${++n}.html`)
  await writeFile(file, compiled.html)
  const out: boolean[] = []
  for (const scheme of ['light', 'dark']) {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: scheme }] })
    await page.send('Page.navigate', { url: pathToFileURL(file).href })
    for (let t = 0; t < 200 && !(await page.eval<boolean>(`location.pathname.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); t++) await new Promise((q) => setTimeout(q, 25))
    for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
    const rest = await page.eval<string[]>(`(() => { document.activeElement?.blur(); return (${RINGS})(${EL(child)}) })()`)
    await page.eval(`${EL(child)}.focus({ focusVisible: true })`)
    await new Promise((q) => setTimeout(q, 600))
    const focused = await page.eval<{ visible: boolean; rings: string[] }>(`(() => { const e = ${EL(child)}; return { visible: e.matches(':focus-visible'), rings: (${RINGS})(e) } })()`)
    assert.ok(focused.visible, `${style} ${block} ${look}: the child is not focus-visible`)
    out.push(focused.rings.some((x) => !rest.includes(x)))
  }
  return out
}

for (const place of PLACES)
  for (const style of place[4]) {
    test(`${style} ${place[0]} ${place[1]}: keyboard focus on the child draws a ring on an ancestor, light and dark`, { timeout: 60_000 }, async () => {
      assert.deepEqual(await marked(style, place, false), [true, true])
    })
    test(`${style} ${place[0]} ${place[1]}: the check fails without the ancestor's focusWithin (plant)`, { timeout: 60_000 }, async () => {
      assert.deepEqual(await marked(style, place, true), [false, false])
    })
  }

// Forced colours drop every shadow, the row's ring with it: the chart's select shows its own button there, and core's outline with it. At rest the button has no opacity.
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} chart-pie-interactive: under forced colours keyboard focus on the Select still shows, light and dark`, { timeout: 60_000 }, async () => {
    const registry = createRegistry()
    const plugin = makePlugin(style)
    registry.use(plugin)
    const r = insertBlock(registry, 'shadcn.chart-pie-interactive', 'default', 'b1')
    assert.ok(r.ok)
    const site = emptySite('Ada', { ...plugin.looks!.find((l) => l.id === 'shadcn-neutral')!, dark: 'auto' })
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    const file = join(dir, `${++n}.html`)
    await writeFile(file, compiled.html)
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: scheme }, { name: 'forced-colors', value: 'active' }] })
      await page.send('Page.navigate', { url: pathToFileURL(file).href })
      for (let t = 0; t < 200 && !(await page.eval<boolean>(`location.pathname.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); t++) await new Promise((q) => setTimeout(q, 25))
      for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      const box = await page.eval<{ x: number; y: number; width: number; height: number }>(`(() => { window.E = document.querySelector('button[popovertarget]'); E.scrollIntoView({ block: 'center' }); E.blur(); const q = E.parentElement.getBoundingClientRect(); return { x: q.x - 8, y: q.y - 8, width: q.width + 16, height: q.height + 16 } })()`)
      await new Promise((q) => setTimeout(q, 400))
      const rest = await page.shot(box)
      await page.eval('E.focus({ focusVisible: true })')
      await new Promise((q) => setTimeout(q, 600))
      assert.notEqual(await page.shot(box), rest, `${style} ${scheme}: focus changes no pixel`)
    }
    await page.send('Emulation.setEmulatedMedia', { features: [] })
  })
