import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import { SIDEBAR_MOBILE, SIDEBAR_WIDTH } from '../styles/sidebar.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { cardKit } from './card.ts'
import { inputKit } from './input.ts'
import { lucideShape, type LucideName } from './lucide.ts'
import { menuItemParts } from './menu-item.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'
import { placeholders, sidebarParts, sidebarTree, type Collapsible, type Group, type Spec } from './sidebar.ts'
import { SHARED_GUIDE, address, both, frameSettings, groupSettings, pageSettings, settingList, word } from './sidebar-settings.ts'

// The screens sidebar-01, sidebar-03 and sidebar-07 of shadcn's blocks (apps/v4/registry/new-york-v4/blocks/sidebar-NN at c666d3cf; Nova and Rhea take bases/base/blocks): each is `sidebarTree` with its own header, groups and footer.
// A rich menu button (the version switcher, the team switcher and the user menu are `size="lg"` buttons holding a box, two lines of text and a chevron) is a button that carries the icon box and the chevron as shapes and its first line as the label; the second line is a text placed over it.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

export type Row =
  | { t: 'label'; text: string; muted?: boolean }
  | { t: 'sep' }
  | { t: 'item'; link?: boolean; text: string; icon?: LucideName; muted?: boolean; check?: boolean; shortcut?: string; box?: LucideName; boxSize?: number; /** `rounded-xs` (2 px) on sidebar-10's team boxes; the others are `rounded-md` */ boxRadius?: number; /** the box filled `bg-background` (sidebar-10's "Add team") */ boxFill?: boolean; strong?: boolean; /** `variant="destructive"`: the words and the icon in the destructive colour */ danger?: boolean }
  /** shadcn's user label: the avatar, the name and the email (`DropdownMenuLabel p-0 font-normal`) */
  | { t: 'user'; name: string; email: string; letters: string; round?: boolean }

export function screenParts(style: StyleName) {
  const sp = sidebarParts(style)
  const v = sp.v
  const m = menuValues[style]
  const clean = sp.clean
  const body = { size: 14, lineHeight: 20 / 14 }
  const { hit, itemRow, shortcut } = menuItemParts(m.item, Math.max(m.item.minH, 20 + 2 * m.item.py), body, { bg: c('accent'), fg: c('accent-foreground') })

  /** the 24 px box of a team row (`flex size-6 rounded-md border`) with a lucide icon of `size` px in its middle; `y` is the row's centre less 12 */
  const boxOf = (id: string, icon: LucideName, size: number, radius = 8, filled = false): Node[] => {
    const y = 8
    const a = radius - 0.5, b = 24 - radius, e = 24 - 0.5
    return [
      { id, kind: 'shape', name: 'Box', slot: {}, placement: { mode: 'behind', x: 8, y }, props: { geometry: { type: 'path', d: `M${radius} .5H${b}A${a} ${a} 0 0 1 ${e} ${radius}V${b}A${a} ${a} 0 0 1 ${b} ${e}H${radius}A${a} ${a} 0 0 1 .5 ${b}V${radius}A${a} ${a} 0 0 1 ${radius} .5Z`, view: [24, 24] }, fill: filled ? c('background') : 'none', stroke: { color: c('border'), width: 1 } as never }, style: { base: { width: px(24), height: px(24) } } } as Node,
      // new-york's menu item greys every svg that has no text- class (`[&_svg:not([class*='text-'])]:text-muted-foreground`); Base's does not
      { ...lucideShape(`${id}i`, icon, 8 + (24 - size) / 2, y + (24 - size) / 2, size), props: { ...lucideShape(`${id}i`, icon, 0, 0).props, stroke: { color: style === 'new-york' ? c('muted-foreground') : c('popover-foreground'), width: 2 } } as never } as Node,
    ]
  }
  /** the marks of an avatar: the muted square, its initials in the muted text colour, and (nova, rhea) the circle of Base's Avatar */
  const avatarMarks = (letters: string, round = false) => [{ rect: [0, 0, 32, 32, round ? 16 : v.avatar], fill: c('muted') }, { label: letters, at: [16, 21], anchor: 'middle', size: 14, weight: 400, fill: c('muted-foreground') }, ...(v.avatarRing ? [{ circle: [16, 16, 15.5], fill: 'none', stroke: { color: c('border'), width: 1 } }] : [])]
  /** shadcn's avatar in a menu's label (a shape in the flow) */
  const avatarBox = (id: string, letters: string, round?: boolean): Node => ({ id, kind: 'shape', name: 'Avatar', slot: {}, props: { geometry: { type: 'scene', view: [32, 32] }, marks: avatarMarks(letters, round) as never }, style: { base: { width: px(32), height: px(32) } } as never } as Node)

  /** A dropdown menu panel: an anchored popover layer opened by the button `opens`. `side` is the desktop side; below 768 px it opens below the button (shadcn's `side={isMobile ? "bottom" : "right"}`). */
  const panel = (id: string, rows: Row[], o: { side: 'bottom' | 'right'; align: 'start' | 'end'; /** `fit`: Base's `w-fit` over `min-w-32` */ width: number | 'button' | 'fit'; offset: number; minWidth?: number; phoneAlign?: 'start' | 'end'; /** `rounded-lg` on the content (the user menu): 10 px, where the style's own is `rounded-md` */ radius?: number }): Node => {
    const at = anchoredPlace(o.side, o.align, o.offset)
    const bottom = anchoredPlace('bottom', o.phoneAlign ?? o.align, o.offset)
    const shadow = shadowOf(m.shadow)
    // `ring-1 ring-foreground/10` (rhea /5, /10 in dark), as `dropdown-menu.ts` draws it
    const rg = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
    const ring = { x: 0, y: 0, blur: 0, spread: 1, color: rg.light }
    // rhea's ring is twice as strong in dark: a second fixed near-white 5 % ring gives that (next to nothing on a light ground) without a `dark` layer, which core writes once per panel and scheme
    const rings = rg.dark ? [ring, { ...ring, color: '#fafafa0d' as const }] : [ring]
    const nodes = rows.map((r, i): Node => {
      const k = `${id}${i}`
      if (r.t === 'sep') return { id: `${k}s`, kind: 'column', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: c('border') } } }
      if (r.t === 'label') return { id: `${k}l`, kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: r.text }] }, style: { base: { margin: 0, padding: [m.label.py, m.label.px, m.label.py, m.label.px], size: r.muted ? 12 : m.label.size, lineHeight: r.muted ? 16 / 12 : m.label.line / m.label.size, weight: m.label.weight, ...(r.muted || m.label.muted ? { color: c('muted-foreground') } : {}) } } }
      if (r.t === 'user') {
        const avatar = avatarBox(`${k}va`, r.letters, r.round)
        return { id: `${k}u`, kind: 'row', name: 'Account', slot: {}, style: { base: { padding: [6, 4, 6, 4], gap: 8, align: 'center' }, phone: { direction: 'row' } }, children: [avatar, { id: `${k}vn`, kind: 'column', name: 'Names', slot: { grow: 1 }, style: { base: {} }, children: [{ id: `${k}vt`, kind: 'text', name: 'Name', slot: {}, props: { level: 'p', runs: [{ text: r.name }] }, // Base's DropdownMenuLabel is `text-muted-foreground`, and the user's label (`p-0 font-normal`) keeps it: the name and the email are muted there, not in new-york
        style: { base: { margin: 0, minWidth: px(0), clampLines: 1, size: 14, lineHeight: 1.25, weight: 500, ...(m.label.muted ? { color: c('muted-foreground') } : {}) } } }, { id: `${k}ve`, kind: 'text', name: 'Email', slot: {}, props: { level: 'p', runs: [{ text: r.email }] }, style: { base: { margin: 0, minWidth: px(0), clampLines: 1, size: 12, lineHeight: 16 / 12, weight: 400, ...(m.label.muted ? { color: c('muted-foreground') } : {}) } } }] } as Node] } as Node
      }
      // a row with a box (the team menu) is shadcn's `gap-2 p-2` over a 24 px box: 40 px tall in every style
      const left = r.icon ? m.item.px + 16 + m.item.gap : r.box ? 8 + 24 + 8 : m.item.px
      const h = hit(`${k}b`, r.text, r.link ? { link: { page: '/' } } : { command: 'hide-popover', opens: id }, [0, m.item.px, 0, left])
      const rowH = Math.max(m.item.minH, 20 + 2 * m.item.py)
      const kids: Node[] = []
      // the shortcut lies over the button's end: a panel as wide as its words (`fit`) keeps its room (the gap of 8 and the shortcut's width) in the padding
      if (r.box) h.style = { ...h.style, base: { ...h.style!.base, padding: [8, o.width === 'fit' && r.shortcut ? 36 : 8, 8, left], minHeight: px(40) } } as never
      // a link would take core's link colour: shadcn's is the menu's own
      if (r.link) h.style = { ...h.style, base: { ...h.style!.base, color: c('popover-foreground') } } as never
      if (r.strong) h.style = { ...h.style, base: { ...h.style!.base, color: c('muted-foreground'), weight: 500 } } as never
      if (r.box) kids.push(...boxOf(`${k}x`, r.box, r.boxSize ?? 14, r.boxRadius, r.boxFill))
      if (r.icon) kids.push({ ...lucideShape(`${k}c`, r.icon, m.item.px, (rowH - 16) / 2), props: { ...lucideShape(`${k}c`, r.icon, 0, 0).props, stroke: { color: r.muted || style === 'new-york' ? c('muted-foreground') : 'currentColor', width: 2 } } as never })
      if (r.check) kids.push({ ...lucideShape(`${k}k`, 'check', m.item.px, (rowH - 16) / 2), ...(style === 'new-york' ? { props: { ...lucideShape(`${k}k`, 'check', 0, 0).props, stroke: { color: c('muted-foreground'), width: 2 } } as never } : {}), placement: { mode: 'behind', from: 'end', x: m.item.px, y: (rowH - 16) / 2 } } as Node)
      if (kids.length) h.children = kids
      // a team's row is `p-2` (8 px) in every style: its shortcut ends 8 px from the row's end where the style's items have 6 (Nova)
      const sc = r.shortcut ? shortcut(`${k}h`, r.shortcut) : undefined
      if (sc && r.box) sc.style = { ...sc.style, base: { ...sc.style!.base, inset: { ...(sc.style!.base as { inset: object }).inset, right: px(8) } } } as never
      const row = itemRow(`${k}i`, r.text, false, [h, ...(sc ? [sc] : [])])
      // `data-[variant=destructive]:text-destructive`, and its fill under the pointer and the keyboard `bg-destructive/10` (shadcn's dark is /20: core's focusWithin has no dark layer)
      if (r.danger) row.style = { ...row.style, base: { ...row.style!.base, color: c('destructive') }, focusWithin: { bg: { style: 'shadcn-destructive', alpha: 0.1 }, color: c('destructive') } } as never
      return row
    })
    return {
      id,
      kind: 'column',
      name: 'Menu',
      slot: {},
      props: { layer: 'popover-auto', keys: 'arrows' },
      style: {
        base: {
          ...at.base,
          ...(o.width === 'button' ? { anchor: { ...at.base.anchor!, width: 'button' }, ...(o.minWidth ? { minWidth: px(o.minWidth) } : {}) } : o.width === 'fit' ? { minWidth: px(128) } : { width: px(o.width) }),
          padding: 4,
          radius: o.radius ?? m.radius,
          bg: c('popover'),
          color: c('popover-foreground'),
          ...(m.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [...rings, ...shadow] }),
          transition: { what: 'all', ms: m.ms, ease: 'ease', opening: true },
        } as Decl,
        // below 768 px the panel opens under its button (shadcn's `side={isMobile ? "bottom" : "right"}`); a panel that opens below on a desktop too needs no second layer (core writes a layer's whole opening again for it)
        // (no `move` here: core writes the `md` layer after `open`, so a move in it would be the resting transform and the panel would rest 8 px high)
        ...(o.side === 'bottom' ? {} : { md: { anchor: o.width === 'button' ? { ...bottom.base.anchor!, width: 'button' } : bottom.base.anchor } as never }),
        open: at.open,
      },
      children: nodes,
    }
  }

  /** The two-line lg button: the box (a rounded square in the primary colour with a 16 px lucide icon, or the avatar's muted square with its letters), the first line as the label, the second line beside it, and the chevrons at the end. While an icon sidebar is closed the button is the 32 px square of `size-8! p-0!`: the box, the icon and the letters move to its corner (`closed`) and the chevrons and the second line are gone. */
  const lg = (pre: string, o: { id: string; title: string; sub: string; logo?: LucideName; letters?: string; opens?: string; link?: boolean; chevrons: boolean; kind: Collapsible; titleWeight?: number; small?: boolean; tight?: boolean; round?: boolean }): Node => {
    const b = sp.button({ id: `${pre}${o.id}b`, label: o.title, size: 'lg', link: o.link, opens: o.opens, kind: o.kind })
    // the fill under the pointer is the row's (`hover` of the item), so the second line, placed behind the transparent button, stays visible and the whole control is the button's click; the button keeps the ring and the label
    const { hover: _h, pressed: _p, expanded: _e, ...rest } = b.style as Record<string, unknown>
    const { color: _c, ...base } = b.style!.base as Record<string, unknown>
    // a link takes core's link colour (primary): the title is the sidebar's text, and its accent colour under the pointer is the row's
    b.style = { ...rest, ...(o.link ? { hover: { color: c('sidebar-accent-foreground') } } : {}), base: { ...base, ...(o.link ? { color: c('sidebar-foreground') } : {}), align: 'start', padding: [o.tight ? 7.25 : 9, v.button.px, 0, v.button.px + 40], lineHeight: o.tight ? 1.25 : 1, weight: o.titleWeight ?? 500, size: 14 } } as never
    const slide = { transition: { what: 'all', ms: 200, ease: 'linear' } }
    // closing, the drawing goes back by the button's padding (a margin, which core mirrors) and up by 8
    const closed = (x: number) => (o.kind === 'icon' ? { when: [{ state: 'shown', is: 'off', decl: { margin: [0, 0, 0, x - v.button.px], move: { x: px(0), y: px(-8) } } }] } : {})
    const gone = o.kind === 'icon' ? { when: [{ state: 'shown', is: 'off', decl: { hidden: true } }] } : {}
    // the logo's box is `rounded-lg`, which rhea draws at 14 px (the avatar's fallback keeps 10)
    const r = style === 'rhea' ? 14 : v.avatar
    const box = (id: string, fill: ReturnType<typeof c>): Node => ({ id, kind: 'shape', name: 'Box', slot: {}, placement: { mode: 'behind', x: v.button.px, y: 8 }, props: { geometry: { type: 'path', d: `M${r} 0H${32 - r}A${r} ${r} 0 0 1 32 ${r}V${32 - r}A${r} ${r} 0 0 1 ${32 - r} 32H${r}A${r} ${r} 0 0 1 0 ${32 - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`, view: [32, 32] }, fill }, style: { base: { width: px(32), height: px(32), ...slide }, ...closed(v.button.px) } } as Node)
    const avatar = (id: string, letters: string): Node => ({ id, kind: 'shape', name: 'Avatar', slot: {}, placement: { mode: 'behind', x: v.button.px, y: 8 }, props: { geometry: { type: 'scene', view: [32, 32] }, marks: avatarMarks(letters, o.round) as never }, style: { base: { width: px(32), height: px(32), ...slide }, ...closed(v.button.px) } } as Node)
    const kids: Node[] = [o.letters ? avatar(`${pre}${o.id}bx`, o.letters) : box(`${pre}${o.id}bx`, c('sidebar-primary'))]
    if (o.logo) {
      const ic = lucideShape(`${pre}${o.id}lg`, o.logo, v.button.px + 8, 16)
      ic.props = { ...ic.props, stroke: { color: c('sidebar-primary-foreground'), width: 2 } } as never
      ic.style = { base: { ...ic.style!.base, ...slide }, ...closed(v.button.px + 8) } as never
      kids.push(ic)
    }
    // the chevrons are at the end of the button: shadcn's `ml-auto` pushes them out of the 32 px square while an icon sidebar is closed
    if (o.chevrons) kids.push({ ...lucideShape(`${pre}${o.id}cv`, 'chevrons-up-down', 8, 16), placement: { mode: 'behind', from: 'end', x: v.button.iconPad, y: 16 }, ...(o.kind === 'icon' ? { style: { base: { width: px(16), height: px(16) }, ...gone } } : {}) } as Node)
    // both lines end in an ellipsis (core's `clampLines` on a text; a button's label cannot): the title is a text beside the second line, and the button over the row is transparent with its label for a screen reader only
    // each line stops at the chevrons, or at the row's end: a stop both ways (below), so a narrower panel (inset, floating) cuts it too
    const stop = o.chevrons ? 32 - v.button.px : 0
    const line = (id: string, name: string, words: string, y: number, st: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, placement: { mode: 'behind', x: v.button.px + 40, y }, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, clampLines: 1, minWidth: px(0), ...st }, ...gone } } as Node)
    const first = line(`${pre}${o.id}t1`, 'First line', o.title, o.tight ? 7.25 : 9, { size: 14, lineHeight: o.tight ? 1.25 : 1, weight: o.titleWeight ?? 500 })
    const second = line(`${pre}${o.id}t2`, 'Second line', o.sub, o.tight ? 24.75 : 25, { size: o.small ? 12 : 14, lineHeight: o.small && o.tight ? 16 / 12 : o.tight ? 1.25 : 1, weight: 400 })
    const zero = px(0)
    // rhea's `lg` button of the footer (the user) is `rounded-xl`, 14 px, where the header's takes the menu button's 19.6 (computed by Chrome on both pages)
    const radius = style === 'rhea' && o.letters ? 14 : v.button.radius
    b.props = { ...(b.props as object), icon: 'chevron-right', iconOnly: true } as never
    b.style = { base: { position: 'absolute', inset: { top: zero, right: zero, bottom: zero, left: zero }, width: 'fill', height: 'fill', padding: 0, radius, bg: '#00000000', color: '#00000000' }, focus: (b.style as { focus: unknown }).focus,
      // the open fill (New York: every button; Base: only the user's, since the others wait for `data-open`, which its trigger never writes). The button lies over the words, so while its menu is open it drops under them (`z`) to show the fill
      ...(o.opens && (style === 'new-york' || o.id === 'user') ? { expanded: { z: -1, bg: style === 'new-york' ? c('sidebar-accent') : c('muted') } } : {}) } as never
    // the words and icons are positioned with no z-index of their own (core's `behind` writes -20000), so an open button at z -1 lies under them; the item's z 0 keeps the button above the sidebar's fill
    // the offset is a margin and the side is the static position (`align`): core mirrors margins right to left, and keeps an `inset` physical
    const flat = (n: Node): Node => {
      const { placement, ...rest } = n
      const at = placement as { x: number; y: number; from?: string }
      const end = at.from === 'end'
      // a line is stretched between two equal stops, the rest of its start offset in the margin: symmetric, so it mirrors
      const inset = n.kind === 'text' ? { top: px(at.y), left: px(stop), right: px(stop) } : { top: px(at.y) }
      const x = n.kind === 'text' ? at.x - stop : at.x
      return { ...rest, slot: { ...rest.slot, ...(end ? { align: 'end' } : {}) }, style: { ...rest.style, base: { ...(rest.style?.base as object), position: 'absolute', inset, margin: [0, end ? x : 0, 0, end ? 0 : x] } } } as Node
    }
    // rhea's closed 32 px button is `overflow-hidden`: it cuts the logo and the avatar to its own corners (the ring is the button's, outside the clip)
    const clip = { id: `${pre}${o.id}cl`, kind: 'column', name: 'Clip', slot: {}, style: { base: { position: 'absolute', inset: { top: zero, right: zero, bottom: zero, left: zero }, width: 'fill', height: 'fill', radius, overflow: 'clip' } }, children: [...kids, first, second].map(flat) } as Node
    // while its menu is open the button lies under the words and icons (above): they take the row's cursor, or the pointer over a name turns into a text caret
    // the item: the row the lg button covers, with the sidebar's text colour and the accent fill under the pointer; while an icon sidebar is closed it is the 32 px square (the shapes are the row's: a button that holds shapes is `position: relative`)
    return { id: `${pre}${o.id}li`, kind: 'column', name: o.title, slot: {}, style: { base: { position: 'relative', z: 0, ...(o.opens && (style === 'new-york' || o.id === 'user') ? { cursor: 'pointer' } : {}), width: pct(100), height: px(48), radius, color: c('sidebar-foreground'), transition: { what: 'size', ms: 150, ease: 'smooth' } }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') }, ...(o.kind === 'icon' ? { when: [{ state: 'shown', is: 'off', decl: { width: px(32), height: px(32) } }] } : {}) } as never, children: [...(style === 'rhea' && o.kind === 'icon' ? [clip] : [...kids, first, second].map(flat)), b] }
  }
  return { style, sp, v, m, panel, lg, clean }
}


const NAV: [string, string[]][] = [
  ['Getting Started', ['Installation', 'Project Structure']],
  ['Build Your Application', ['Routing', 'Data Fetching', 'Rendering', 'Caching', 'Styling', 'Optimizing', 'Configuring', 'Testing', 'Authentication', 'Deploying', 'Upgrading', 'Examples']],
  ['API Reference', ['Components', 'File Conventions', 'Functions', 'next.config.js Options', 'CLI', 'Edge Runtime']],
  ['Architecture', ['Accessibility', 'Fast Refresh', 'Next.js Compiler', 'Supported Browsers', 'Turbopack']],
]
const links = (items: string[]): Group['items'] => items.map((t) => ({ key: t, label: t, current: t === 'Data Fetching' }))

/** SidebarInput: the kit's input at 32 px with the sidebar's fill and no shadow, `text-base md:text-sm`. `post` is its own post name: core's field would otherwise be `name="name"` with `autocomplete="name"`, and a browser may offer the visitor's own name. */
export function sidebarInput(style: StyleName, id: string, o: { input: string; post: string; placeholder: string; padLeft: number }): Node {
    const f = structuredClone(inputKit(style).looks[0].tree) as Node
    f.id = id
    f.required = false
    f.props = { ...f.props, input: o.input, post: o.post, placeholder: o.placeholder } as never
    const base = f.style!.base!
    // `gap`, `size` and `weight` are the Field label's; SidebarInput has no label
    const { shadow: _shadow, gap: _gap, size: _size, weight: _weight, ...rest } = base as Record<string, unknown>
    // text-base md:text-sm: 14 px from 768 px, 16 px below it (core's `md` layer is up to 767 px)
    f.style = { ...f.style, base: { ...rest, minHeight: px(32), padding: [5, 12, 3, o.padLeft], lineHeight: 20 / 14, input: { size: 14 }, placeholder: c('muted-foreground'), bg: style === 'rhea' ? c('input-50') : c('background') }, md: { input: { size: 16 } } } as never
    return f
}

/** The search form of sidebar-01, -02 and -05: an input with its icon over the left padding. */
function searchForm(style: StyleName, pre: string): Node {
    const f = sidebarInput(style, `${pre}search`, { input: 'search', post: 'search', placeholder: 'Search the docs...', padLeft: 32 })
    return { id: `${pre}sform`, kind: 'form', name: 'Search form', slot: {}, required: false, style: { base: { padding: [0, 8, 0, 8] } }, children: [{ id: `${pre}swrap`, kind: 'column', name: 'Search', slot: {}, style: { base: { position: 'relative' } }, children: [f, { id: `${pre}sicon`, kind: 'icon', name: 'Search icon', slot: {}, props: { name: 'search' }, style: { base: { position: 'absolute', inset: { left: px(8), top: pct(50) }, margin: [-8, 0, 0, 0], size: 16, width: px(16), opacity: 0.5 } } } as Node] }] } as Node
}

const VERSIONS = ['1.0.1', '1.1.0-alpha', '2.0.0-beta1']
/** The header of sidebar-01 and -02: the version menu and the search form (a version `lg` button with its menu, and an input with its icon). */
function versionHeader(style: StyleName, p: ReturnType<typeof screenParts>) {
  return {
    header: (pre: string): Node[] => {
      const sw = p.lg(pre, { id: 'ver', title: 'Documentation', sub: 'v1.0.1', logo: 'gallery-vertical-end', opens: `${pre}vmenu`, chevrons: true, kind: 'offcanvas' })
      sw.children!.push(p.panel(`${pre}vmenu`, VERSIONS.map((t, i) => ({ t: 'item', text: `v${t}`, check: i === 0 }) as Row), { side: 'bottom', align: 'start', width: 'button', offset: 4 }))
      return [{ id: `${pre}vsw`, kind: 'list', name: 'Version', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [sw] } as Node, searchForm(style, pre)]
    },
    settings: [{ key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting, word('headerSub', 'Header second line', both('vert2', 'props.runs')), word('searchWords', 'Search words', both('search', 'props.placeholder')), ...VERSIONS.map((_, i) => word(`version${i + 1}`, `Version ${i + 1}`, both(`vmenu${i}b`, 'props.label')))],
  }
}

export function sidebar01Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const vh = versionHeader(style, p)
  const spec: Spec = {
    id: 'shadcn.sidebar-01',
    name: 'Sidebar 01',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: vh.header,
    groups: NAV.map(([t, items]) => ({ key: t, label: t, items: links(items) })),
    inset: [placeholders()],
    settings: vh.settings,
  }
  return screen(style, spec, "shadcn's sidebar-01: a version menu, a search form, four groups of links.", `Search and the version choice do nothing as inserted. ${limitSentence('shadcn.sidebar-01')}`)
}

/** sidebar-02: sidebar-01's header with a collapsible group for each of five parents, `SidebarContent gap-0`, a sticky header and 24 rows in the inset (`aspect-video h-12 w-full rounded-lg bg-muted/50`). */
export const rows24 = (): Node => ({
  id: 'body',
  kind: 'column',
  name: 'Content',
  slot: { grow: 1 },
  style: { base: { padding: 16, gap: 16 } },
  children: Array.from({ length: 24 }, (_, i) => ({ id: `r${i}`, kind: 'box', name: 'Row', slot: {}, style: { base: { height: px(48), radius: 10, bg: c('muted-50') } } }) as Node),
})
export function sidebar02Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const vh = versionHeader(style, p)
  const spec: Spec = {
    id: 'shadcn.sidebar-02',
    name: 'Sidebar 02',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: vh.header,
    contentGap: 0,
    groups: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, collapses: true, items: links(items) })),
    bar: { h: 64, px: 16, border: true, ml: -4, crumbs: true, sticky: true, nySep: 63 },
    inset: [rows24()],
    settings: vh.settings,
  }
  return screen(style, spec, "shadcn's sidebar-02: sidebar-01 with a collapsible group for each parent.", `Search and the version choice do nothing as inserted. ${limitSentence('shadcn.sidebar-02')}`)
}

/** sidebar-05: sidebar-03's header link with sidebar-01's search form, and one group of five collapsible items: a plus while closed, a minus while open (the second, Build Your Application, starts open), each opening a sub-menu. */
export function sidebar05Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const spec: Spec = {
    id: 'shadcn.sidebar-05',
    name: 'Sidebar 05',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Documentation', sub: 'v1.0.0', logo: 'gallery-vertical-end', link: true, chevrons: false, kind: 'offcanvas' })] } as Node, searchForm(style, pre)],
    groups: [{ key: 'nav', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items], i) => ({ key: t, label: t, folds: true, plusMinus: true, open: i === 1, sub: items.map((x) => ({ key: x, label: x, current: x === 'Data Fetching' })) })) }],
    inset: [placeholders()],
    settings: [{ key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting, word('headerSub', 'Header second line', both('doct2', 'props.runs')), address('headerLink', 'Header address', both('docb', 'props.link')), word('searchWords', 'Search words', both('search', 'props.placeholder'))],
  }
  return screen(style, spec, "shadcn's sidebar-05: a header link, a search form and collapsible items with sub-menus.", `Search does nothing as inserted. ${limitSentence('shadcn.sidebar-05')}`)
}

/** sidebar-06's footer: `p-1` round a card (`gap-2 py-4 shadow-none`, header and content `px-4`, title `text-sm`) with an email field and a sidebar-primary Subscribe button. The button is `type: 'button'`: a button in a form with no link would submit the email (nothing is posted as inserted). */
function optInForm(style: StyleName, pre: string): Node {
  const card = structuredClone(cardKit(style).looks[0].tree) as Node
  const rename = (n: Node): Node => ({ ...n, id: `${pre}o${n.id}`, ...(n.children ? { children: n.children.map(rename) } : {}) })
  const root = rename(card)
  const [head, content] = root.children!
  const base = root.style!.base as Record<string, unknown>
  const { shadow, ...cardBase } = base
  const ring = Array.isArray(shadow) ? shadow.filter((x) => !(x as { style?: string }).style) : []
  root.style = { ...root.style, base: { ...cardBase, padding: [16, 0, 16, 0], gap: 8, ...(ring.length ? { shadow: ring } : {}) } } as never
  // the card's `dark` layer draws its `shadow-sm` again (shadcn's card is `shadow-none` in both): only the ring stays
  const dark = (root.style as { dark?: { shadow?: { style?: string }[] } }).dark
  if (dark?.shadow) root.style = { ...(root.style as object), dark: { ...dark, shadow: dark.shadow.filter((x) => !x.style) } } as never
  head.style = { ...head.style, base: { ...head.style!.base, padding: [0, 16, 0, 16] } } as never
  const [title, desc] = head.children!
  title.props = { ...title.props, level: 'p', runs: [{ text: 'Subscribe to our newsletter' }] } as never
  title.style = { ...title.style, base: { ...title.style!.base, size: 14, lineHeight: 20 / 14 } } as never
  desc.props = { ...desc.props, runs: [{ text: 'Opt-in to receive updates and news about the sidebar.' }] } as never
  const email = sidebarInput(style, `${pre}oemail`, { input: 'email', post: 'email', placeholder: 'Email', padLeft: style === 'new-york' ? 12 : 10 })
  const sm = buttonKit(style).styleOf('default', style === 'new-york' ? 'sm' : 'default')
  const { shadow: _s, ...smBase } = sm.base as Record<string, unknown> // shadow-none
  const submit: Node = { id: `${pre}osubmit`, kind: 'button', name: 'Subscribe', slot: {}, props: { label: 'Subscribe', type: 'button' } as never, style: { ...sm, base: { ...smBase, width: 'fill', bg: c('sidebar-primary'), color: c('sidebar-primary-foreground') } } as never }
  content.style = { ...content.style, base: { ...(content.style?.base ?? {}), padding: [0, 16, 0, 16] } } as never
  content.children = [{ id: `${pre}oform`, kind: 'form', name: 'Opt-in form', slot: {}, required: false, style: { base: {} }, children: [{ id: `${pre}ogrid`, kind: 'column', name: 'Fields', slot: {}, style: { base: { gap: 10 } }, children: [email, submit] }] } as Node]
  return { id: `${pre}opt`, kind: 'column', name: 'Newsletter', slot: {}, style: { base: { padding: 4 } }, children: [root] } as Node
}

/** sidebar-06: a header link, one group of four items that each open a menu of links beside them (the item keeps its fill while its menu is open), and an opt-in card in the footer. */
export function sidebar06Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const nav = NAV.slice(0, 4)
  const spec: Spec = {
    id: 'shadcn.sidebar-06',
    name: 'Sidebar 06',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Documentation', sub: 'v1.0.0', logo: 'gallery-vertical-end', link: true, chevrons: false, kind: 'offcanvas' })] } as Node],
    groups: [{ key: 'nav', items: nav.map(([t, rows]) => ({ key: t, label: t, menuRows: rows, menu: (id: string) => p.panel(id, rows.map((r) => ({ t: 'item', text: r, link: true }) as Row), { side: 'right', align: 'start', width: style === 'new-york' ? 224 : 239, radius: 10, offset: 4, phoneAlign: 'end' }) })) }],
    footer: (pre) => [optInForm(style, pre)],
    inset: [placeholders()],
    settings: [
      { key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting,
      word('headerSub', 'Header second line', both('doct2', 'props.runs')),
      address('headerLink', 'Header address', both('docb', 'props.link')),
      word('optTitle', 'Newsletter title', both('otitle', 'props.runs')),
      word('optDescription', 'Newsletter description', both('odescription', 'props.runs')),
      word('emailPlaceholder', 'Email placeholder', both('oemail', 'props.placeholder')),
      word('subscribeWords', 'Subscribe words', both('osubmit', 'props.label')),
    ],
  }
  return screen(style, spec, "shadcn's sidebar-06: a header link, items that open menus of links, a newsletter card.", `Subscribe sends nothing as inserted. ${limitSentence('shadcn.sidebar-06')}`)
}

export function sidebar03Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const spec: Spec = {
    id: 'shadcn.sidebar-03',
    name: 'Sidebar 03',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Documentation', sub: 'v1.0.0', logo: 'gallery-vertical-end', link: true, chevrons: false, kind: 'offcanvas' })] } as Node],
    groups: [{ key: 'nav', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, items: [], sub: items.map((s) => ({ key: s, label: s, current: s === 'Data Fetching' })) })) as never }],
    bar: { h: 64, px: 12, border: true, ml: 0, crumbs: true, nySep: 0 },
    inset: [placeholders()],
    settings: [{ key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting, word('headerSub', 'Header second line', both('doct2', 'props.runs')), address('headerLink', 'Header address', both('docb', 'props.link'))],
  }
  // sidebar-03 is one group of top-level links, each with a sub-menu: the items are the top-level links and their `sub` the sub-menu
  spec.groups = [{ key: 'nav', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, sub: items.map((s) => ({ key: s, label: s, current: s === 'Data Fetching' })) })) }]
  return screen(style, spec, "shadcn's sidebar-03: a header link and links that each hold a sub-menu.", limitSentence('shadcn.sidebar-03'))
}

/** sidebar-04: the floating variant at 19rem: sidebar-03's header link and its five bold links with a sub-menu each, the sub-menu with no rule (`ml-0 border-l-0 px-1.5`) and `gap-2` between the links; the inset's header has no rule and the boxes no padding above. */
export function sidebar04Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const spec: Spec = {
    id: 'shadcn.sidebar-04',
    name: 'Sidebar 04',
    variant: 'floating',
    collapsible: 'offcanvas',
    width: 304,
    guide: '',
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Documentation', sub: 'v1.0.0', logo: 'gallery-vertical-end', link: true, chevrons: false, kind: 'offcanvas' })] } as Node],
    groups: [{ key: 'nav', flat: true, menuGap: 8, items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, subPlain: true, sub: items.map((x) => ({ key: x, label: x, current: x === 'Data Fetching' })) })) }],
    bar: { h: 64, px: 16, border: false, ml: -4, crumbs: true },
    inset: [placeholders(true)],
    settings: [{ key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting, word('headerSub', 'Header second line', both('doct2', 'props.runs')), address('headerLink', 'Header address', both('docb', 'props.link'))],
  }
  return screen(style, spec, "shadcn's sidebar-04: a floating sidebar, 19rem wide, with a header link and links that each hold a sub-menu.", limitSentence('shadcn.sidebar-04'))
}

/** sidebar-14: the sidebar on the right (`side="right"`): a Table of Contents group of the same links and sub-menus as sidebar-03, and an inset whose header holds the breadcrumb and, at its end, the trigger turned half round. */
export function sidebar14Kit(style: StyleName): BlockDef {
  const spec: Spec = {
    id: 'shadcn.sidebar-14',
    name: 'Sidebar 14',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    side: 'right',
    guide: '',
    header: () => [],
    groups: [{ key: 'nav', label: 'Table of Contents', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, sub: items.map((x) => ({ key: x, label: x, current: x === 'Data Fetching' })) })) }],
    bar: { h: 64, px: 16, border: true, ml: -4, crumbs: true, end: true },
    inset: [placeholders()],
  }
  return screen(style, spec, "shadcn's sidebar-14: a sidebar on the right with a table of contents, and the trigger at the end of the page's header.", limitSentence('shadcn.sidebar-14'))
}

/** The user menu of the footer (sidebar-07 and -08: `NavUser`): the avatar button and its menu. */
const userFooter = (p: ReturnType<typeof screenParts>, kind: Collapsible, /** Base's sidebar-07 menu is `w-fit` with the style's own corners */ fit = false) => (pre: string): Node[] => {
      const round = p.style !== 'new-york'
      const u = p.lg(pre, { id: 'user', title: 'shadcn', sub: 'm@example.com', letters: 'CN', round, opens: `${pre}umenu`, chevrons: true, kind, titleWeight: 500, small: true, tight: true })
      u.children!.push(p.panel(`${pre}umenu`, [{ t: 'user', name: 'shadcn', email: 'm@example.com', letters: 'CN', round }, { t: 'sep' }, { t: 'item', text: 'Upgrade to Pro', icon: 'sparkles' }, { t: 'sep' }, { t: 'item', text: 'Account', icon: 'badge-check' }, { t: 'item', text: 'Billing', icon: 'credit-card' }, { t: 'item', text: 'Notifications', icon: 'bell' }, { t: 'sep' }, { t: 'item', text: 'Log out', icon: 'log-out' }], fit ? { side: 'right', align: 'end', width: 'fit', offset: 4 } : { side: 'right', align: 'end', width: 'button', minWidth: 224, offset: 4, radius: 10 }))
      return [{ id: `${pre}usr`, kind: 'list', name: 'User', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [u] } as Node]
    
}

/** The settings of `NavUser` and of the project rows (sidebar-07 and -08). */
export const userSettings = (): Setting[] => [
  { key: 'userName', label: 'User name', type: 'text', fn: 'shadcn.sidebar.userName' },
  word('userEmail', 'User email', [...both('usert2', 'props.runs'), ...both('umenu0ve', 'props.runs')]),
  { key: 'initials', label: 'User initials', type: 'text', fn: 'shadcn.sidebar.userInitials' },
  ...[2, 4, 5, 6, 8].map((r, i) => word(`account${i + 1}`, `User menu row ${i + 1}`, both(`umenu${r}b`, 'props.label'))),
]
const projectSettings = (): Setting[] => [
  ...[['viewProject', 'View Project', 0], ['shareProject', 'Share Project', 1], ['deleteProject', 'Delete Project', 3]].map(([k, l, r]) => word(k as string, `${l} words`, [0, 1, 2].flatMap((n) => both(`g1i${n}pm${r}b`, 'props.label')))),
  word('moreName', 'Project action name (read by a screen reader)', [0, 1, 2].flatMap((n) => both(`g1i${n}ai`, 'props.label'))),
]

/** The sidebar of sidebar-08 and -16: a header link, Platform (rows that are links, each with its own chevron action that folds its sub-menu; Playground starts open), Projects (a menu action each), a secondary group at the bottom, and sidebar-07's user menu. */
function app08(style: StyleName) {
  const p = screenParts(style)
  const projectMenu = (id: string) => p.panel(id, [{ t: 'item', text: 'View Project', icon: 'folder', muted: true }, { t: 'item', text: 'Share Project', icon: 'share', muted: true }, { t: 'sep' }, { t: 'item', text: 'Delete Project', icon: 'trash-2', muted: true }], { side: 'right', align: 'start', width: 192, offset: 4, phoneAlign: 'end' })
  const nav: Group['items'] = [
    { key: 'playground', label: 'Playground', icon: 'square-terminal', foldBy: 'action', open: true, sub: ['History', 'Starred', 'Settings'].map((x) => ({ key: x, label: x })) },
    { key: 'models', label: 'Models', icon: 'bot', foldBy: 'action', sub: ['Genesis', 'Explorer', 'Quantum'].map((x) => ({ key: x, label: x })) },
    { key: 'docs', label: 'Documentation', icon: 'book-open', foldBy: 'action', sub: ['Introduction', 'Get Started', 'Tutorials', 'Changelog'].map((x) => ({ key: x, label: x })) },
    { key: 'settings', label: 'Settings', icon: 'settings-2', foldBy: 'action', sub: ['General', 'Team', 'Billing', 'Limits'].map((x) => ({ key: x, label: x })) },
  ]
  const parts: Pick<Spec, 'header' | 'groups' | 'footer' | 'settings'> = {
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Acme Inc', sub: 'Enterprise', logo: style === 'new-york' ? 'command' : 'terminal', link: true, chevrons: false, kind: 'offcanvas', small: true, tight: true })] } as Node],
    groups: [
      { key: 'platform', label: 'Platform', items: nav },
      { key: 'projects', label: 'Projects', items: [{ key: 'design', label: 'Design Engineering', icon: 'frame', action: projectMenu }, { key: 'sales', label: 'Sales & Marketing', icon: 'chart-pie', action: projectMenu }, { key: 'travel', label: 'Travel', icon: 'map', action: projectMenu }, { key: 'more', label: 'More', icon: 'ellipsis', plain: true }] },
      { key: 'secondary', pushDown: true, items: [{ key: 'support', label: 'Support', icon: 'life-buoy', size: 'sm' }, { key: 'feedback', label: 'Feedback', icon: 'send', size: 'sm' }] },
    ],
    footer: userFooter(p, 'offcanvas'),
    settings: [
      { key: 'headerTitle', label: 'Header title', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting,
      word('headerSub', 'Header second line', both('doct2', 'props.runs')),
      address('headerLink', 'Header address', both('docb', 'props.link')),
      ...userSettings(),
      ...projectSettings(),
    ],
  }
  return parts
}

/** sidebar-08: the inset variant. */
export function sidebar08Kit(style: StyleName): BlockDef {
  const spec: Spec = {
    id: 'shadcn.sidebar-08',
    name: 'Sidebar 08',
    variant: 'inset',
    collapsible: 'offcanvas',
    guide: '',
    bar: { h: 64, px: 16, border: false, ml: -4, crumbs: true },
    ...app08(style),
    inset: [placeholders(true)],
  }
  return screen(style, spec, "shadcn's sidebar-08: the inset variant, rows with a fold action, projects, a bottom group, a user menu.", `Menus choose nothing as inserted. ${limitSentence('shadcn.sidebar-08')}`)
}

/** sidebar-16: sidebar-08's sidebar under a site header that holds the trigger, the breadcrumb and a search form. */
export function sidebar16Kit(style: StyleName): BlockDef {
  const app = app08(style)
  const input = sidebarInput(style, 'search', { input: 'search', post: 'search', placeholder: 'Type to search...', padLeft: 28 })
  // below 768 px the text is 16 px: with core's 5 px above and 3 px below it sits 1 px lower than shadcn's
  input.style = { ...input.style, ...(style === 'new-york' ? {} : { base: { ...input.style!.base, padding: [5, 10, 3, 28] } }), md: { ...(input.style!.md as object), padding: [4, style === 'new-york' ? 12 : 10, 4, 28] } } as never
  const search: Node = { id: 'sform', kind: 'form', name: 'Search form', slot: { grow: 1 }, required: false, style: { base: {} }, children: [{ id: 'swrap', kind: 'column', name: 'Search', slot: { align: 'end' }, style: { base: { position: 'relative', width: px(style === 'new-york' ? 196 : 194) }, phone: { width: 'fill' } } as never, children: [input, { ...lucideShape('sicon', 'search', 0, 0), placement: undefined, props: { ...lucideShape('sicon', 'search', 0, 0).props, stroke: { color: c('foreground'), width: 2 } }, style: { base: { position: 'absolute', inset: { top: px(8), left: px(8) }, width: px(16), height: px(16), opacity: 0.5 } } } as unknown as Node] } as Node] }
  const spec: Spec = {
    id: 'shadcn.sidebar-16',
    name: 'Sidebar 16',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    ...app,
    site: [search],
    inset: [placeholders()],
    settings: [...app.settings!, word('searchWords', 'Search words', 'search.props.placeholder')],
  }
  return screen(style, spec, "shadcn's sidebar-16: a site header with a search, above the sidebar.", `The search sends nothing. ${limitSentence('shadcn.sidebar-16')}`)
}

export function sidebar07Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  // Base's block writes its own menus: `w-fit`, AudioLines and Terminal for the teams, and in the project's menu plain icons, ArrowRight and a destructive Delete
  const base = style !== 'new-york'
  const teams = [['Acme Inc', 'Enterprise', 'gallery-vertical-end'], ['Acme Corp.', 'Startup', base ? 'audio-lines' : 'audio-waveform'], ['Evil Corp.', 'Free', base ? 'terminal' : 'command']] as const
  const nav: Group['items'] = [
    { key: 'playground', label: 'Playground', icon: 'square-terminal', folds: true, open: true, tip: true, sub: ['History', 'Starred', 'Settings'].map((s) => ({ key: s, label: s })) },
    { key: 'models', label: 'Models', tip: true, icon: 'bot', folds: true, sub: ['Genesis', 'Explorer', 'Quantum'].map((s) => ({ key: s, label: s })) },
    { key: 'docs', label: 'Documentation', tip: true, icon: 'book-open', folds: true, sub: ['Introduction', 'Get Started', 'Tutorials', 'Changelog'].map((s) => ({ key: s, label: s })) },
    { key: 'settings', label: 'Settings', tip: true, icon: 'settings-2', folds: true, sub: ['General', 'Team', 'Billing', 'Limits'].map((s) => ({ key: s, label: s })) },
  ]
  const projectMenu = (id: string) => p.panel(id, [{ t: 'item', text: 'View Project', icon: 'folder', muted: !base }, { t: 'item', text: 'Share Project', icon: base ? 'arrow-right' : 'forward', muted: !base }, { t: 'sep' }, { t: 'item', text: 'Delete Project', icon: 'trash-2', muted: !base, danger: base }], { side: 'right', align: 'start', width: base ? 'fit' : 192, offset: 4, phoneAlign: 'end', ...(base ? {} : { radius: 10 }) })
  const spec: Spec = {
    id: 'shadcn.sidebar-07',
    name: 'Sidebar 07',
    variant: 'sidebar',
    collapsible: 'icon',
    guide: '',
    bar: { h: 64, hClosed: 48, px: 16, border: false, ml: -4, crumbs: true },
    header: (pre) => {
      const sw = p.lg(pre, { id: 'team', title: 'Acme Inc', sub: 'Enterprise', logo: 'gallery-vertical-end', opens: `${pre}tmenu`, chevrons: true, kind: 'icon', small: true, tight: true })
      sw.children!.push(p.panel(`${pre}tmenu`, [{ t: 'label', text: 'Teams', muted: true }, ...teams.map(([n, , i]) => ({ t: 'item', text: n, box: i, ...(base ? { boxSize: 16 } : {}), shortcut: `⌘${teams.findIndex((x) => x[0] === n) + 1}` }) as Row), { t: 'sep' }, { t: 'item', text: 'Add team', box: 'plus', boxSize: 16, strong: true } as Row], base ? { side: 'right', align: 'start', width: 'fit', offset: 4 } : { side: 'right', align: 'start', width: 'button', minWidth: 224, offset: 4, radius: 10 }))
      return [{ id: `${pre}tsw`, kind: 'list', name: 'Team', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [sw] } as Node]
    },
    groups: [
      { key: 'platform', label: 'Platform', items: nav },
      { key: 'projects', label: 'Projects', hideWhenIcon: true, items: [{ key: 'design', label: 'Design Engineering', icon: 'frame', action: projectMenu }, { key: 'sales', label: 'Sales & Marketing', icon: 'chart-pie', action: projectMenu }, { key: 'travel', label: 'Travel', icon: 'map', action: projectMenu }, { key: 'more', label: 'More', icon: 'ellipsis', muted: true }] },
    ],
    footer: userFooter(p, 'icon', base),
    inset: [placeholders(true)],
    settings: [
      { key: 'headerTitle', label: 'Team name', type: 'text', fn: 'shadcn.sidebar.headerTitle' } as Setting,
      word('headerSub', 'Team plan', both('teamt2', 'props.runs')),
      word('teamsLabel', 'Teams menu label', both('tmenu0l', 'props.runs')),
      ...teams.map((_, i) => word(`team${i + 1}`, `Team ${i + 1} name`, both(`tmenu${i + 1}b`, 'props.label'))),
      ...teams.map((_, i) => word(`key${i + 1}`, `Team ${i + 1} shortcut`, both(`tmenu${i + 1}h`, 'props.runs'))),
      word('addTeam', 'Add team words', both('tmenu5b', 'props.label')),
      ...userSettings(),
      ...projectSettings(),
    ],
  }
  return screen(style, spec, "shadcn's sidebar-07: icon collapse, team and user menus, tooltips look.", `Menus choose nothing as inserted. ${limitSentence('shadcn.sidebar-07')}`, true)
}

/** The css ceiling the screens over it say in their guide, README row and status: the weight test (`sidebar-weight.spec.ts`) checks each against the measured page, so that none can drift. */
export const CSS_LIMITS: Record<string, { limit: number; tooltips?: number }> = {
  'shadcn.sidebar-01': { limit: 30000 },
  'shadcn.sidebar-02': { limit: 31000 },
  'shadcn.sidebar-03': { limit: 24000 },
  'shadcn.sidebar-04': { limit: 24000 },
  'shadcn.sidebar-05': { limit: 29000 },
  'shadcn.sidebar-06': { limit: 34000 },
  'shadcn.sidebar-07': { limit: 42000, tooltips: 46000 },
  'shadcn.sidebar-08': { limit: 40000 },
  'shadcn.sidebar-09': { limit: 37000 },
  'shadcn.sidebar-10': { limit: 46000 },
  'shadcn.sidebar-11': { limit: 34000 },
  'shadcn.sidebar-14': { limit: 23000 },
  'shadcn.sidebar-16': { limit: 40000 },
}
export const limitSentence = (id: string) => {
  const l = CSS_LIMITS[id]
  return `Set limits.css to ${l.limit} in culm.json${l.tooltips ? ` (${l.tooltips} with tooltips)` : ''}.`
}

/** A screen's block: the sidebar of its spec in each variant it has (one look, `default`), its settings (made from the spec, each writing both copies) and its guide (made from the same settings). */
export function screen(style: StyleName, spec: Spec, what: string, tail: string, tips = false): BlockDef {
  const settings = [...groupSettings(spec.groups), ...(spec.settings ?? []), ...frameSettings().map((x) => (spec.site && x.key === 'toggleName' ? { ...x, actions: [{ do: 'set' as const, path: ['trigic.props.label', 'mtrigic.props.label'] }] } : x)), ...pageSettings(!spec.bar?.pageOnly)]
  const guide = `${what} Settings: ${settingList(settings)}. ${SHARED_GUIDE} ${tail}`.trim()
  return {
    id: spec.id,
    // one more than at the review fixes of 2026-12-23 (rhea's corners in every screen), and one more again for the screens the recheck's fixes changed (06, 07, 08, 10, 16); sidebar-09, -11 and -16 are a version behind the older screens. All one more for the fixes of 2026-12-27
    version: (['shadcn.sidebar-09', 'shadcn.sidebar-11', 'shadcn.sidebar-16'].includes(spec.id) ? 3 : 4) + (['shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-10', 'shadcn.sidebar-16'].includes(spec.id) ? 1 : 0),
    name: spec.name,
    category: 'screens',
    guide,
    looks: [{ id: 'default', name: 'Default', tree: sidebarTree(style, spec) }, ...(tips ? [{ id: 'tooltips', name: 'With tooltips', tree: sidebarTree(style, { ...spec, tips: true }) }] : [])],
    settings,
  }
}
