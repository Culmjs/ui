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
export const refPage = (style: StyleName, name: string) => buildReference(readFileSync(new URL(`${name}.html`, dirOf(style)), 'utf8'), readFileSync(new URL('theme.css', dirOf(style)), 'utf8') + '\n' + readFileSync(new URL('sidebar-utilities.css', dirOf('new-york')), 'utf8'))

/** The gaps of the sidebar and its screens (SOURCE.md, README and the stable plan carry the same text; the pilot report has it). */
export const SIDEBAR_TODOS = [
  "gap sidebar-mail-order: choosing a folder in sidebar-09 shuffles the mails and keeps 5 to 10 of them; core has no random choice or reorder, so the list keeps its ten mails in order (the title, the fill and the open sidebar follow the folder as shadcn's do; `sidebar-behaviour` asserts the list is unchanged, so it fails when this closes)",
  "gap sidebar-nested-phone: in sidebar-09's phone sheet shadcn's classes shrink the rail's buttons below their icons (`px-1.5` in the group and `px-2.5` in a 49 px rail) and leave the logo in a half-clipped `size-lg` button; the kit draws the desktop's 32 px squares there. Read from the classes: no reference page draws the sheet",
  "gap sidebar-switch-track-dark: shadcn's dark unchecked track is `input` at 80 % (`dark:data-[state=unchecked]:bg-input/80`) in New York and Nova; the kit draws `input` itself, 7 levels lighter (58 for 51, 309 px in sidebar-09). `switchValues.off.dark` in `src/styles/tick.ts` holds shadcn's value and `switchKit` never reads it: the palette is full (32 of 32). `sidebar-behaviour` asserts the difference, so it fails when this closes.",
  "gap sidebar-classic-mail-width: where the browser draws classic scrollbars, New York's sidebar-09 shows shadcn's mail list 7 px wider than the kit's (307 for 300: shadcn's scrollbar is half cut off by the sidebar's edge and the switch, the search field and the dates sit 7 px further right). Nova and Rhea hide the bar. The width depends on the machine's scrollbar, which a layer cannot ask about. `sidebar-behaviour` forces classic bars and asserts the 7 px.",
  "gap sidebar-rail-half: In sidebar-08 the outer half of the rail (x 256 to 262) lies under the inset card, so a click there does nothing; shadcn's rail answers from 248 to 262. Raising the sidebar above the card fixes the click and costs 2,135 px in light. `sidebar-behaviour` asserts it.",
  "gap sidebar-rtl-ends: Right to left (`dir=rtl`), the kit mirrors a row's action and chevron to the row's left edge (core's `end` is logical); shadcn at the pinned commit places them with `right-1` and `ml-auto` in a left-to-right flex order and keeps them on the right. Not changed: the kit's side is the right-to-left reading. `sidebar-behaviour` asserts both.",
  "gap sidebar-key-shortcut: shadcn toggles the sidebar on Ctrl/Cmd+B; core has no key trigger (TriggerEvent is click, hover, enter-view, leave-view, submit, scroll). Ask: `on: 'key'` with a chord",
  "gap sidebar-remember: shadcn keeps the open state in the `sidebar_state` cookie (7 days) and reads it on the server. The kit leaves the remembered state out on purpose: a block's state does not outlive the page. A site value (`keep: 'visits'`) with two triggers does remember it (measured with core's `/_culm/live.js` served: the click sets the value and a reload keeps it), but the page paints open and then closes on every load (a flash), and the block cannot declare the value. So the sidebar always starts open, and the guides say so.",
  "gap sidebar-group-hover-reveal: shadcn hides a row's action until the row is hovered or focused inside (`md:opacity-0 group-hover/menu-item:opacity-100`). The project dots of sidebar-07, -08 and -16 follow that (the row's button draws them in its own colour, the action over it takes the pointer). sidebar-10's rows have an emoji behind the button, so its dots, chevrons and pluses are drawn clear (opacity 0) on a desktop and shown while the pointer or the focus is on the button itself: the row's hover does not reveal them (core has no hover layer that reaches a child). In the phone's sheet every one is drawn, as shadcn's classes say.",
  "gap sidebar-sheet-scroll-lock: Radix's sheet locks the page scroll while it is open; a modal dialog layer does not (measured: scrollY moved to 120 with the sheet open)",
  "gap sidebar-sheet-close-duration: shadcn's sheet opens in 500 ms and closes in 300 ms; core's opening transition has one length, and WebKit draws no closing at all (core's display none)",
  "gap sidebar-sr-only: the sheet and the aside are named by a text of 1 px, opacity 0 (core has no visually hidden text, and a dialog needs a name); the text range of a site (11 to 96) is why it is 11 px",
  "gap sidebar-nav-landmark: a column is div, section, article or aside, never nav; the sidebar's menus are lists in an aside (shadcn's are lists in a div) The block is the whole page body, so the `aside` and its navigation are inside the page's `<main>`; in shadcn `main` is the inset only.",
  "gap sidebar-rail-cursor: the rail has the pointer cursor where shadcn's is w-resize, and is in the tab order where shadcn's is tabindex -1; its line is a hover gradient, and the strip at the screen's edge keeps shadcn's fill under the pointer but not its 2 px line beside it",
  "gap sidebar-phone-copy: a node cannot be a column on a desktop and a dialog layer on a phone, so the sheet holds a second copy of the sidebar (ids start with m): the elements and the css double (a page of its own: 1.5 KB for the demo, 3.0 KB for sidebar-01, 11.0 KB for sidebar-07), and a setting writes both",
  "gap sidebar-anchor-one-opener: an anchored layer has one opener, so each project row has its own menu (three menus where shadcn has three too, but one panel could serve them) and each icon item its own tooltip (2.5 KB of css each)",
  "gap sidebar-lg-text: a size-lg menu button (version, team, user) holds two lines of text; core's button has one label and shapes, so the second line is a text placed behind the button and the fill under the pointer is the row's; there is no fill while the menu is open (data-[state=open]:bg-sidebar-accent) The second line is read after the button and is not in its name (\"Acme Inc\", then \"Enterprise\"). While an icon sidebar closes, the first letter of the label or the name shows for about 50 ms beside the square.",
  "gap sidebar-svh: shadcn's page is min-h-svh and the sidebar h-svh; core takes vh (the page with a phone's address bar hidden)",
  "gap sidebar-tab-offcanvas: a closed offcanvas sidebar is off the screen and its links stay in the tab order, as shadcn's do",
  "gap sidebar-css-ceiling: A page of core holds 16,000 B of css. On a new site (`culm init`: its header, footer and text styles) the sidebar (14.9 KB) and sidebar-13 (15.1 KB) fit; sidebar-01 (25.4 KB), sidebar-02 (26.8 KB), sidebar-03 (20.0 KB), sidebar-04 (20.1 KB), sidebar-05 (24.6 KB), sidebar-06 (29.8 KB), sidebar-07 (37.7 KB), sidebar-08 (34.4 KB), sidebar-09 (32.1 KB), sidebar-10 (40.2 KB), sidebar-11 (28.9 KB), sidebar-14 (18.0 KB) and sidebar-16 (35.2 KB) do not (the largest of the three styles; sidebar-07 more with the tooltips). A site that builds one sets `limits.css` in `culm.json`: shadcn.sidebar-01: set limits.css to 30000 in culm.json; shadcn.sidebar-02: set limits.css to 31000 in culm.json; shadcn.sidebar-03: set limits.css to 25000 in culm.json; shadcn.sidebar-04: set limits.css to 25000 in culm.json; shadcn.sidebar-05: set limits.css to 29000 in culm.json; shadcn.sidebar-06: set limits.css to 34000 in culm.json; shadcn.sidebar-07: set limits.css to 42000 in culm.json; shadcn.sidebar-08: set limits.css to 39000 in culm.json; shadcn.sidebar-09: set limits.css to 37000 in culm.json; shadcn.sidebar-10: set limits.css to 45000 in culm.json; shadcn.sidebar-11: set limits.css to 33000 in culm.json; shadcn.sidebar-14: set limits.css to 22000 in culm.json; shadcn.sidebar-16: set limits.css to 40000 in culm.json (shadcn.sidebar-07: 46000 with tooltips; a page with real content needs more). `sidebar-weight.spec.ts` checks these numbers against the measured pages, and the guides, the README rows and this entry carry the same words.",
  "gap sidebar-emoji-width: sidebar-10's rows are `<span>emoji</span><span>name</span>` with `gap-2`; core's button holds one label, so the emoji is the mark of a shape placed behind the button and the label's left padding is 8 + the emoji's advance (18 px, measured in Chrome on macOS with Apple Color Emoji) + 8. Another platform's emoji font has another advance, and the label is then too near or too far; the emoji is also a scene text, so its settings (`emoji1` to `emoji30`) write a mark and not a run. Ask: a button that holds an inline text of its own (a second text beside the label), as gap sidebar-lg-text asks.",
  "gap sidebar-dialog-width: sidebar-13's DialogContent is `max-w-[calc(100%-2rem)] sm:max-w-lg md:max-w-[700px] lg:max-w-[800px]`: the kit has 800 px from 1024 px (`atWidth`), 700 px from 768 px, and 512 px below (core's md layer, up to 767 px; shadcn's `sm` is 640 px, so between 600 and 640 px the width differs); on a phone the browser's own clamp (`100% - 2rem`, from the layer's 13 px font) stands in for the calc. The sidebar's `hidden md:flex` is core's md layer. The page behind a modal dialog still scrolls with the wheel (gap sidebar-sheet-scroll-lock); the page of sidebar-13 is one screen high, so the reference and the kit cannot scroll it.",
  "gap sidebar-dark-scrollbar: A scrolling column's classic scrollbar stays light when the page turns dark while the column is shown (sidebar-13's dialog opened in light, then the system switches): shadcn's turns dark. Opened after the page is dark it is dark, as shadcn's. The column computes `color-scheme: dark` on both pages; why Chrome does not repaint the kit's is not proved (a `color-scheme` rule on the root did not cure it). Measured with classic scrollbars forced: 15 px wide and as high as the column, 6,379 px at 1280 px and 6,240 at 390 px. The sidebars' own columns hide theirs (`no-scrollbar`). Ask: a scrollbar colour, or `colorScheme` on a column. `sidebar-behaviour` asserts it.",
  "gap sidebar-inert-controls: As inserted these do nothing: the search form (its words go to a live form's address; core has no site search), choosing a version (sidebar-01) or a team (sidebar-07), which in shadcn changes the button, the user menu's rows and the project menus' rows, and the rows' addresses (`/`). To connect: give a row an address (`itemNLink`, `subNLink`); give a menu row a link or an action by hand, in both copies (ids `tmenu1b` and `mtmenu1b`); make the search a live form (`live {source, load: 'submit', send}`) or delete it. The search field is `type=search`, posts as `search` and has no `autocomplete` (core writes one only for a field named name or email). `sidebar-none` has no trigger (shadcn draws one that does nothing).",
  "gap sidebar-safari-focus: In Safari a click does not focus a button, so a modal dialog opened by a click (`command: 'show-modal'`) has no focused opener to return the focus to: Escape and the backdrop leave it on the body (opened from the keyboard it returns, as in Chrome). Measured by the reviewer with native events in WKWebView; not reproduced here (a script's `click()` does not behave as a mouse click). Ask: core focuses the opener before it opens the dialog. Smallest document: a `button` with `command: 'show-modal'` opening a dialog layer that holds one button; click the opener with the mouse, press Escape, read `document.activeElement`.",
  "gap sidebar-rotate-sheet: shadcn stops drawing the phone's sheet at 768 px (`isMobile`). Core's modal dialog stays open when the window grows past 768 px (a phone turned to landscape; 390 to 1024 px measured): it stays over the desktop sidebar, the page stays inert, and Escape leaves the focus on the body because the opener is hidden. Hiding the dialog by css would leave the page inert. Ask: a dialog layer that closes (and returns the focus) when a width condition stops holding. Smallest document: a page with a `button` (`command: 'show-modal'`, `opens` the layer) hidden from 768 px by `md: { hidden: false }` over a base `hidden: true`, and a `column` layer `{ layer: 'dialog', closedBy: 'any' }`; open it at 390 px and widen the window to 1024 px.",
  "gap sidebar-truncate: shadcn ends a name that is too long with an ellipsis at the letter (`truncate`) and keeps it clear of its chevron or action (`pr-8`). A button's own label cannot end in an ellipsis in core, so a row's name is a text with `clampLines: 1` under a transparent button that covers the row (the form of the ai rows): the ellipsis falls at the end of a word, not of a letter (the line clamp breaks lines at spaces; core has no `word-break`), and a name that is one long word is clipped with no ellipsis. The row (not the button) takes the fill and the text colour under the pointer, and its fill and weight for the open page are built in (the `page` setting writes them; a `current` set on the button alone marks `aria-current` and not the fill: gap sidebar-current-override). A row that opens a menu (sidebar-06's) keeps its button's own label, clipped at the edge, because its open fill is the button's `expanded` layer and cannot show under a text",

  "gap sidebar-name-twice: a row's visible name is a text beside its button, and the button is named by a visually hidden span of the same words (`iconOnly`). The accessibility tree has one link named so (measured with Accessibility.getFullAXTree), and also a plain text node of the same words beside it, which a screen reader's browse mode reads before the link. Core has no `aria-hidden` for a text. Ask: a decorative text (read by no one)",
  "gap sidebar-current-override: a row's fill and its name's weight for the open page belong to the row (the name is a text under the button, so the button's own `current` layer cannot draw them). The `page` setting writes them with `aria-current`; setting `current` on a row's button alone (a component's `overrides`) writes `aria-current` and not the fill. Use `page`",
  "gap sidebar-tree-flat: shadcn nests a SidebarMenuSub in each folder of sidebar-11's tree (a list item and a list for each level, five levels with the demo's data and its closed folders open); core refuses more than 12 levels of nesting, and the sidebar's own frame is nine, so the tree is ONE list of rows, each indented by its depth (margins), with one state per folder and each row hidden by the state of every folder above it. A screen reader hears one list of links and folder buttons (a folder's `aria-expanded` is there) and not a list inside a list: nothing in core sets `aria-level` or `aria-setsize` on a row. The rules of the levels and the 2 px of padding at the start and end of each list are drawn by the rows (boxes placed behind them, margins that depend on the next row), so a new row is a copy of a sibling. Ask: `aria-level` on a row, or a tree kind",
]
export type Pins = Record<string, Record<number, { light?: number; dark?: number }>>
/** The rule for the pins of the sidebar suites: no pin above CAUSE_ABOVE without `cause`, a named cause that was proved by removing it and measuring again (the pins below it have theirs in the spec's header comment). */
export const CAUSE_ABOVE = 3000
/**
 * The causes proved so far (each measured by hiding the cause on both pages, `__browser__` scratch spec, 1280 px, light and dark):
 * - the closed offcanvas page's rail strip: shadcn's closed page keeps the rail's 8 px strip with its 2 px line at the screen's edge, the kit draws its own rail strip and the sidebar's border there. With the rail hidden on both pages (`[data-sidebar="rail"]` and the kit's rail button) the cells of the sidebar, floating, inset, 01 and 03 read 4 px in all three styles: the 2.7 to 4.4 thousand pins (all collapsed cells of the offcanvas pages) are this strip. The inset's light cell is higher (4.4 thousand) because the strip lies over the card's shadow.
 * - sidebar-10's open cells (1.1 to 1.7 thousand): the end of the long names of the favourites and workspaces, where shadcn draws an ellipsis at a letter and the kit's ends at a word (gap sidebar-truncate). With the long names blank on both pages the cells read 92 to 128 px, and 0 px in all three styles with the icons transparent too (2026-12-24; the logo box stays drawn).
 * - sidebar-13 is compared with `scrollbar-width: none` on both pages (exact-sidebar-13.ts): the content column's classic scrollbar, light in the kit after the gate's switch to dark, was 6.2 to 6.5 thousand pixels that hid other faults (gap sidebar-dark-scrollbar).
 * - sidebar-none, 180: shadcn draws a trigger that does nothing and the kit drops it (gap sidebar-inert-controls). With the trigger transparent on both pages the cell reads 0.
 */
export function sidebarSuite(style: StyleName, name: string, o: { pins?: Pins; todos?: string[]; look?: string; block?: string; noCollapsed?: boolean; cause?: string; height?: number; /** where the trigger is (default: in the inset; sidebar-16's is in the site header) */ trigger?: string } = {}) {
  for (const w of Object.values(o.pins ?? {})) for (const v of Object.values(w)) for (const n of [v.light ?? 0, v.dark ?? 0]) if (n > CAUSE_ABOVE) assert.ok(o.cause, `${style} ${name}: a pin of ${n} needs a named, proved cause`)
  for (const t of [...SIDEBAR_TODOS, ...(o.todos ?? [])]) test.todo(t)
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const block = o.block ?? (name === 'sidebar' ? 'shadcn.sidebar' : `shadcn.${name}`)
  let open: string
  let collapsed: string
  let page: string
  before(async () => {
    open = await refPage(style, name)
    if (!o.noCollapsed) collapsed = await refPage(style, `${name}-collapsed`)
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
      if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label}@${name} ${c.width} ${c.scheme} ${c.state} ${c.over}`)
      const pinned = o.pins?.[label]?.[c.width]?.[c.scheme]
      const limit = pinned === undefined ? MAX_OVER : Math.max(MAX_OVER, pinned + PIN_SLACK)
      return c.over > limit ? [`${c.width}px ${c.scheme}: ${c.over} px over${pinned === undefined ? '' : ` (pinned ${pinned}, limit ${limit})`}`] : []
    })
  const screen = 'main > div > :nth-child(1)'
  test(`${style} ${block} (${name}): the open page matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: open, culm: page, selector: screen, states: ['rest'], edge: true, ...(o.height ? { height: o.height } : {}) })
    assert.equal(cells.length, 6)
    assert.deepEqual(fails('open', cells), [])
  })
  if (!o.noCollapsed) test(`${style} ${block} (${name}): the collapsed page (a click on the trigger) matches shadcn in every cell`, { timeout: 300_000 }, async () => {
    const cells = await gate({ reference: collapsed, culm: page, selector: screen, states: ['rest'], edge: true, click: [o.trigger ? `${screen} ${o.trigger}` : `${screen} > :nth-child(2) button[data-s-on="click:toggle:shown"]`], settle: 500, widths: [1280, 834], ...(o.height ? { height: o.height } : {}) })
    assert.equal(cells.length, 4)
    assert.deepEqual(fails('collapsed', cells), [])
  })
  return { culmPage }
}
