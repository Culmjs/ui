import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell, type State } from '@culmjs/ui-base'
import { PIN_SLACK, type Gap } from './exact-style.ts'

// The exact specs of a popup block (shadcn.popover, hover-card, tooltip, dropdown-menu) in one style: the kit's page against the style's reference page (packages/base/gate/reference/shadcn[-<style>]/<page>.html),
// 1280, 834 and 390 px, light and dark, MAX_OVER 10. A reference page is static markup with the popup open (R7); the kit's popup is reached the way a visitor reaches it: `click` is a real mouse click on a selector of the Culm page, or `reach` runs a step in the page
// (a hover or a focus is not a click, and the gate blurs and moves the pointer away before each shot: a popup that a hover shows is held open by the state it writes, see `hold`).
const dirOf = (s: StyleName) => (s === 'new-york' ? 'shadcn' : `shadcn-${s}`)
const REF = (style: StyleName) => new URL(`../../base/gate/reference/${dirOf(style)}/`, import.meta.url)
/** `css`: a file of reference/shadcn/ added to the theme, as build-style-reference.ts's PageEntry names it (shadcn's scroll-fade and shimmer utilities) */
export const refPage = (style: StyleName, name: string, css?: string) => buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8') + (css ? `\n${readFileSync(new URL(css, REF('new-york')), 'utf8')}` : ''))

/** `main > div > :nth-child(n)`: the n-th cell of the page's column (the reference's wrapper, the kit's block). */
export const nth = (n: number) => `main > div > :nth-child(${n})`

/** The card inside the placed box of a hover card or a tooltip (the kit's panel is a transparent frame with the card as its first child; the reference's content has a `-content` slot): one selector for both pages. */
export const card = (n: number) => `${nth(n)} > [data-slot$=-content], ${nth(n)} > :nth-child(2)`

export type PopupCell = {
  name: string
  /** one selector for both pages: `reference, culm` (only one of them matches on a page) */
  selector: string
  states?: State[]
  focus?: string
  /** selectors of the Culm page clicked with a real mouse click, in order, before the shots */
  click?: string[]
  /** the selector the hover state moves the pointer to (a tooltip is held open by the pointer on its trigger) */
  hover?: string
}
export type PopupSuite = {
  /** changes the compiled page before the shots (scroll-area runs its island in it) */
  html?: (page: string) => string
  /** `shadcn.popover` */
  block: string
  /** the reference file, without `.html` */
  page: string
  /** the page's extra css file (refPage) */
  css?: string
  /** the column's `items-*`: start (the default) or center (a hover card and a tooltip sit centred on the trigger) */
  align?: 'start' | 'center'
  /** the vertical margin of each block, top and bottom (the reference's `my-10` or `mb-40`): room for a tooltip or a menu */
  margin?: number | [number, number]
  /** one entry per child of the column: the look and settings of the block */
  blocks: { look: string; set?: Record<string, string> }[]
  cells: PopupCell[]
  /** the pinned count of a cell core cannot draw in this style: `(cell name, cell)` */
  gap?: Gap
  todos?: string[]
  /** the kit's page as it is shot (a block whose popup a module opens: the module run in it) */
  finish?: (html: string) => string
}

/** A pin table by cell name, then scheme: `popupPins({ 'closed trigger': { light: 48, dark: 18 } })` is a `Gap`; the count is the same at every width. */
export const popupPins = (table: Record<string, { light: number; dark: number }>): Gap => (name, c) => table[name]?.[c.scheme]

const failures = (cells: Cell[], pin: (c: Cell) => number | undefined, label: string) =>
  cells.flatMap((c) => {
    const pinned = pin(c)
    if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
    const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
  })

/** The page of the blocks in a column, padded 24 and 16 apart, aligned to the start (the reference column is `flex flex-col items-start gap-4 p-6`). */
export function popupPage(style: StyleName, suite: Pick<PopupSuite, 'block' | 'blocks' | 'align' | 'margin'>, edit: (root: Node, i: number) => void = () => {}, dir?: 'rtl'): string {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const site = emptySite('Ada', look)
  if (dir) site.languages = [{ code: 'ar', dir }]
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16, align: suite.align ?? 'start' } }
  root.children = suite.blocks.map((b, i) => {
    const r = insertBlock(registry, suite.block, b.look, `p${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let node = r.root as Node
    for (const [k, v] of Object.entries(b.set ?? {})) {
      const s = applySetting(registry, node, k, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      node = s.root as Node
    }
    if (suite.margin) node.style = { ...node.style, base: { ...node.style!.base, margin: Array.isArray(suite.margin) ? [suite.margin[0], 0, suite.margin[1], 0] : [suite.margin, 0, suite.margin, 0] } }
    edit(node, i)
    return node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

export function popupSuite(style: StyleName, suite: PopupSuite): { page: () => string; reference: () => string } {
  let reference = ''
  let page = ''
  before(async () => {
    reference = await refPage(style, suite.page, suite.css)
    page = (suite.html ?? ((h: string) => h))(popupPage(style, suite))
    page = suite.finish?.(page) ?? page
  })
  const gap = suite.gap ?? (() => undefined)
  for (const cell of suite.cells)
    test(`${style} ${suite.page}: ${cell.name} matches shadcn in every cell`, { timeout: 240_000 }, async () => {
      const states = cell.states ?? ['rest']
      const cells = await gate({ reference, culm: page, selector: cell.selector, states, ...(cell.focus ? { focus: cell.focus } : {}), ...(cell.click ? { click: cell.click } : {}), ...(cell.hover ? { hover: cell.hover } : {}) })
      assert.equal(cells.length, 6 * states.length)
      assert.deepEqual(failures(cells, (c) => gap(cell.name, c), `${style} ${cell.name}`), [])
    })
  for (const t of suite.todos ?? []) test.todo(t)
  return { page: () => page, reference: () => reference }
}
