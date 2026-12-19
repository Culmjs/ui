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

/** The gaps of the sidebar and its screens (SOURCE.md, README and the stable plan carry the same text; the pilot report has it). */
export const SIDEBAR_TODOS = [
  "gap sidebar-key-shortcut: shadcn toggles the sidebar on Ctrl/Cmd+B; core has no key trigger (TriggerEvent is click, hover, enter-view, leave-view, submit, scroll). Ask: `on: 'key'` with a chord",
  "gap sidebar-remember: shadcn keeps the open state in a cookie (`sidebar_state`, 7 days) and reads it on the server; a block state does not outlive the page. A site value (`keep: 'visits'`) does, with two triggers (one shown per value) and a flash on load (the value is read by a script); the block cannot declare the value",
  "gap sidebar-group-hover-reveal: SidebarMenuAction showOnHover shows its button when the row is hovered or focused inside; core has no hover layer that reaches a child, so the action is always drawn (its box is shadcn's; the reference at rest has it clear)",
  "gap sidebar-sheet-scroll-lock: Radix's sheet locks the page scroll while it is open; a modal dialog layer does not (measured: scrollY moved to 120 with the sheet open)",
  "gap sidebar-sheet-close-duration: shadcn's sheet opens in 500 ms and closes in 300 ms; core's opening transition has one length, and WebKit draws no closing at all (core's display none)",
  "gap sidebar-sr-only: the sheet and the aside are named by a text of 1 px, opacity 0 (core has no visually hidden text, and a dialog needs a name); the text range of a site (11 to 96) is why it is 11 px",
  "gap sidebar-nav-landmark: a column is div, section, article or aside, never nav; the sidebar's menus are lists in an aside (shadcn's are lists in a div)",
  "gap sidebar-rail-cursor: the rail has the pointer cursor where shadcn's is w-resize, and is in the tab order where shadcn's is tabindex -1; its line is a hover gradient, and the strip at the screen's edge keeps shadcn's fill under the pointer but not its 2 px line beside it",
  "gap sidebar-phone-copy: a node cannot be a column on a desktop and a dialog layer on a phone, so the sheet holds a second copy of the sidebar (ids start with m): the elements and the css double (a page of its own: 1.5 KB for the demo, 3.0 KB for sidebar-01, 11.0 KB for sidebar-07), and a setting writes both",
  "gap sidebar-anchor-one-opener: an anchored layer has one opener, so each project row has its own menu (three menus where shadcn has three too, but one panel could serve them) and each icon item its own tooltip (2.5 KB of css each)",
  "gap sidebar-lg-text: a size-lg menu button (version, team, user) holds two lines of text; core's button has one label and shapes, so the second line is a text placed behind the button and the fill under the pointer is the row's; there is no fill while the menu is open (data-[state=open]:bg-sidebar-accent)",
  "gap sidebar-svh: shadcn's page is min-h-svh and the sidebar h-svh; core takes vh (the page with a phone's address bar hidden)",
  "gap sidebar-tab-offcanvas: a closed offcanvas sidebar is off the screen and its links stay in the tab order, as shadcn's do",
  "gap sidebar-css-ceiling: sidebar-01 (21.7 KB in New York) and sidebar-07 (39.9 KB) are over core's 16,000 B per page; the demo (11.0 KB) and sidebar-03 (14.5 KB) fit",
  "gap sidebar-dark-scrollbar: the reference pages have no color-scheme, so their content scrollbar stays light in dark; the kit's follows the scheme (New York's sidebar-01 and -03 pin 12.6 and 13.1 thousand pixels in dark for it)",
]
export type Pins = Record<string, Record<number, { light?: number; dark?: number }>>
export function sidebarSuite(style: StyleName, name: string, o: { pins?: Pins; todos?: string[]; look?: string } = {}) {
  for (const t of [...SIDEBAR_TODOS, ...(o.todos ?? [])]) test.todo(t)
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
