import type { BlockDef, Color, Node, Setting, StateDecl } from '@culmjs/core'
import { c, RING_ELSEWHERE } from '../palette.ts'
import { SIDEBAR_ICON, SIDEBAR_MOBILE, SIDEBAR_WIDTH, sidebarValues } from '../styles/sidebar.ts'
import type { StyleName } from '../styles/index.ts'
import { breadcrumbKit } from './breadcrumb.ts'
import { tooltipKit } from './tooltip.ts'
import { buttonKit } from './button.ts'
import { lucideShape, type LucideName } from './lucide.ts'
import type { Decl } from './popup.ts'
import { SHARED_GUIDE, frameSettings, groupSettings, settingList } from './sidebar-settings.ts'

// shadcn.sidebar and the screens built on it (sidebar-01, -03, -07): shadcn's SidebarProvider, Sidebar, SidebarInset and the parts inside them, from new-york-v4 ui/sidebar.tsx at c666d3cf (Nova and Rhea: Base's, numbers in styles/sidebar.ts).
// The block is the whole page body: `root` (the provider: a row) holds the sidebar (`side`, the gap and the container of shadcn in one column that is as wide as the sidebar and as tall as the screen, sticky), the inset (`inset`) and, for a phone, the sheet (`sheet`, a dialog layer).
//
// The trigger and the width. The root holds the state `shown` (on, off; core's states runtime, a script). The trigger toggles it; `side` has the width of the sidebar in its base and the closed width in a `when` entry (0 for offcanvas, 48 for icon), with `transition: size` over 200 ms linear (shadcn's `transition-[width] duration-200 ease-linear`),
// so the inset is pushed as the width moves. An offcanvas sidebar's `panel` slides out by `move` (the container's `left-[calc(var(--sidebar-width)*-1)]`, 200 ms linear). `none` has neither.
// The phone. Below 768 px (core's `md` layer) the desktop sidebar and its trigger are hidden and a second trigger opens `sheet`, a modal <dialog> placed on the left edge by its own style (position fixed, inset, move), which gives the focus trap, Escape and the return of focus with no script.
// The sheet holds a second copy of the sidebar's content (ids start with `m`): a node cannot be a column on a desktop and a dialog layer on a phone.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const vh = (n: number) => ({ n, unit: 'vh' as const })
export type Variant = 'sidebar' | 'floating' | 'inset'
export type Collapsible = 'offcanvas' | 'icon' | 'none'
const SHOWN = 'shown'
/** sidebar-16's `--header-height` */
const SITE_HEADER = 56
/** the advance of a 14 px emoji in the reference page (18 px, measured in Chrome on this machine: a different emoji font lays the row out another way, gap sidebar-emoji-width) */
export const EMOJI_W = 18
const emojiShape = (id: string, ch: string, x: number, h: number): Node => ({ id, kind: 'shape', name: 'Emoji', slot: {}, placement: { mode: 'behind', x, y: 0 }, props: { geometry: { type: 'scene', view: [EMOJI_W, h] }, marks: [{ label: ch, at: [0, h / 2 + 5], anchor: 'start', size: 14, fill: c('sidebar-foreground') }] as never }, style: { base: { width: px(EMOJI_W), height: px(h) } } as never })
const off = [{ state: SHOWN, is: 'off' }]


/** A row's name as a text that ends in an ellipsis (core's `clampLines`) under a button that covers the row: a button's own label cannot (gap sidebar-truncate, closed). The row (`li`) takes the fill and the text colour under the pointer and, built in, for the open page; the button keeps the click, the ring, the address and the name for a screen reader (`iconOnly`: the label is a visually hidden span, so the name is read once). The text starts where the button's label did and stops `right` px before the row's end (shadcn's `pr-8` for a row with an action or a chevron). */
export function ellipsize(v: { button: { radius: number; ring: number }; sub: { radius: number } }, li: Node, btn: Node, o: { h: number; left: number; right: number; size?: number; weight?: number; current?: boolean; closed?: boolean; radius?: number; /** the open page is not medium: a sub-menu row (`data-[active=true]:bg-sidebar-accent` only) */ plainCurrent?: boolean; /** the open page is only medium and in the accent's colour (`data-[active=true]:bg-transparent`) */ noFill?: boolean; /** no width of 100%: the row has margins (sidebar-11's tree) */ margins?: boolean }): Node {
  const bs = btn.style as { base: Record<string, unknown>; focus?: unknown; hover?: Record<string, unknown> }
  const size = o.size ?? 14
  const weight = o.current && !o.plainCurrent ? 500 : o.weight ?? 400
  const color = bs.base.color
  const line = size === 12 ? 16 : 20
  // placed behind the button (core's overlap check lets a layered node cover and be covered); it starts where the label did and stops `right` px before the row's end. Core mirrors a margin and keeps an inset physical: both insets are the end's, and the margin is the rest of the start's.
  const text: Node = { id: `${btn.id}n`, kind: 'text', name: 'Name', slot: {}, placement: { mode: 'behind', x: o.right, y: (o.h - line) / 2 }, props: { level: 'span', runs: [{ text: String((btn.props as { label?: string }).label) }] } as never, style: { base: { margin: [0, 0, 0, o.left - o.right], minWidth: px(0), inset: { left: px(o.right), right: px(o.right) }, size, lineHeight: line / size, weight, clampLines: 1 } } as never }
  const zero = px(0)
  // the shapes a button draws behind its label (icon, chevron, dots) are the row's: a button that holds shapes is `position: relative` whatever the style says
  const shapes = btn.children ?? []
  delete btn.children
  btn.props = { ...(btn.props as object), icon: 'chevron-right', iconOnly: true } as never
  btn.style = { base: { position: 'absolute', inset: { top: zero, right: zero, bottom: zero, left: zero }, width: 'fill', height: 'fill', padding: 0, radius: o.radius ?? bs.base.radius, bg: '#00000000', color: '#00000000' }, focus: bs.focus } as never
  const ls = (li.style ?? {}) as { base?: Record<string, unknown>; hover?: Record<string, unknown>; when?: unknown[] }
  const fill = { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') }
  // a row that holds a sub-menu or an action is a box of its own inside the item (the fill must not reach the sub-menu, and goes away while the action is hovered): the emoji, the shapes and the name go in it
  const split = !!li.children?.some((k) => k.kind === 'list' || k.name === 'Action')
  const row: Node = split ? { id: `${li.id}r`, kind: 'column', name: 'Row', slot: {}, children: [] } : li
  const style = {
    ...ls,
    base: { ...(ls.base ?? {}), position: 'relative', ...(o.margins ? {} : { width: pct(100) }), height: px(o.h), justify: 'center', radius: o.radius ?? bs.base.radius, color: o.current ? c('sidebar-accent-foreground') : (ls.base?.color ?? color), ...(o.current && !o.noFill ? { bg: c('sidebar-accent') } : {}), transition: { what: 'size', ms: 150, ease: 'smooth' } },
    hover: ls.hover ?? fill,
    ...(o.closed ? { when: [...(ls.when ?? []), { state: SHOWN, is: 'off', decl: { width: px(32), height: px(32) } }] } : {}),
  }
  row.style = style as never
  if (split) {
    const own = (k: Node) => k.id === btn.id || (k.kind === 'shape' && k.id.endsWith('em'))
    row.children = [...shapes, ...li.children!.filter((k) => k.kind === 'shape' && k.id.endsWith('em')), text, btn]
    li.children = [row, ...li.children!.filter((k) => !own(k))]
    li.style = { base: {} } as never
  } else li.children = [...shapes, text, ...(li.children ?? [])]
  return li
}

/** One row of a menu: a link or a button, with a lucide icon, an optional sub-menu and a state of its own when it folds. */
export type Item = {
  key: string
  label: string
  icon?: LucideName
  current?: boolean
  bold?: boolean
  /** the sub-menu's links (sidebar-03, -07) */
  sub?: { key: string; label: string; current?: boolean; emoji?: string }[]
  /** a folding item (sidebar-07): the sub-menu is shown by the item's own state */
  folds?: boolean
  /** the folding item draws a plus while it is closed and a minus while it is open, not a turning chevron (sidebar-05) */
  plusMinus?: boolean
  open?: boolean
  /** the item has a tooltip with its label, shown on hover and focus while an icon sidebar is closed (shadcn's `tooltip={item.title}`) */
  tip?: boolean
  /** the row is a link and a separate chevron action folds its sub-menu (sidebar-08: `SidebarMenuAction` in a `CollapsibleTrigger`, turning 90 degrees while the row is open) */
  foldBy?: 'action'
  /** the row's button is the 28 px `size="sm"` one (sidebar-08's secondary menu) */
  size?: 'sm'
  /** the row's own button opens this menu (sidebar-06: `DropdownMenuTrigger asChild` over the row's button, which keeps its fill while the menu is open and ends in `MoreHorizontal`); `menuRows` are its links, for the settings */
  menu?: (menuId: string) => Node
  menuRows?: string[]
  /** a button with no address and the sidebar's own text colour (sidebar-08's "More") */
  plain?: boolean
  /** a badge at the row's end (`SidebarMenuBadge`: sidebar-11's M and U), clear of the name */
  badge?: string
  /** the muted row at the end of a group (shadcn's `text-sidebar-foreground/70`) */
  muted?: boolean
  /** the sub-menu has no rule and 6 px of side padding (sidebar-04's `SidebarMenuSub className="ml-0 border-l-0 px-1.5"`) */
  subPlain?: boolean
  /** an emoji row (sidebar-10: `<span>📊</span><span>name</span>`): the emoji is the mark of a shape placed behind the button (a button holds one label), the label starts after it and the row takes the fill under the pointer */
  emoji?: string
  /** `showOnHover` for the chevron and plus of sidebar-10's emoji rows: drawn clear on a desktop and shown while the pointer or the focus is on the button itself (core has no hover layer that reaches a child: gap sidebar-group-hover-reveal). A row's `action` needs no flag: it is always `showOnHover` */
  actionHidden?: boolean
  /** the fold action sits at the row's start (`left-2 bg-sidebar-accent`), over the emoji, and a plus action ends the row (sidebar-10's workspaces) */
  foldAt?: 'start'
  plus?: boolean
  /** a round action button at the row's end (SidebarMenuAction): it opens the menu this makes for the row (an anchored layer has one opener, so each row has its own menu) */
  action?: (menuId: string) => Node
}
/** `collapses`: the label is a button that folds the group (sidebar-02's `CollapsibleTrigger`): its chevron turns 90 degrees while the group is open */
export type Group = { key: string; /** the group's rows as one node of its own (sidebar-11's flat file tree) instead of a list of `items` */ rows?: (pre: string) => Node; label?: string; /** a group with no label, fold or extra is only its rows with 8 px round them: the list takes the padding and the group's own column is not drawn (a level less: sidebar-04 needs it to stay inside core's 12) */ flat?: boolean; /** the gap between the rows (sidebar-04's `SidebarMenu className="gap-2"`) */ menuGap?: number; items: Item[]; hideWhenIcon?: boolean; /** the group takes the free height and keeps its rows at the bottom (shadcn's `mt-auto`) */ pushDown?: boolean; collapses?: boolean; extra?: (pre: string) => Node[] }
export type Spec = {
  /** the sidebar's width on a desktop (default 256; sidebar-04's `--sidebar-width: 19rem` is 304); the phone's sheet stays 288 */
  width?: number
  variant: Variant
  collapsible: Collapsible
  /** the side the sidebar is on (default left): the right mirrors the border, the slide, the rail and the sheet */
  side?: 'left' | 'right'
  /** the nodes of the sidebar's header, content groups and footer, built by `parts` for a copy (`pre` is '' for the desktop and 'm' for the sheet) */
  header: (pre: string) => Node[]
  groups: Group[]
  footer?: (pre: string) => Node[]
  /** a header across the screen, above the sidebar and the inset (sidebar-16): the trigger, a separator, the breadcrumb and then these nodes. The sidebar is then fixed below it (no rail) and the inset has no header of its own */
  site?: Node[]
  /** states the screen adds to the root (sidebar-09's open folder) */
  state?: StateDecl[]
  /** a second column inside the sidebar, beside its own (sidebar-09): the sidebar's header, groups and footer become a rail of this width with a rule at its end. The phone's sheet holds the rail only */
  columns?: { rail: number; second: () => Node }
  /** the inset's header and body */
  inset: Node[]
  /** the inset's header: its height (and the height while an icon sidebar is closed: sidebar-07's `group-has-data-[collapsible=icon]/sidebar-wrapper:h-12`), its side padding, the rule under it, the trigger's left margin, and whether it holds the separator and the breadcrumb */
  bar?: { /** the breadcrumb's two names (parent, page) where they are not the demo's */ names?: [string, string]; /** the breadcrumb is three names (sidebar-11: components, ui, button.tsx) */ trail?: [string, string, string]; /** the header holds only the open page's name, not the parent and a separator before it (sidebar-10) */ pageOnly?: string; /** nodes at the end of the header (sidebar-10's page actions) */ after?: Node[]; /** the trigger is at the end of the header, after the breadcrumb, turned half round (sidebar-14: `-mr-1 ml-auto rotate-180`) */ end?: boolean; h: number; hClosed?: number; px: number; border: boolean; ml: number; crumbs: boolean; /** a sticky header (sidebar-02's `sticky top-0 ... bg-background`) */ sticky?: boolean; /** New York's separator height where it is not 16: sidebar-02's and -03's plain `h-4` loses to the separator's `data-[orientation=vertical]:h-full` */ nySep?: number }
  /** the gap between the groups (sidebar-02's `SidebarContent className="gap-0"`) */
  contentGap?: number
  /** draw the items' tooltips (the look `tooltips`): about 2.8 KB of css each */
  tips?: boolean
  /** the ids of the settings the screen adds */
  settings?: Setting[]
  guide: string
  name: string
  id: string
}

export function sidebarParts(style: StyleName) {
  const v = sidebarValues[style]
  const { styleOf } = buttonKit(style)
  const ring = (n: number) => ({ x: 0, y: 0, blur: 0, spread: n, color: c('sidebar-ring') })
  const clean = (id: string) => id.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)

  /** The text of a menu button: the icon is a shape at `x`; the label follows after the padding. */
  const button = (o: { id: string; label: string; icon?: LucideName; size?: 'default' | 'lg' | 'sm'; current?: boolean; bold?: boolean; link?: boolean; extra?: Record<string, unknown>; fold?: string; opens?: string; kind: Collapsible; shape?: boolean; edgeSvg?: boolean }): Node => {
    const h = { default: 32, sm: 28, lg: 48 }[o.size ?? 'default']
    const lg = o.size === 'lg'
    // a text with an svg as its first or last element (the plus and minus of sidebar-05) takes Base's `has-[>svg:first-child]:pl-2.5`: the padding at the icon's side
    const left = o.icon ? v.button.iconPad + 16 + 8 : o.edgeSvg ? v.button.iconPad : v.button.px
    // a closed icon sidebar's button is the 32 px square shadcn's `size-8!` makes it; its label starts at the square's edge, so it is clipped (a left padding wider than the width would make the box wider: 34 px in Rhea, 48 for a large button)
    const closedBox: Decl = { width: px(32), height: px(32), padding: [0, 0, 0, 32] }
    const base: Decl = {
      width: pct(100),
      height: px(h),
      padding: [0, v.button.px, 0, left],
      align: 'center',
      justify: 'start',
      textAlign: 'start',
      size: o.size === 'sm' ? 12 : 14,
      lineHeight: o.size === 'sm' ? 16 / 12 : 20 / 14,
      weight: o.bold ? 500 : 400,
      radius: v.button.radius,
      overflow: 'clip',
      nowrap: true,
      color: c('sidebar-foreground'),
      transition: { what: 'size', ms: 150, ease: 'smooth' },
    }
    const props: Record<string, unknown> = { label: o.label, ...(o.link ? { link: { page: '/' } } : {}), ...(o.current ? { current: true } : {}), ...(o.opens ? { command: 'toggle-popover', opens: o.opens } : {}) }
    const children: Node[] = []
    if (o.icon) {
      const ic = lucideShape(`${o.id}ic`, o.icon, v.button.iconPad, (h - 16) / 2)
      // closing moves are margins: core mirrors a margin right to left and keeps a `move` physical
      // the closed button is the 32 px square and its icon is centred in it (8 px in): a style whose open icon is further in (rhea: 10) moves it back as the square closes
      if (o.kind === 'icon' && v.button.iconPad !== 8) ic.style = { base: { ...ic.style!.base, transition: { what: 'all', ms: 200, ease: 'linear' } }, when: [{ ...off[0], decl: { margin: [0, 0, 0, 8 - v.button.iconPad] } }] } as never
      children.push(ic)
    }
    return {
      id: o.id,
      kind: 'button',
      name: lg ? 'Large menu button' : 'Menu button',
      slot: {},
      props: props as never,
      style: {
        base,
        hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') },
        pressed: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') },
        current: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground'), weight: 500 },
        focus: { outline: 'none', shadow: [ring(v.button.ring)] },
        // Base's blocks fill an open menu's button `aria-expanded:bg-muted` and keep its text colour
        ...(o.opens ? { expanded: style === 'new-york' ? { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } : { bg: c('muted') } } : {}),
        ...(o.kind === 'icon' ? { when: [{ ...off[0], decl: closedBox }] } : {}),
        ...(o.extra ?? {}),
      } as never,
      ...(o.fold ? { on: [{ on: 'click', do: { toggle: o.fold } }] } : {}),
      ...(children.length ? { children } : {}),
    }
  }
  return { v, button, clean, ring, styleOf }
}

/** shadcn.sidebar in a style: the tree of a spec (a look is a variant and a collapsible kind), and the block. */
export function sidebarTree(style: StyleName, spec: Spec): Node {
  return shrinkTexts(buildTree(style, spec))
}

/** A centred site gives every text `min-width: min-content`, so one long word pushes its row or card wider than shadcn's: every text without a `minWidth` of its own (a badge's is 20 px) may shrink. */
const shrinkTexts = (n: Node): Node => {
  const base = (n.style as { base?: Record<string, unknown> } | undefined)?.base
  return {
    ...n,
    ...(n.kind === 'text' && base?.minWidth === undefined ? { style: { ...n.style, base: { ...base, minWidth: px(0) } } as never } : {}),
    ...(n.children ? { children: n.children.map(shrinkTexts) } : {}),
  }
}

function buildTree(style: StyleName, spec: Spec): Node {
  const { v, button, ring } = sidebarParts(style)
  const icon = spec.collapsible === 'icon'
  const offcanvas = spec.collapsible === 'offcanvas'
  // `collapsible="none"` returns a plain column before any variant branch (ui/sidebar.tsx): no border, card, padding or inset margin, and it is as tall as its content (`h-full` of an auto-height row)
  const plain = spec.collapsible === 'none'
  const variant: Variant = plain ? 'sidebar' : spec.variant
  const floating = variant !== 'sidebar'
  const right = spec.side === 'right'
  const W = spec.width ?? SIDEBAR_WIDTH

  const item = (pre: string, it: Item, at: string): Node => {
    const id = `${pre}${at}`
    const fold = it.folds || it.foldBy ? `f${at}` : undefined
    const btn = button({ id: `${id}b`, label: it.label, icon: it.icon, current: it.current, bold: it.bold, link: !it.folds && !it.muted && !it.menu && !it.plain, size: it.size, fold: it.folds ? fold : undefined, kind: spec.collapsible, edgeSvg: it.plusMinus || !!it.menu, opens: it.menu ? `${id}pm` : undefined })
    const children: Node[] = [btn]
    // the emoji row: the fill under the pointer is the row's, so the emoji (behind the button) stays visible
    const rowFill = { hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } }
    if (it.emoji) {
      const { hover: _h, pressed: _p, expanded: _e, ...rest } = btn.style as Record<string, unknown>
      // a link takes core's link colour: the sidebar's text colour, and the accent's under the pointer, are the button's own
      btn.style = { ...rest, hover: { color: c('sidebar-accent-foreground') }, base: { ...(btn.style!.base as Record<string, unknown>), padding: [0, it.action || it.foldBy ? 32 : v.button.px, 0, v.button.px + EMOJI_W + 8] } } as never
      children.push(emojiShape(`${id}em`, it.emoji, v.button.px, 32))
    }
    if (it.muted) btn.style = { ...btn.style, base: { ...btn.style!.base, color: { style: 'shadcn-sidebar-foreground', alpha: 0.7 } } } as never
    if (it.badge) children.push({ id: `${id}bd`, kind: 'text', name: 'Badge', slot: {}, placement: { mode: 'behind', from: 'end', x: 4, y: 6 }, props: { level: 'span', runs: [{ text: it.badge }] }, style: { base: { margin: 0, width: 'fit', minWidth: px(20), height: px(20), padding: [2, 4, 0, 4], nowrap: true, textAlign: 'center', size: 12, lineHeight: 16 / 12, weight: 500 } } } as Node)
    if (it.action) {
      // the action: a 20 px square at the row's end, `absolute top-1.5 right-1`; shadcn's is `md:opacity-0` until the row is hovered or focused inside: clear here (the row's button draws the dots under it), solid on its own hover, focus and open menu, and always drawn in the phone's sheet
      const s = btn.style!
      children.push({ id: `${id}ac`, kind: 'button', name: 'Action', slot: {}, placement: { mode: 'front', from: 'end', x: 4, y: 6 }, props: { label: '', command: 'toggle-popover', opens: `${id}pm` } as never, style: { base: { width: px(20), height: px(20), radius: v.button.radius, color: c('sidebar-foreground'), ...(!pre ? { opacity: 0 } : {}) }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground'), ...(!pre ? { opacity: 1 } : {}) }, focus: { ...(s.focus as object), ...(!pre ? { opacity: 1 } : {}) }, // Base's blocks give the open menu's action `aria-expanded:bg-muted`; New York's none
        ...(style !== 'new-york' ? { expanded: { ...(!pre ? { opacity: 1 } : {}), bg: c('muted') } } : !pre ? { expanded: { opacity: 1 } } : {}) } as never, children: [{ ...lucideShape(`${id}ai`, 'ellipsis', 2, 2), props: { ...lucideShape('x', 'ellipsis', 0, 0).props, label: 'More' } as never }] } as Node, it.action(`${id}pm`))
    }
    if (it.foldBy) {
      // the row's toggle: a 20 px square at its end (`SidebarMenuAction`); its chevron turns 90 degrees while the row is open (`transition-transform`, 150 ms)
      const s = btn.style!
      children.push({ id: `${id}ac`, kind: 'button', name: 'Toggle', slot: {}, placement: { mode: 'front', from: it.foldAt === 'start' ? 'start' : 'end', x: it.foldAt === 'start' ? 8 : 4, y: 6 }, props: { label: '' } as never, on: [{ on: 'click', do: { toggle: fold! } }], style: { base: { width: px(20), height: px(20), radius: v.button.radius, color: c(it.foldAt === 'start' ? 'sidebar-accent-foreground' : 'sidebar-foreground'), ...(it.foldAt === 'start' ? { bg: c('sidebar-accent') } : {}), ...(it.actionHidden && !pre ? { opacity: 0 } : {}) }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground'), ...(it.actionHidden && !pre ? { opacity: 1 } : {}) }, focus: { ...(s.focus as object), ...(it.actionHidden && !pre ? { opacity: 1 } : {}) } } as never, children: [{ ...lucideShape(`${id}ai`, 'chevron-right', 2, 2), props: { ...lucideShape('x', 'chevron-right', 0, 0).props, label: 'Toggle' } as never, style: { base: { width: px(16), height: px(16), transition: { what: 'transform', ms: 150, ease: 'smooth' } }, when: [{ state: fold!, is: 'on', decl: { rotate: 90 } }] } as never }] } as Node)
    }
    if (it.plus) {
      const s = btn.style!
      children.push({ id: `${id}pa`, kind: 'button', name: 'Add', slot: {}, placement: { mode: 'front', from: 'end', x: 4, y: 6 }, props: { label: '' } as never, style: { base: { width: px(20), height: px(20), radius: v.button.radius, color: c('sidebar-foreground'), ...(it.actionHidden && !pre ? { opacity: 0 } : {}) }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground'), ...(it.actionHidden && !pre ? { opacity: 1 } : {}) }, focus: { ...(s.focus as object), ...(it.actionHidden && !pre ? { opacity: 1 } : {}) } } as never, children: [{ ...lucideShape(`${id}pi`, 'plus', 2, 2), props: { ...lucideShape('x', 'plus', 0, 0).props, label: 'Add' } as never }] } as Node)
    }
    if (it.menu) {
      // the end of the button: `MoreHorizontal ml-auto`, and the menu it opens
      btn.children = [...(btn.children ?? []), lucideShape(`${id}mo`, 'ellipsis', 0, 8) as Node]
      btn.children[btn.children.length - 1].placement = { mode: 'behind', from: 'end', x: v.button.iconPad, y: 8 }
      children.push(it.menu(`${id}pm`))
    }
    if (it.tip && icon && spec.tips) {
      // the tooltip is the kit's own (side right): an anchored manual popover opened on hover, and on keyboard focus; its words are the item's. It is drawn empty while the sidebar is open (`hidden` is refused beside an anchor).
      const t = structuredClone(tooltipKit(style).looks.find((l) => l.id === 'right')!.tree.children![1]) as Node
      const rename = (n: Node, k: number): Node => ({ ...n, id: k === 0 ? `${id}tp` : `${id}t${k}`, ...(n.children ? { children: n.children.map((m, i) => rename(m, i + 1)) } : {}) })
      const tp = rename(t, 0)
      ;(tp.children![0].props as { runs: unknown }).runs = [{ text: it.label }]
      tp.style = { ...tp.style, when: [{ state: SHOWN, is: 'on', decl: { opacity: 0, width: px(0), maxWidth: px(0), padding: 0, overflow: 'clip' } }] } as never
      btn.props = { ...btn.props, openOn: 'hover', command: 'show-popover', opens: tp.id } as never
      children.push(tp)
    }
    if (it.folds && it.plusMinus) {
      const mark = (mid: string, d: string, first: boolean): Node => ({ id: mid, kind: 'shape', name: first ? 'Plus' : 'Minus', slot: {}, placement: { mode: 'behind', from: 'end', x: v.button.iconPad, y: 8 }, props: { geometry: { type: 'path', d, view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 } as never }, style: { base: { width: px(16), height: px(16), ...(first ? {} : { hidden: true }) }, when: [{ state: fold!, is: 'on', decl: { hidden: first } }] } } as Node)
      btn.children = [...(btn.children ?? []), mark(`${id}pl`, 'M5 12h14M12 5v14', true), mark(`${id}mn`, 'M5 12h14', false)]
    } else if (it.folds) {
      // the chevron turns 90 degrees while the item is open (`transition-transform duration-200`): a shape at the end of the button, after the label
      btn.children = [
        ...(btn.children ?? []),
        { id: `${id}ch`, kind: 'shape', name: 'Chevron', slot: {}, placement: { mode: 'behind', from: 'end', x: v.button.iconPad, y: 8 }, props: { geometry: { type: 'path', d: 'M9 18L15 12L9 6', view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 } as never }, style: { base: { width: px(16), height: px(16), transition: { what: 'transform', ms: 200, ease: 'smooth' } }, when: [{ state: fold!, is: 'on', decl: { rotate: 90 } }, ...(icon ? [{ ...off[0], decl: { hidden: true } }] : [])] } } as Node,
      ]
    }
    if (it.sub) {
      const sub: Node = {
        id: `${id}s`,
        kind: 'list',
        name: 'Sub-menu',
        slot: {},
        props: { marker: 'none' },
        style: {
          base: { margin: it.subPlain ? [0, 14, 0, 0] : [0, 14, 0, 14], move: { x: px(1), y: px(0) }, padding: it.subPlain ? [2, 6, 2, 6] : [2, 10, 2, 10], gap: 4, ...(it.subPlain ? {} : { borderLeft: { width: 1, color: c('sidebar-border') } }), ...(fold ? { hidden: true } : {}) },
          ...(fold ? { when: [{ state: fold!, is: 'on', decl: { hidden: false } }] } : {}),
        },
        children: it.sub.map((s, si) => ({
          id: `${id}s${si}`,
          kind: 'column',
          name: 'Sub-menu item',
          slot: {},
          style: { base: s.emoji ? { radius: v.sub.radius, color: c('sidebar-foreground') } : {}, ...(s.emoji ? { hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } } : {}) } as never,
          children: [...(s.emoji ? [emojiShape(`${id}s${si}em`, s.emoji, v.sub.px, 28)] : []), {
            id: `${id}s${si}b`,
            kind: 'button',
            name: 'Sub-menu button',
            slot: {},
            props: { label: s.label, link: { page: '/' }, ...(s.current ? { current: true } : {}) } as never,
            style: {
              base: { width: pct(100), height: px(28), move: { x: px(-1), y: px(0) }, padding: [0, v.sub.px, 0, s.emoji ? v.sub.px + EMOJI_W + 8 : v.sub.px], align: 'center', justify: 'start', textAlign: 'start', size: 14, lineHeight: 20 / 14, radius: v.sub.radius, overflow: 'clip', nowrap: true, color: c('sidebar-foreground') },
              ...(s.emoji ? {} : { hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') }, pressed: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } }),
              current: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') },
              focus: { outline: 'none', shadow: [ring(v.sub.ring)] },
            } as never,
          }],
        })) as Node[],
      }
      // the names end in an ellipsis; the row takes the button's `-translate-x-px` (the list is moved 1 px)
      sub.children!.forEach((li, si) => {
        const b = li.children!.find((k) => k.kind === 'button')!
        const bb = b.style!.base as { padding: number[] }
        ellipsize(v, li, b, { h: 28, left: bb.padding[3], right: v.sub.px, current: it.sub![si].current, radius: v.sub.radius, plainCurrent: true })
        li.style = { ...li.style, base: { ...li.style!.base, move: { x: px(-1), y: px(0) } } } as never
      })
      // the sub-menu is not drawn while an icon sidebar is closed (`group-data-[collapsible=icon]:hidden`)
      if (icon) sub.style = { ...sub.style, when: [...(sub.style!.when ?? []), { ...off[0], decl: { hidden: true } }] } as never
      children.push(sub)
    }
    const li: Node = { id: `${id}`, kind: 'column', name: it.label, slot: {}, ...(fold ? { state: [{ name: fold, values: 'on-off', initial: it.open ? 'on' : 'off' } as StateDecl] } : {}), style: it.emoji ? { base: { radius: v.button.radius, color: c('sidebar-foreground') }, ...rowFill } as never : { base: {} }, children }
    // the name ends in an ellipsis, clear of the chevron, the plus and the actions (`pr-8`)
    const pad = btn.style!.base!.padding as number[]
    const right = it.folds || it.menu || it.action || it.foldBy || it.plus || it.badge ? 32 : v.button.px
    // a row that opens a menu keeps its button's own label and its open fill (`expanded`): a text under a transparent button cannot follow the button's state (gap sidebar-truncate)
    if (!it.menu) ellipsize(v, li, btn, { h: it.size === 'sm' ? 28 : 32, left: pad[3], right, size: it.size === 'sm' ? 12 : 14, weight: it.bold ? 500 : 400, current: it.current, closed: spec.collapsible === 'icon' })
    // showOnHover: the row's button covers the row, so it draws the action's dots itself, clear at rest and in the accent's text colour while the row is hovered or focused; the action over them takes the pointer
    if (it.action && !pre && !it.emoji) {
      const b = btn.style as { base: Record<string, unknown>; focus?: object }
      const { position: _p, inset: _i, ...base } = b.base
      const shown = { color: c('sidebar-accent-foreground') }
      btn.style = { ...b, base: { ...base, width: pct(100), height: px(32), padding: [0, 0, 0, pct(100)], overflow: 'clip' }, hover: shown, focus: { ...b.focus, ...shown } } as never
      btn.children = [{ ...lucideShape(`${id}rv`, 'ellipsis', 0, 8), placement: { mode: 'behind', from: 'end', x: 6, y: 8 } } as Node]
    }
    return li
  }

  const group = (pre: string, g: Group, gi: number): Node => {
    const id = `${pre}g${gi}`
    const kids: Node[] = []
    const fold = g.collapses ? `fg${gi}` : undefined
    if (g.label && fold) {
      // a collapsible group (sidebar-02): the label is a button, `h-8 px-2 text-sm text-sidebar-foreground`, with a chevron at its end that turns 90 degrees while the group is open (`transition-transform`, 150 ms)
      kids.push({
        id: `${id}lb`,
        kind: 'button',
        name: 'Group label',
        slot: {},
        props: { label: g.label },
        on: [{ on: 'click', do: { toggle: fold } }],
        style: {
          base: { width: pct(100), height: px(32), padding: [0, v.label.px, 0, v.label.px], align: 'center', justify: 'start', textAlign: 'start', size: 14, lineHeight: 20 / 14, weight: 500, radius: v.label.radius, overflow: 'clip', nowrap: true, color: c('sidebar-foreground') },
          hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') },
          pressed: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') },
          focus: { outline: 'none', shadow: [ring(v.label.ring)] },
        } as never,
        children: [{ id: `${id}ch`, kind: 'shape', name: 'Chevron', slot: {}, placement: { mode: 'behind', from: 'end', x: v.label.px, y: 8 }, props: { geometry: { type: 'path', d: 'M9 18L15 12L9 6', view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 } as never }, style: { base: { width: px(16), height: px(16), transition: { what: 'transform', ms: 150, ease: 'smooth' } }, when: [{ state: fold, is: 'on', decl: { rotate: 90 } }] } } as Node],
      })
    } else if (g.label) {
      kids.push({
        id: `${id}lb`,
        kind: 'text',
        name: 'Group label',
        slot: {},
        props: { level: 'p', runs: [{ text: g.label }] },
        style: {
          base: { padding: [8, v.label.px, 8, v.label.px], size: 12, lineHeight: 16 / 12, weight: 500, radius: v.label.radius, color: { style: 'shadcn-sidebar-foreground', alpha: 0.7 }, margin: 0, ...(icon ? { minWidth: px(0) } : {}), nowrap: true, overflow: 'clip', transition: { what: 'all', ms: 200, ease: 'linear' } },
          ...(icon ? { when: [{ ...off[0], decl: { margin: [-32, 0, 0, 0], opacity: 0 } }] } : {}),
        } as never,
      })
    }
    kids.push(g.rows ? g.rows(pre) : {
      id: `${id}ls`,
      kind: 'list',
      name: 'Menu',
      slot: {},
      props: { marker: 'none' },
      style: { base: { gap: g.menuGap ?? v.menuGap, ...(fold ? { hidden: true } : {}) }, ...(fold ? { when: [{ state: fold, is: 'on', decl: { hidden: false } }] } : {}) } as never,
      children: g.items.map((it, ii) => item(pre, it, `g${gi}i${ii}`)),
    })
    if (g.extra) kids.push(...g.extra(pre))
    if (g.flat) {
      const list = kids[0]
      list.style = { ...list.style, base: { ...list.style!.base, padding: 8 } } as never
      return list
    }
    return { id: `${id}gp`, kind: 'column', name: g.label ?? 'Group', slot: g.pushDown ? { grow: 1 } : {}, ...(fold ? { state: [{ name: fold, values: 'on-off', initial: 'on' } as StateDecl] } : {}), style: { base: { padding: 8, ...(g.pushDown ? { justify: 'end' as const } : {}) }, ...(g.hideWhenIcon && icon ? { when: [{ ...off[0], decl: { hidden: true } }] } : {}) } as never, children: kids }
  }

  const sidebarInside = (pre: string): Node[] => [
    { id: `${pre}ttl`, kind: 'text', name: 'Sidebar title', slot: {}, props: { level: 'p', runs: [{ text: 'Sidebar' }] }, style: { base: { size: 11, lineHeight: 1, margin: [0, 0, -1, 0], height: px(1), width: px(1), overflow: 'clip', opacity: 0 } } },
    { id: `${pre}hd`, kind: 'column', name: 'Header', slot: {}, style: { base: { padding: 8, gap: 8 } }, children: spec.header(pre) },
    {
      id: `${pre}ct`,
      kind: 'column',
      name: 'Content',
      slot: { grow: 1 },
      style: { base: { minHeight: px(0), gap: spec.contentGap ?? v.contentGap, overflow: 'scroll-y', ...(v.noScrollbar ? { scrollbar: 'none' as const } : {}) } },
      children: spec.groups.map((g, gi) => group(pre, g, gi)),
    },
    ...(spec.footer ? [{ id: `${pre}ft`, kind: 'column', name: 'Footer', slot: {}, style: { base: { padding: 8, gap: 8 } }, children: spec.footer(pre) } as Node] : []),
  ]

  // the floating variant's card (`rounded-lg border border-sidebar-border shadow-sm`; nova and rhea draw the border as a 1 px ring) inside the container's 8 px padding
  const floatingCard = (children: Node[]): Node => ({
    id: 'card',
    kind: 'column',
    name: 'Floating sidebar',
    slot: { grow: 1 },
    style: { base: { minHeight: px(0), bg: c('sidebar'), radius: v.floating.radius, overflow: 'clip', shadow: v.floating.edge === 'ring' ? [{ x: 0, y: 0, blur: 0, spread: 1, color: c('sidebar-border') }, { style: 'shadcn-shadow-sm' }] : [{ style: 'shadcn-shadow-sm' }], ...(v.floating.edge === 'border' ? { border: { width: 1, color: c('sidebar-border') } } : {}) } } as never,
    children,
  })
  // The popover layers (menus, tooltips) are lifted out of the rows to the root (and, in the sheet, to the dialog: a modal dialog makes everything outside it inert): an anchored layer needs only its opener's id, and the rows it sat in are three levels deeper than they need to be (core's page is 12 deep at most)
  const take = (nodes: Node[]): Node[] => {
    const out: Node[] = []
    const walk = (n: Node) => {
      for (const k of [...(n.children ?? [])]) {
        if (String((k.props as { layer?: string } | undefined)?.layer ?? '').startsWith('popover')) {
          out.push(k)
          n.children = n.children!.filter((x) => x !== k)
        } else walk(k)
      }
    }
    for (const n of nodes) walk(n)
    return out
  }
  const sidebarColumns = (pre: string): Node[] => {
    const inside = sidebarInside(pre)
    if (!spec.columns) return inside
    const [title, ...own] = inside
    const rail: Node = { id: `${pre}col`, kind: 'column', name: 'Rail', slot: {}, style: { base: { width: px(spec.columns.rail), minHeight: px(0), borderRight: { width: 1, color: c('sidebar-border') } } }, children: own }
    return [title, { id: `${pre}cols`, kind: 'row', name: 'Columns', slot: { grow: 1 }, style: { base: { gap: 0, align: 'stretch', minHeight: px(0) }, phone: { direction: 'row' } } as never, children: [rail, ...(pre ? [] : [spec.columns.second()])] }]
  }
  const deskInside = sidebarColumns('')
  const deskLayers = take(deskInside)
  // the page header's layers (sidebar-10's popover) are lifted to the root too: inside the header they would be four levels deeper than they need to be
  const insetLayers = take([...spec.inset, ...(spec.bar?.after ?? [])])
  const sheetInside = sidebarColumns('m')
  const sheetLayers = take(sheetInside)
  const edge = plain ? {} : floating ? { padding: 8 } : right ? { borderLeft: { width: 1, color: c('sidebar-border') } } : { borderRight: { width: 1, color: c('sidebar-border') } }
  // `overflow: clip` keeps WebKit's width transition honest: without it Safari widens the sidebar at once (it narrows it in 200 ms), measured in the hidden window with document.timeline beside setTimeout (see the pilot's evidence)
  const panelBox: Decl = { width: icon ? 'fill' : px(W), minHeight: px(0), overflow: 'clip', ...(variant === 'floating' ? {} : { bg: c('sidebar') }), ...(floating ? {} : { bgClip: 'padding' as const }), color: c('sidebar-foreground'), ...edge }
  const panel: Node = {
    id: 'panel',
    kind: 'column',
    name: 'Sidebar',
    // offcanvas: the column's width slide carries the panel out, at the column's inner edge (the end of a left sidebar's, the start of a right one's), as shadcn's one width of travel
    slot: { grow: 1, ...(offcanvas && !spec.site && !right ? { align: 'end' as const } : {}) },
    props: { as: 'aside', labelledBy: 'ttl' } as never,
    style: {
      base: { ...panelBox, ...(offcanvas && spec.site ? { transition: { what: 'all', ms: 200, ease: 'linear' } } : {}) },
      // below a site header the panel is fixed, out of its column's reach: closed, it leaves by a margin, which core mirrors right to left (gap sidebar-theme-fade)
      ...(offcanvas && spec.site ? { when: [{ ...off[0], decl: { margin: [0, 0, 0, -W] } }] } : {}),
    } as never,
    children: floating && variant === 'floating' ? [floatingCard(deskInside)] : deskInside,
  }
  // below a site header the sidebar is fixed under it (`top-(--header-height) h-[calc(100svh-var(--header-height))]`): the column beside the inset only holds its width
  if (spec.site) panel.style = { ...panel.style, base: { ...panel.style!.base, position: 'fixed', inset: { top: px(SITE_HEADER), bottom: px(0) }, width: px(W) } } as never
  // SidebarRail: a 16 px strip centred on the sidebar's edge that shows a 2 px line on hover and toggles the sidebar (`absolute inset-y-0 z-20 w-4 -translate-x-1/2 transition-all ease-linear after:w-[2px] hover:after:bg-sidebar-border`). The line is a hard-stop gradient in the strip's hover layer. Core has no `w-resize` cursor (pointer stands in) and no tabindex (shadcn's is -1).
  // a clear colour is the palette's at alpha 0 (a `#` colour is a finding of `culm check`: raw-colour)
  const clear = { style: 'shadcn-sidebar', alpha: 0 }
  // the rail's line: 2 px at the strip's centre
  const line = (color: Color) => ({ angle: 90, stops: [{ color, alpha: 0, at: 43.75 }, { color, at: 43.75 }, { color, at: 56.25 }, { color, alpha: 0, at: 56.25 }] })
  const rail: Node = {
    id: 'rail',
    kind: 'button',
    name: 'Rail',
    slot: {},
    placement: { mode: 'front', from: right ? 'start' : 'end', x: -8, y: 0 },
    props: { label: '' },
    on: [{ on: 'click', do: { toggle: SHOWN } }],
    style: {
      base: { width: px(16), height: pct(100), z: 20, padding: 0, cursor: 'pointer', transition: { what: 'all', ms: 200, ease: 'linear' } },
      // while an offcanvas sidebar is closed the rail is a strip at the screen's edge that takes the sidebar's colour under the pointer (`hover:group-data-[collapsible=offcanvas]:bg-sidebar`)
      ...(offcanvas ? { when: [{ ...off[0], decl: {}, hover: { bg: c('sidebar') } }] } : {}),
      // shadcn's rail is out of the Tab order (tabIndex -1); core's is in it, so its line shows, in the sidebar's ring colour
      focus: { ...RING_ELSEWHERE, gradient: line(c('sidebar-ring')) },
      hover: { gradient: line(c('sidebar-border')) },
    } as never,
    children: [{ id: 'railic', kind: 'shape', name: 'Toggle Sidebar', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'path', d: 'M0 0H1V1H0Z', view: [1, 1] }, fill: clear, label: 'Toggle Sidebar' }, style: { base: { width: px(1), height: px(1) } } }],
  }
  const side: Node = {
    id: 'side',
    kind: 'column',
    name: 'Sidebar gap',
    slot: { align: 'start' },
    style: {
      base: { width: px(W), ...(plain ? {} : spec.site ? { transition: { what: 'size', ms: 200, ease: 'linear' }, z: 10 } : { height: vh(100), sticky: 'top', transition: { what: 'size', ms: 200, ease: 'linear' }, z: 10 }), ...(right ? { order: 1 } : {}) },
      ...(spec.collapsible === 'none' ? {} : { md: { hidden: true } }),
      ...(spec.collapsible === 'none' ? {} : { when: [{ ...off[0], decl: { width: px(icon ? SIDEBAR_ICON + (floating ? 16 : 0) : 0) } }] }),
    } as never,
    children: [panel, ...(spec.collapsible === 'none' || spec.site ? [] : [rail])],
  }

  // nova's and rhea's ghost icon button draws its icon 1 px right and down of new-york's (measured against the reference pages), so the shape sits at 5
  const triggerShape = (id: string) => lucideShape(id, spec.bar?.end ? 'panel-right' : 'panel-left', style === 'new-york' ? 6 : 5, style === 'new-york' ? 6 : 5)
  const trigger = (id: string, name: string, on: Node['on'], props: Record<string, unknown>, extra: Decl): Node => {
    const s = buttonKit(style).styleOf('ghost', 'icon')
    // a site header's trigger is 32 px (`h-8 w-8`): its icon sits 2 px further in
    const size = spec.site ? 32 : 28
    const ic = triggerShape(`${id}ic`)
    if (spec.site) ic.placement = { ...ic.placement!, x: (ic.placement as { x: number }).x + 2, y: (ic.placement as { y: number }).y + 2 } as never
    return { id, kind: 'button', name, slot: {}, props: { label: '', ...props } as never, ...(on ? { on } : {}), style: { ...s, base: { ...s.base, width: px(size), height: px(size), ...extra } } as never, children: [{ ...ic, props: { ...ic.props, label: 'Toggle Sidebar' } as never }] }
  }
  const bar = spec.bar ?? { h: 64, px: 16, border: true, ml: spec.site ? 0 : -4, crumbs: true }
  // the two triggers are the same button (one class: a class carries its hover, focus and dark rules, about 1 KB) in two wrappers, one hidden below 768 px and the other above it
  const desk = trigger('trig', 'Toggle Sidebar', [{ on: 'click', do: { toggle: SHOWN } }], {}, {})
  const phone = trigger('mtrig', 'Open Sidebar', undefined, { command: 'show-modal', opens: 'sheet' }, {})
  const wrap = (id: string, name: string, child: Node, hideAbove: boolean): Node => ({ id, kind: 'row', name, slot: bar.end ? { grow: 1 } : {}, style: { base: { margin: bar.end ? [0, bar.ml, 0, 0] : [0, 0, 0, bar.ml], ...(bar.end ? { justify: 'end' as const } : {}), ...(hideAbove ? { hidden: true } : {}) }, ...(spec.collapsible === 'none' ? {} : { md: { hidden: !hideAbove } }), phone: { direction: 'row' } } as never, children: [child] })

  // sidebar-01's breadcrumb is the kit's: Build Your Application, a separator and the open page; the first two are `hidden md:block`
  const crumbs = ((): Node => {
    const t = structuredClone(breadcrumbKit(style).looks[0].tree) as Node
    const list = t.children![0]
    const at = (id: string) => list.children!.find((n) => n.id === id)!
    const trail = spec.bar?.trail
    if (!trail) list.children = list.children!.filter((n) => !(spec.bar?.pageOnly ? ['l1', 's1', 'l2', 's2'] : ['l2', 's2']).includes(n.id))
    if (!spec.bar?.pageOnly) (at('l1').children![0].props as { label: string }).label = trail?.[0] ?? spec.bar?.names?.[0] ?? 'Build Your Application'
    if (trail) (at('l2').children![0].props as { label: string }).label = trail[1]
    if (!spec.bar?.pageOnly && !spec.site) for (const id of trail ? ['l1', 's1', 'l2', 's2'] : ['l1', 's1']) at(id).style = { ...at(id).style, md: { hidden: true } } as never
    ;(at('pg').children![0].props as { runs: unknown }).runs = [{ text: spec.bar?.pageOnly ?? trail?.[2] ?? spec.bar?.names?.[1] ?? 'Data Fetching' }]
    // sidebar-10's page name is `line-clamp-1` and takes the header's free space: it gives way to the actions on a narrow phone
    if (spec.bar?.pageOnly) { const p = at('pg').children![0]; p.style = { ...p.style, base: { ...p.style?.base, minWidth: px(0), clampLines: 1 } } as never }
    const rename = (n: Node): Node => ({ ...n, id: `bc${n.id}`, ...(n.children ? { children: n.children.map(rename) } : {}) })
    return spec.bar?.after ? { ...rename(t), slot: { grow: 1 } } : rename(t)
  })()
  const root: Node = {
    id: 'root',
    kind: 'row',
    name: 'Sidebar',
    slot: {},
    state: [{ name: SHOWN, values: 'on-off', initial: 'on' }, ...(spec.state ?? [])],
    style: { base: { width: 'fill', minHeight: vh(100), gap: 0, align: 'stretch', ...(variant === 'inset' ? { bg: c('sidebar') } : {}) }, phone: { direction: 'row' } } as never,
    children: [
      side,
      {
        id: 'inset',
        kind: 'column',
        name: 'Inset',
        slot: { grow: 1 },
        // the inset card is `md:` only: below 768 px the content is the whole screen
        style: { base: { minWidth: px(0), bg: c('background'), ...(variant === 'inset' ? { margin: right ? [8, 0, 8, 8] : [8, 8, 8, 0], z: 20, radius: v.inset.radius, shadow: [{ style: 'shadcn-shadow-sm' }] } : {}) }, ...(variant === 'inset' ? { ...(spec.collapsible === 'none' ? {} : { when: [{ ...off[0], decl: { margin: 8 } }] }), md: { margin: 0, radius: 0, shadow: [{ x: 0, y: 0, blur: 0, spread: 0, color: { style: 'shadcn-sidebar', alpha: 0 } }] } } : {}) } as never,
        children: [
          {
            id: 'bar',
            kind: 'row',
            name: 'Header',
            slot: {},
            style: {
              base: { height: px(bar.h), padding: [0, bar.px, 0, bar.px], gap: 8, align: 'center', ...(bar.sticky ? { sticky: 'top' as const, bg: c('background') } : {}), ...(bar.border ? { borderBottom: { width: 1, color: c('border') } } : {}), ...(bar.hClosed ? { transition: { what: 'size', ms: 150, ease: 'linear' } } : {}) },
              ...(bar.hClosed ? { when: [{ ...off[0], decl: { height: px(bar.hClosed) } }] } : {}),
              phone: { direction: 'row' },
            } as never,
            children: [...(bar.end ? [crumbs] : []), ...(spec.collapsible === 'none' ? [] : [wrap('trigw', 'Toggle', desk, false), wrap('mtrigw', 'Open', phone, true)]), ...(bar.crumbs && !bar.end ? [{ id: 'bsep', kind: 'box', name: 'Separator', slot: {}, style: { base: { width: px(1), height: px(style === 'new-york' ? bar.nySep ?? 16 : 16), bg: c('border'), margin: [0, 8, 0, 0] } } } as Node, crumbs] : []), ...(bar.after ? [{ id: 'barend', kind: 'row', name: 'Header end', slot: {}, style: { base: { justify: 'end', align: 'center', gap: 8, margin: [0, 0, 0, 16] }, phone: { direction: 'row' } } as never, children: bar.after } as Node] : [])],
          },
          ...spec.inset,
        ],
      },
      ...deskLayers,
      ...insetLayers,
      ...(spec.collapsible === 'none' ? [] : [{
        id: 'sheet',
        kind: 'column',
        name: 'Sidebar sheet',
        slot: {},
        props: { layer: 'dialog', closedBy: 'any', labelledBy: 'mttl' } as never,
        style: {
          base: {
            position: 'fixed',
            // a dialog's own `inset: 0` pins both sides and a width then puts it at the start side. A right sheet starts outside the far side and slides in by a margin: `left` and `right` at 100 % are physical, and core mirrors the margin, so right to left it is at the left
            inset: right ? { top: px(0), left: pct(100), right: pct(100) } : { top: px(0) },
            // the left sheet sits at the start side (the dialog's own `inset-inline: 0`), and waits outside it by a margin, which core mirrors
            margin: right ? 0 : [0, 0, 0, -SIDEBAR_MOBILE],
            padding: 0,
            width: px(SIDEBAR_MOBILE),
            height: vh(100),
            maxHeight: 'none',
            maxWidth: 'none',
            bg: c('sidebar'),
            color: c('sidebar-foreground'),
            ...(right ? { borderLeft: { width: 1, color: c('border') } } : { borderRight: { width: 1, color: c('border') } }),
            shadow: [{ style: 'shadcn-shadow-lg' }],
            overflow: 'clip',
            backdrop: '#00000080',
            // shadcn's Sheet: `transition ease-in-out`, open 500 ms and close 300 ms (core has one length: gap sheet-close-duration); Tailwind's ease-in-out is core's `smooth`
            transition: { what: 'all', ms: 500, ease: 'smooth', opening: true },
          },
          open: { margin: right ? [0, 0, 0, -SIDEBAR_MOBILE] : 0 },
        } as never,
        children: [...sheetInside, ...sheetLayers],
      } as Node]),
    ],
  }
  if (!spec.site) return root
  // the site header: `sticky top-0 z-50 border-b bg-background` round a row of `h-14 gap-2 px-4`; the sidebar and the inset are a row under it
  const [rowSide, rowInset, ...layers] = root.children!
  rowInset.children = rowInset.children!.filter((n) => n.id !== 'bar')
  const vsep: Node = { id: 'bsep', kind: 'box', name: 'Separator', slot: {}, style: { base: { width: px(1), height: px(style === 'new-york' ? SITE_HEADER : 16), bg: c('border'), margin: [0, 8, 0, 0] } } } as Node
  crumbs.style = { ...crumbs.style, sm: { hidden: true } } as never
  const site: Node = { id: 'site', kind: 'row', name: 'Site header', slot: {}, style: { base: { height: px(SITE_HEADER + 1), padding: [0, 16, 0, 16], gap: 8, align: 'center', sticky: 'top', z: 50, bg: c('background'), borderBottom: { width: 1, color: c('border') } }, phone: { direction: 'row' } } as never, children: [wrap('trigw', 'Toggle', desk, false), wrap('mtrigw', 'Open', phone, true), vsep, crumbs, ...spec.site] }
  // the panel is fixed, so it need not be inside the column that holds its width: beside it, the screen is one level less deep and one wrapper still fits core's 12
  const [fixed] = rowSide.children!
  rowSide.children = []
  fixed.slot = {}
  fixed.style = { ...fixed.style, base: { ...fixed.style!.base, z: 10 }, md: { hidden: true } } as never
  return { ...root, kind: 'column', style: { base: root.style!.base } as never, children: [site, { id: 'under', kind: 'row', name: 'Below the header', slot: { grow: 1 }, style: { base: { gap: 0, align: 'stretch' }, phone: { direction: 'row' } } as never, children: [rowSide, fixed, rowInset] }, ...layers] }
}

// ---------- the component: shadcn's docs demo (sidebar-demo.tsx): one group "Application" with five links, and an inset with a header that holds the trigger ----------
const DEMO: Group[] = [
  {
    key: 'app',
    label: 'Application',
    items: [
      { key: 'home', label: 'Home', icon: 'home' },
      { key: 'inbox', label: 'Inbox', icon: 'inbox' },
      { key: 'calendar', label: 'Calendar', icon: 'calendar' },
      { key: 'search', label: 'Search', icon: 'search' },
      { key: 'settings', label: 'Settings', icon: 'settings' },
    ],
  },
]
export const VARIANTS: Variant[] = ['sidebar', 'floating', 'inset']
export const COLLAPSIBLES: Collapsible[] = ['offcanvas', 'icon', 'none']
export const lookId = (variant: Variant, collapsible: Collapsible) => (variant === 'sidebar' && collapsible === 'offcanvas' ? 'default' : `${variant}-${collapsible}`)

export function sidebarKit(style: StyleName): BlockDef {
  const looks = VARIANTS.flatMap((variant) =>
    COLLAPSIBLES.map((collapsible) => ({
      id: lookId(variant, collapsible),
      name: `${variant[0].toUpperCase()}${variant.slice(1)}, ${collapsible}`,
      tree: sidebarTree(style, { variant, collapsible, header: () => [], groups: DEMO, inset: [], id: 'shadcn.sidebar', name: 'Sidebar', guide: '', bar: { h: 48, px: 16, border: false, ml: 0, crumbs: false } }),
    })),
  )
  looks.push({ id: 'right', name: 'Right, offcanvas', tree: sidebarTree(style, { variant: 'sidebar', collapsible: 'offcanvas', side: 'right', header: () => [], groups: DEMO, inset: [], id: 'shadcn.sidebar', name: 'Sidebar', guide: '', bar: { h: 48, px: 16, border: false, ml: 0, crumbs: false } }) })
  return {
    id: 'shadcn.sidebar',
    version: 5,
    name: 'Sidebar',
    category: 'navigation',
    guide: `shadcn's sidebar and the page beside it, a trigger that closes it, a phone sheet. Looks: sidebar, floating, inset by offcanvas (default), icon, none (none has no trigger and ignores the variant). Settings: ${settingList([...groupSettings(DEMO), ...frameSettings()])}. ${SHARED_GUIDE} Put content in the inset column.`,
    looks,
    settings: [...groupSettings(DEMO), ...frameSettings()],
  }
}
export const sidebarBlock: BlockDef = sidebarKit('new-york')

/** The placeholder boxes of the screens' inset: three `aspect-video rounded-xl bg-muted/50` boxes in a grid (three columns from 768 px, one below), and a box that takes the rest (`min-h-[100vh] flex-1 ... md:min-h-min`). `pt0` is sidebar-07's `p-4 pt-0`. */
export const placeholders = (pt0 = false): Node => ({
  id: 'body',
  kind: 'column',
  name: 'Content',
  slot: { grow: 1 },
  style: { base: { padding: [pt0 ? 0 : 16, 16, 16, 16], gap: 16 } },
  children: [
    {
      id: 'cards',
      kind: 'grid',
      name: 'Cards',
      slot: {},
      style: { base: { columns: [{ fr: 1 }, { fr: 1 }, { fr: 1 }], gap: 16 }, md: { columns: [{ fr: 1 }] } },
      children: ['c1', 'c2', 'c3'].map((id) => ({ id, kind: 'box', name: 'Card', slot: {}, style: { base: { aspect: 16 / 9, radius: 14, bg: c('muted-50') } } }) as Node),
    },
    { id: 'main', kind: 'box', name: 'Main', slot: { grow: 1 }, style: { base: { radius: 14, bg: c('muted-50') }, md: { minHeight: { n: 100, unit: 'vh' } } } },
  ],
})
