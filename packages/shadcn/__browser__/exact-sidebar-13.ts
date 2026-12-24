import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { gate, MAX_OVER, type Cell } from '@culmjs/ui-base'
import { PIN_SLACK } from './exact-style.ts'
import { CAUSE_ABOVE, refPage, SIDEBAR_TODOS, type Pins } from './exact-sidebar.ts'

// sidebar-13 (a settings dialog that holds a sidebar): the closed page (the trigger centred in a page the height of the screen), and the open dialog by a real click on the trigger, as the dialog's content alone and as the whole page under the overlay, at 1280, 834 and 390 px, light and dark.
// shadcn's page opens the dialog on load (`useState(true)`), the reference is the static markup of the open dialog (R7); the kit's dialog opens by a click, which the browser answers with a modal <dialog> in the top layer and its own ::backdrop.
export function sidebar13Suite(style: StyleName, o: { pins?: Pins; cause?: string } = {}) {
  for (const w of Object.values(o.pins ?? {})) for (const v of Object.values(w)) for (const n of [v.light ?? 0, v.dark ?? 0]) if (n > CAUSE_ABOVE) assert.ok(o.cause, `${style} sidebar-13: a pin of ${n} needs a named, proved cause`)
  for (const t of SIDEBAR_TODOS) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  let closed: string
  let open: string
  let page: string
  before(async () => {
    // all three pages with the scrollbar hidden: after the gate's switch to dark a classic one stays light in the kit (gap sidebar-dark-scrollbar, asserted in sidebar-behaviour), 6 thousand pixels that hid other faults
    const bare = (h: string) => h.replace('</head>', '<style>*{scrollbar-width:none!important}</style></head>')
    closed = bare(await refPage(style, 'sidebar-13'))
    open = bare(await refPage(style, 'sidebar-13-open'))
    const site = emptySite('Ada', look)
    site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
    const r = insertBlock(registry, 'shadcn.sidebar-13', 'default', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    page = bare(compiled.html)
  })
  const fails = (label: string, cells: Cell[]) =>
    cells.flatMap((c) => {
      if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label}@sidebar-13 ${c.width} ${c.scheme} ${c.state} ${c.over}`)
      const pinned = o.pins?.[label]?.[c.width]?.[c.scheme]
      const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
      return c.over > limit ? [`${c.width}px ${c.scheme}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
    })
  const screen = 'main > div > :nth-child(1)'
  test(`${style} shadcn.sidebar-13: the closed page (the trigger) matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: closed, culm: page, selector: screen, states: ['rest'], edge: true })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails('closed', cells), [])
  })
  const TRIGGER = `${screen} > button`
  test(`${style} shadcn.sidebar-13: the open dialog (a click on the trigger) matches shadcn's content in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: open, culm: page, selector: '[data-slot=dialog-content], dialog', states: ['rest'], edge: true, click: [TRIGGER], settle: 700 })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails('content', cells), [])
  })
  test(`${style} shadcn.sidebar-13: the whole page under the open dialog's overlay matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: open, culm: page, selector: 'body', states: ['rest'], edge: true, click: [TRIGGER], settle: 700 })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails('page', cells), [])
  })
}
