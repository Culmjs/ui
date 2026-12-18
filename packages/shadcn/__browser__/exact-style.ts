import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'

// The exact specs of a style other than New York: the kit's build for the style against the style's reference page (packages/base/gate/reference/shadcn-<style>/),
// the same cells, widths and limit as the New York specs (exact-button.spec.ts, exact-card.spec.ts). One thin spec file per style and block calls these.
const REF = (style: string) => new URL(`../../base/gate/reference/shadcn-${style}/`, import.meta.url)
const refPage = (style: string, name: string) => buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8'))

const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
const SIZES = ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']
// button.html: children 1-6 are the variants at size default, 7-14 the sizes at variant default
const nth = (n: number) => `main > div > :nth-child(${n})`
const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

// The browser draws its own focus outline on :focus-visible and a node has no outline decl to turn it off (SOURCE.md, gap outline-none): the focus cells are measured with it removed on both pages.
const noOutline = (html: string) => html.replace('</head>', '<style>*:focus-visible{outline:none!important}</style></head>')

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

/** A cell core cannot draw in a style, named in the spec as a `test.todo` and in SOURCE.md: it is left out of the comparison. */
export type GapFilter = (variant: string, cell: Cell) => boolean

// The nova and rhea button is inset by the width of the border shadcn draws transparent (`border border-transparent bg-clip-padding`; core cannot clip a fill), so its own box is 2 px smaller than shadcn's
// and the gate, which shoots the element's box on both pages, would compare two sizes. The specs put each button in a plain column: the wrapper's box is the button's border box in shadcn's terms.
export function buttonSuite(style: StyleName, opts: { gap?: GapFilter; defaultHeight: number; todos?: string[]; wrap?: boolean; keepOutline?: boolean }) {
  // New York has no outline decl in its focus layer, so the browser's own shows over the ring and the spec removes it; nova writes its own outline, which must stay
  const bare = opts.keepOutline ? (h: string) => h : noOutline
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const gap = opts.gap ?? (() => false)
  // the button itself, which takes the focus: shadcn's is the cell, Culm's is inside the wrapper
  const inner = (n: number) => (opts.wrap ? `${nth(n)}:is(a, button), ${nth(n)} > :is(a, button)` : nth(n))
  let reference: string
  before(async () => {
    reference = await refPage(style, 'button')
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
    root.children = [...VARIANTS.map((v) => [v, 'default']), ...SIZES.map((s) => ['default', s])].map(([v, s], i) => {
      const b = button(`b${i + 1}`, v, s, linked)
      return opts.wrap ? { id: `w${i + 1}`, kind: 'column', name: 'Box', slot: {}, children: [b] } : b
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }

  for (const [i, variant] of VARIANTS.entries()) {
    test(`${style} shadcn.button ${variant} at size default matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), focus: inner(i + 1), states: ['rest', 'hover'] })
      assert.equal(cells.length, 12)
      assert.deepEqual(fails(cells.filter((c) => !gap(variant, c))), [])
    })
    test(`${style} shadcn.button ${variant} focus ring and border match shadcn with the browser outline removed`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: bare(culmPage()), selector: nth(i + 1), focus: inner(i + 1), states: ['focus-visible'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(fails(cells.filter((c) => !gap(variant, c))), [])
    })
  }
  for (const t of opts.todos ?? []) test.todo(t)

  for (const [i, size] of SIZES.entries()) {
    test(`${style} size ${size} matches`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(VARIANTS.length + i + 1), focus: inner(VARIANTS.length + i + 1), states: ['rest'] })
      assert.deepEqual(fails(cells), [])
    })
  }

  test(`${style}: a default button is ${opts.defaultHeight}px tall at 390, margin and all`, async () => {
    await withPage(culmPage(), 390, async (page) => {
      const h = await page.eval<number>(`(() => { const b = document.querySelector(${JSON.stringify(inner(1))}); const m = getComputedStyle(b); return b.getBoundingClientRect().height + parseFloat(m.marginTop) + parseFloat(m.marginBottom) })()`)
      assert.equal(h, opts.defaultHeight)
    })
  })

  test(`${style}: a linkless button compiles to <button type=button>, takes Tab focus, and matches the linked one's pixels`, { timeout: 180_000 }, async () => {
    await withPage(culmPage(false), 390, async (page) => {
      const tag = await page.eval<string>(`(() => { const b = document.querySelector(${JSON.stringify(inner(1))}); return b.tagName + ':' + b.getAttribute('type') })()`)
      assert.equal(tag, 'BUTTON:button')
      await page.focusVisible(inner(1))
      assert.equal(await page.eval<boolean>(`document.querySelector(${JSON.stringify(inner(1))}).matches(':focus-visible')`), true)
    })
    const states: State[] = ['rest', 'hover', 'focus-visible']
    const cells = await gate({ reference: bare(culmPage(true)), culm: bare(culmPage(false)), selector: nth(1), focus: inner(1), states })
    assert.deepEqual(fails(cells), [])
  })

  test(`${style}: each icon size draws an icon and no visible label, at 390 px too`, { timeout: 180_000 }, async () => {
    const site = emptySite('Ada', look)
    site.pages[0].root.children = ['icon', 'icon-xs', 'icon-sm', 'icon-lg'].map((size, i) => {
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
              if (!hidden) out.push('label visible ' + n.textContent)
            }
            return out
          })`)
          assert.deepEqual(bad, [], `${width} px ${scheme}`)
        })
  })

  // shadcn's `active:translate-y-px`: core's `pressed` layer (`:active`) with `move`. A real mouse press on the button.
  test(`${style}: pressing a button moves it down 1 px (active:translate-y-px), and not before`, { timeout: 120_000 }, async () => {
    await withPage(bare(culmPage(false)), 1280, async (page) => {
      const sel = JSON.stringify(inner(1))
      const top = () => page.eval<number>(`document.querySelector(${sel}).getBoundingClientRect().top`)
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
      const rect = await page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(${sel}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
      const rest = await top()
      await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y })
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
      await wait(400)
      const pressed = await top()
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: rect.x, y: rect.y, button: 'left', clickCount: 1 })
      await wait(400)
      assert.equal(pressed - rest, 1, 'pressed: 1 px lower')
      assert.equal((await top()) - rest, 0, 'released: back')
    })
  })
}

export function cardSuite(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  // card.html: child 1 is the card with a footer button, child 2 the same with a CardAction
  const COMPOSITIONS = [
    { name: 'title, description, content and footer button', look: 'with-action' },
    { name: 'the same with a CardAction', look: 'with-card-action' },
  ]
  let reference: string
  before(async () => {
    reference = await refPage(style, 'card')
  })

  /** The two cards of card.html in the same column: padding 24, gap 16, stretched to the column. */
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    root.children = COMPOSITIONS.map((c, i) => {
      const r = insertBlock(registry, 'shadcn.card', c.look, `c${i + 1}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    })
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }

  for (const [i, c] of COMPOSITIONS.entries()) {
    test(`${style} shadcn.card shadcn-neutral ${c.name} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference, culm: culmPage(), selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6) // 3 widths x 2 schemes
      assert.deepEqual(fails(cells), [])
    })
  }
  return { culmPage, registry, look }
}
