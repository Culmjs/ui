import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'
import { PIN_SLACK } from './exact-style.ts'

// The exact spec of the sidebar and its screens (shadcn.sidebar, sidebar-01, -03, -07) in a style: the whole page of the kit against the style's page (reference/shadcn[-style]/<name>.html and <name>-collapsed.html), flush with the viewport, at 1280, 834 and 390 px, light and dark.
// The open sidebar is the block as inserted. The collapsed one is reached by a real click on the desktop trigger (the reference page is the static markup with `data-state="collapsed"`); the sidebar is a phone's sheet below 768 px, so the collapsed cells run at 1280 and 834 only (at 390 the desktop sidebar is not drawn in either state).
const dirOf = (style: StyleName) => new URL(`../../base/gate/reference/${style === 'new-york' ? 'shadcn' : `shadcn-${style}`}/`, import.meta.url)
// the pages use shadcn's `no-scrollbar` utility, which the style theme does not define (reference/shadcn/sidebar-utilities.css)
const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, dirOf(style)), 'utf8'), readFileSync(new URL('theme.css', dirOf(style)), 'utf8') + '\n' + readFileSync(new URL('sidebar-utilities.css', dirOf('new-york')), 'utf8'))

export type Pins = Record<string, Record<number, { light?: number; dark?: number }>>
export function sidebarSuite(style: StyleName, name: string, o: { pins?: Pins; todos?: string[]; look?: string } = {}) {
  for (const t of o.todos ?? []) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const block = name === 'sidebar' ? 'shadcn.sidebar' : `shadcn.${name}`
  let open: string
  let collapsed: string
  let page: string
  before(async () => {
    open = await refPage(style, name)
    collapsed = await refPage(style, `${name}-collapsed`)
    page = culmPage()
  })
  function culmPage(): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, block, o.look ?? 'default', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  const fails = (label: string, cells: Cell[]) =>
    cells.flatMap((c) => {
      if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label} ${c.width} ${c.scheme} ${c.state} ${c.over}`)
      const pinned = o.pins?.[label]?.[c.width]?.[c.scheme]
      const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
      return c.over > limit ? [`${c.width}px ${c.scheme}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
    })
  const screen = 'main > div > :nth-child(1)'
  test(`${style} shadcn.${name}: the open page matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: open, culm: page, selector: screen, states: ['rest'], edge: true })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails('open', cells), [])
  })
  test(`${style} shadcn.${name}: the collapsed page (a click on the trigger) matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: collapsed, culm: page, selector: screen, states: ['rest'], edge: true, click: ['button[data-s-on="click:toggle:shown"]'], settle: 500, widths: [1280, 834] })
    assert.equal(cells.length, 4)
    assert.deepEqual(fails('collapsed', cells), [])
  })
  return { culmPage }
}
