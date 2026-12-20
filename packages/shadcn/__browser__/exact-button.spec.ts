import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']
// button.html: children 1-6 are the variants at size default, 7-14 the sizes at variant default
const nth = (n: number) => `main > div > :nth-child(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('button.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function button(id: string, variant: string, size: string, linked: boolean): Node {
  const r = insertBlock(registry, 'shadcn.button', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [key, value] of [['variant', variant], ['size', size], ['label', 'Button']] as const) {
    const s = applySetting(registry, root, key, value)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // an icon size holds one icon and no words, as shadcn's icon buttons hold one svg
  root.props = { ...root.props, ...(linked ? { link: { page: '/' } } : {}), ...(size.startsWith('icon') ? { icon: 'star', iconOnly: true } : {}) }
  return root
}

/** The 14 buttons of button.html in the same column: padding 24, gap 16, aligned to the start. */
function culmPage(linked = true): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  root.children = [...VARIANTS.map((v) => [v, 'default']), ...SIZES.map((s) => ['default', s])].map(([v, s], i) => button(`b${i + 1}`, v, s, linked))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

// The browser draws its own focus outline on :focus-visible (an <a>'s auto outline; core's 2px brand outline on a <button>), and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected) to turn it off.
// So the cells are measured on a page where a test stylesheet removes it: the ring, border and shadow, which the block does set, are what is compared.
// The outline itself is a gap (SOURCE.md, Gaps: outline-none) and has its todo below.
const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

// Cells core cannot express (SOURCE.md, Gaps), each with its todo below. A `dark` layer is written after the state layers at the same weight, so a variant whose dark layer sets
// the property its hover (or focus) layer sets shows no change in dark: dark:hover:bg-input/50 and dark:hover:bg-accent/50 over dark:bg-input/30 and nothing, dark:focus-visible:ring-destructive/40.
// (shadcn's destructive shows no hover change in dark either: dark:bg-destructive/60 comes after hover:bg-destructive/90 at the same weight, so that cell is exact.)
const GAP = (variant: string, c: Cell) =>
  c.scheme === 'dark' && ((c.state === 'hover' && ['outline', 'ghost'].includes(variant)) || (c.state === 'focus-visible' && variant === 'destructive'))

for (const [i, variant] of VARIANTS.entries()) {
  test(`shadcn.button ${variant} at size default matches shadcn in every cell`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest', 'hover'] })
    assert.equal(cells.length, 12)
    assert.deepEqual(fails(cells.filter((c) => !GAP(variant, c))), [])
  })
  // the focus cells on a page where a test stylesheet removes the browser's own outline (gap outline-none)
  test(`shadcn.button ${variant} focus ring and border match shadcn with the browser outline removed`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference, culm: noOutline(culmPage()), selector: nth(i + 1), states: ['focus-visible'] })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails(cells.filter((c) => !GAP(variant, c))), [])
  })
}

test.todo('gap dark-after-state: outline and ghost show no hover change in dark (dark:hover:bg-input/50, dark:hover:bg-accent/50)')
test.todo('gap dark-after-state: destructive in dark keeps the light focus ring (dark:focus-visible:ring-destructive/40)')
test.todo('gap outline-none: the browser draws its focus outline over the ring on every variant (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))')
test.todo('gap has-[>svg]: a button holding an icon and a label keeps px-4, not px-3, and the icon adds its own 0.5em margin to the 8px gap')

for (const [i, size] of SIZES.entries()) {
  test(`size ${size} matches`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(VARIANTS.length + i + 1), states: ['rest'] })
    assert.deepEqual(fails(cells), [])
  })
}

async function withPage(html: string, width: number, run: (page: Awaited<ReturnType<typeof openPage>>) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
  await writeFile(join(dir, 'index.html'), html)
  const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, width, 844)
  try {
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

test("a form's submit button is 36px tall at 390: core's form button rule (min-height 44px, a currentColor border) gives way", async () => {
  const r = insertBlock(registry, 'shadcn.form', 'contact', 'f1')
  assert.ok(r.ok)
  const site = emptySite('Ada', look)
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  await withPage(compiled.html, 390, async (page) => {
    const box = await page.eval<{ h: number; border: string }>(`(() => { const b = document.querySelector('button[type=submit]'); return { h: b.getBoundingClientRect().height, border: getComputedStyle(b).borderTopWidth } })()`)
    assert.deepEqual(box, { h: 36, border: '0px' })
  })
})

test('a default button is 36px tall at 390', async () => {
  await withPage(culmPage(), 390, async (page) => {
    const h = await page.eval<number>(`document.querySelector(${JSON.stringify(nth(1))}).getBoundingClientRect().height`)
    assert.equal(h, 36)
  })
})

test("a linkless button compiles to <button type=button>, takes Tab focus, and matches the linked one's pixels", { timeout: 180_000 }, async () => {
  await withPage(culmPage(false), 390, async (page) => {
    const tag = await page.eval<string>(`(() => { const b = document.querySelector(${JSON.stringify(nth(1))}); return b.tagName + ':' + b.getAttribute('type') })()`)
    assert.equal(tag, 'BUTTON:button')
    await page.focusVisible(nth(1))
    assert.equal(await page.eval<boolean>(`document.querySelector(${JSON.stringify(nth(1))}).matches(':focus-visible')`), true)
  })
  const states: State[] = ['rest', 'hover', 'focus-visible']
  const cells = await gate({ reference: noOutline(culmPage(true)), culm: noOutline(culmPage(false)), selector: nth(1), states })
  assert.deepEqual(fails(cells), [])
})

// The owner saw the label spill out of the square icon sizes: a size alone, set through the block's settings, must draw its icon and no visible label, with the owner's long label, in both schemes, at 390 px too.
test('each icon size draws an icon and no visible label, at 390 px too', { timeout: 180_000 }, async () => {
  const site = emptySite('Ada', look)
  const kids = ['icon', 'icon-xs', 'icon-sm', 'icon-lg'].map((size, i) => {
    const r = insertBlock(registry, 'shadcn.button', 'default', `i${i}`)
    assert.ok(r.ok)
    let root = r.root
    for (const [key, value] of [['label', 'Get started now'], ['size', size]] as const) {
      const s = applySetting(registry, root, key, value)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    return root
  })
  site.pages[0].root.children = kids
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  for (const width of [1280, 390])
    for (const scheme of ['light', 'dark'] as const)
      await withPage(compiled.html, width, async (page) => {
        await page.setScheme(scheme)
        const bad = await page.eval<string[]>(`[...document.querySelectorAll('button')].flatMap((b) => {
          const r = b.getBoundingClientRect()
          const out = []
          if (!b.querySelector('svg')) out.push('no svg in ' + b.className)
          if (Math.abs(r.width - r.height) > 0.5) out.push('not square: ' + r.width + ' x ' + r.height)
          for (const n of b.childNodes) {
            if (n.nodeType === 3 && n.textContent.trim()) out.push('bare text ' + n.textContent)
            if (n.nodeType !== 1 || n.tagName === 'svg') continue
            const c = n.getBoundingClientRect(), hidden = c.width <= 1 && c.height <= 1
            if (!hidden) out.push('label visible ' + n.textContent + (c.left < r.left || c.right > r.right ? ' outside the button' : ''))
          }
          return out
        })`)
        assert.deepEqual(bad, [], `${width} px ${scheme}`)
      })
})

// The gate compares two pages that carry the same 150 ms transition, so equal figures cannot show that a shot is settled. This asserts it: right after a hover or a focus a transition is running and the colour is not yet its end value;
// after the gate's own SETTLE_MS (read from compare.ts, so lowering it under the duration fails here) nothing is running and the colour is the end value.
test("a hover or a focus is mid-transition at once and settled after the gate's SETTLE_MS", { timeout: 180_000 }, async () => {
  const settle = Number(/const SETTLE_MS = (\d+)/.exec(readFileSync(new URL('../../base/gate/compare.ts', import.meta.url), 'utf8'))![1])
  assert.ok(settle >= 150 + 100, `SETTLE_MS ${settle} must outlast the 150 ms transition`)
  const sel = JSON.stringify(nth(1))
  const probe = `(() => { const b = document.querySelector(${sel}); const cs = getComputedStyle(b); return { running: document.getAnimations().filter((a) => a instanceof CSSTransition && a.playState === 'running' && a.effect.target === b).length, bg: cs.backgroundColor, shadow: cs.boxShadow } })()`
  type Probe = { running: number; bg: string; shadow: string }
  await withPage(noOutline(culmPage(false)), 1280, async (page) => {
    const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${sel}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const rest = await page.eval<Probe>(probe)
    await page.hover(rect.x, rect.y)
    const early = await page.eval<Probe>(probe)
    assert.ok(early.running > 0, 'a hover starts a transition on the button')
    await wait(settle)
    const hovered = await page.eval<Probe>(probe)
    assert.equal(hovered.running, 0, 'no transition is running after SETTLE_MS')
    assert.notEqual(hovered.bg, rest.bg, 'the hover colour is the end value')
    assert.notEqual(early.bg, hovered.bg, 'right after the hover the colour is not yet the end value')
    await wait(1000)
    assert.equal((await page.eval<Probe>(probe)).bg, hovered.bg, 'the colour after SETTLE_MS is the final one')
    // focus-visible: the ring is a box-shadow, which transition-all also moves
    await page.hover(1, 1)
    await wait(settle)
    await page.focusVisible(nth(1))
    assert.ok((await page.eval<Probe>(probe)).running > 0, 'a focus starts a transition on the button')
    await wait(settle)
    const focused = await page.eval<Probe>(probe)
    assert.equal(focused.running, 0)
    await wait(1000)
    assert.equal((await page.eval<Probe>(probe)).shadow, focused.shadow, 'the ring after SETTLE_MS is the final one')
    assert.notEqual(focused.shadow, 'none')
  })
})
