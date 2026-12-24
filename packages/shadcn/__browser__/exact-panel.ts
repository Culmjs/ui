import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'
import { PIN_SLACK, type Pin } from './exact-style.ts'

// The exact spec of a block whose popup is a state panel (shadcn.menubar, shadcn.navigation-menu): the kit's open block against the style's `<name>-open.html`, part by part, and its closed block against `<name>.html`.
// A part is a selector for the reference page and one for the Culm page, joined by a comma (each page matches only its own). The popup is open in the kit by a click on `click` (the trigger), and the open page is static markup.
const dirOf = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, dirOf(style)), 'utf8'), readFileSync(new URL('theme.css', dirOf(style)), 'utf8'))

/** `only`: the styles this part is checked in (a part a style does not draw has no cell there) */
export type Part = { selector: string; states?: ('rest' | 'hover' | 'focus-visible')[]; only?: StyleName[]; /** the widths this part is checked at: one wider than the phone has no 390 px cell */ widths?: number[]; /** the selector the focus-visible state tabs to, where the clipped part is not the focusable one (a row with a link over it) */ focus?: string }
/** `gap(part, cell)`: the pinned count of a cell core cannot draw in this style, or `undefined` for a cell that must be exact. */
export type PanelGap = (part: string, cell: Cell) => Pin

export function panelSuite(name: string, style: StyleName, opts: { open: Record<string, Part>; closed: Record<string, Part>; click: string[]; gap?: PanelGap; todos?: string[]; settle?: number }) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let open: string
  let closed: string
  before(async () => {
    open = await refPage(style, `${name}-open`)
    closed = await refPage(style, name)
  })
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, `shadcn.${name}`, 'default', 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const fails = (part: string, cells: Cell[]) =>
    cells.flatMap((c) => {
      const pinned = gap(part, c)
      if (process.env.CULM_PINS && (c.over > MAX_OVER || pinned !== undefined)) console.log(`PIN ${part} ${c.state} ${c.scheme} ${c.width} ${c.over} pinned=${pinned ?? ''}`)
      const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
      return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
    })
  for (const [partName, part] of Object.entries(opts.open)) {
    if (part.only && !part.only.includes(style)) continue
    const states = part.states ?? ['rest']
    test(`${style} shadcn.${name}: the open ${partName} matches shadcn in every cell`, { timeout: 240_000 }, async () => {
      const cells = await gate({ reference: open, culm: culmPage(), selector: part.selector, states, click: opts.click, settle: opts.settle ?? 700, ...(part.widths ? { widths: part.widths } : {}), ...(part.focus ? { focus: part.focus } : {}) })
      assert.equal(cells.length, 2 * (part.widths ?? [1, 2, 3]).length * states.length)
      assert.deepEqual(fails(partName, cells), [])
    })
  }
  for (const [partName, part] of Object.entries(opts.closed)) {
    if (part.only && !part.only.includes(style)) continue
    const states = part.states ?? ['rest']
    test(`${style} shadcn.${name}: the closed ${partName} matches shadcn in every cell`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: closed, culm: culmPage(), selector: part.selector, states, ...(part.focus ? { focus: part.focus } : {}) })
      assert.equal(cells.length, 6 * states.length)
      assert.deepEqual(fails(`closed ${partName}`, cells), [])
    })
  }
  return { culmPage, registry, look }
}
