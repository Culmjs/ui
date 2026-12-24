import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'
import { PIN_SLACK, type Pin } from './exact-style.ts'

// The exact spec of shadcn.drawer in a style: the kit's open drawer against the style's drawer-open.html (new-york: reference/shadcn/, vaul; nova: reference/shadcn-nova/, vaul; rhea: reference/shadcn-rhea/, Base UI).
// The drawer is flush with the bottom edge, so the gate clips with its padding stopped at the edge (`edge`), and the slide takes 500 ms, so it reads the box 700 ms after the click (`settle`).
const dirOf = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, dirOf(style)), 'utf8'), readFileSync(new URL('theme.css', dirOf(style)), 'utf8'))

/** The parts of the open drawer: the selector of each on the reference page and on the Culm one. */
export const PARTS = (style: StyleName) => {
  const rhea = style === 'rhea'
  const refSheet = rhea ? '[data-slot=drawer-popup]' : '[data-slot=drawer-content]'
  const refInner = rhea ? '[data-slot=drawer-popup] > [data-slot=drawer-content] > :nth-child(1)' : '[data-slot=drawer-content] > :nth-child(2)'
  const culmInner = 'dialog > div > :nth-child(2)'
  const inner = (tail: string) => `${refInner}${tail}, ${culmInner}${tail}`
  return {
    sheet: `${refSheet}, dialog > div`,
    handle: '[data-slot=drawer-content] > :nth-child(1), dialog > div > :nth-child(1)',
    header: inner(' > :nth-child(1)'),
    title: inner(' > :nth-child(1) > :nth-child(1)'),
    description: inner(' > :nth-child(1) > :nth-child(2)'),
    stepper: inner(' > :nth-child(2) > :nth-child(1)'),
    decrease: inner(' > :nth-child(2) > :nth-child(1) > :nth-child(1)'),
    goal: inner(' > :nth-child(2) > :nth-child(1) > :nth-child(2) > :nth-child(1)'),
    unit: inner(' > :nth-child(2) > :nth-child(1) > :nth-child(2) > :nth-child(2)'),
    increase: inner(' > :nth-child(2) > :nth-child(1) > :nth-child(3)'),
    chart: inner(' > :nth-child(2) > :nth-child(2)'),
    footer: inner(' > :nth-child(3)'),
    submit: inner(' > :nth-child(3) > :nth-child(1)'),
    cancel: inner(' > :nth-child(3) > :nth-child(2)'),
  }
}

/** `gap(part, cell)`: the pinned count of a cell core cannot draw in this style, or `undefined` for a cell that must be exact. */
export type DrawerGap = (part: string, cell: Cell) => Pin

export function drawerSuite(style: StyleName, opts: { gap?: DrawerGap; todos?: string[] } = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let open: string
  let closed: string
  before(async () => {
    open = await refPage(style, 'drawer-open')
    closed = await refPage(style, 'drawer')
  })
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, 'shadcn.drawer', 'default', 'd1')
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
  const parts = PARTS(style)
  // the buttons are measured at keyboard focus too (their ring is shadcn's `focus-visible:ring-3`)
  const FOCUSABLE = ['decrease', 'increase', 'submit', 'cancel']
  for (const [name, selector] of Object.entries(parts)) {
    if (name === 'handle' && style === 'rhea') continue // rhea's drawer has no handle: the node is hidden
    test(`${style} shadcn.drawer: the open ${name} matches shadcn in every cell`, { timeout: 240_000 }, async () => {
      const states = FOCUSABLE.includes(name) ? (['rest', 'focus-visible'] as const) : (['rest'] as const)
      const cells = await gate({ reference: open, culm: culmPage(), selector, states: [...states], click: ['main button'], edge: true, settle: 700 })
      assert.equal(cells.length, 6 * states.length)
      assert.deepEqual(fails(name, cells), [])
    })
  }
  test(`${style} shadcn.drawer: the closed trigger matches shadcn in every cell`, { timeout: 180_000 }, async () => {
    const cells = await gate({ reference: closed, culm: culmPage(), selector: 'main button', states: ['rest', 'focus-visible'] })
    assert.equal(cells.length, 12)
    assert.deepEqual(fails('trigger', cells), [])
  })
  return { culmPage, registry, look }
}
