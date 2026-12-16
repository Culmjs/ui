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

// The browser draws its own focus outline on :focus-visible (an <a>'s auto outline; core's 2px brand outline on a <button>), and a node has no outline decl to turn it off.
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
test.todo('gap outline-none: the browser draws its focus outline over the ring on every variant (a node has no outline decl)')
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

// The owner saw the label spill out of the square icon sizes: a size alone, set through the block's settings, must draw its icon and no visible label, at 390 too.
test('each icon size draws an icon and no visible label, at 390 px too', { timeout: 180_000 }, async () => {
  const site = emptySite('Ada', look)
  const kids = ['icon', 'icon-xs', 'icon-sm', 'icon-lg'].map((size, i) => {
    const r = insertBlock(registry, 'shadcn.button', 'default', `i${i}`)
    assert.ok(r.ok)
    const s = applySetting(registry, r.root, 'size', size)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    return s.root
  })
  site.pages[0].root.children = kids
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  for (const width of [1280, 390]) {
    await withPage(compiled.html, width, async (page) => {
      const bad = await page.eval<string[]>(`[...document.querySelectorAll('main button, button')].flatMap((b) => {
        const r = b.getBoundingClientRect()
        const out = []
        if (!b.querySelector('svg')) out.push('no svg in ' + b.className)
        for (const n of b.childNodes) {
          if (n.nodeType === 3 && n.textContent.trim()) out.push('bare text ' + n.textContent)
          if (n.nodeType !== 1 || n.tagName === 'svg') continue
          const c = n.getBoundingClientRect(), hidden = c.width <= 1 && c.height <= 1
          if (!hidden) out.push('label visible ' + n.textContent + (c.left < r.left || c.right > r.right ? ' outside the button' : ''))
        }
        return out
      })`)
      assert.deepEqual(bad, [], `${width} px`)
    })
  }
})
