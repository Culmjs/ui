import type { StyleName } from './index.ts'

// shadcn.sidebar and its screens: the numbers of each style. new-york is new-york-v4 ui/sidebar.tsx at c666d3cf (every number is one of its Tailwind classes: p-2 is 8, gap-1 is 4, h-8 is 32, mx-3.5 is 14, px-2.5 is 10, w-5 is 20).
// nova and rhea are Base UI's sidebar.tsx with style-nova.css and style-rhea.css (`.cn-sidebar-*`): the differences are the gaps, the corners (with --radius 0.625rem: md is 8, lg 10, xl 14, 2xl 18), the ring width (2, 3), and Rhea's menu button padding (px-3, py-2, 10 px at the icon's side).
// The widths are the same in every style: 16rem, 3rem for the icon rail, 18rem for the phone's sheet.
export type SidebarValues = {
  /** the gap between the groups of the content (`gap-2` in new-york and rhea, `gap-0` in nova) */
  contentGap: number
  /** the gap between the rows of a menu (`gap-1`, `gap-0` in nova, `gap-0.5` in rhea) */
  menuGap: number
  /** the group's label: `h-8 rounded-md px-2 text-xs`, rhea `rounded-xl px-3` and a 3 px ring */
  label: { px: number; radius: number; ring: number }
  /** a menu button: the corner, the side padding, the ring width and, where the style says `has-[>svg:first-child]:pl-2.5`, the padding at the icon's side */
  button: { radius: number; px: number; ring: number; iconPad: number }
  /** a sub-menu's button: `h-7 rounded-md px-2` (rhea `rounded-xl px-3`) */
  sub: { radius: number; px: number; ring: number }
  /** the floating variant: new-york draws `rounded-lg border shadow-sm`, nova and rhea `rounded-lg ring-1 shadow-sm` (rhea 2xl) */
  floating: { radius: number; edge: 'border' | 'ring' }
  /** the inset variant's content: `rounded-xl shadow-sm` (rhea 2xl) */
  inset: { radius: number }
  /** nova and rhea: `no-scrollbar` on the content (new-york shows the browser's scrollbar when the groups overflow) */
  noScrollbar: boolean
  /** the sidebar's search input: `bg-background` (new-york, nova) or `bg-input/50` (rhea) */
  input: 'background' | 'input-50'
  /** the avatar's corner (`rounded-lg`: 10 with --radius 0.625rem) */
  avatar: number
  /** nova and rhea: Base's Avatar draws a 1 px circle in the border colour round the square (`after:border after:rounded-full`) */
  avatarRing: boolean
}

export const SIDEBAR_WIDTH = 256
export const SIDEBAR_ICON = 48
export const SIDEBAR_MOBILE = 288

export const sidebarValues: Record<StyleName, SidebarValues> = {
  'new-york': { contentGap: 8, menuGap: 4, label: { px: 8, radius: 8, ring: 2 }, button: { radius: 8, px: 8, ring: 2, iconPad: 8 }, sub: { radius: 8, px: 8, ring: 2 }, floating: { radius: 10, edge: 'border' }, inset: { radius: 14 }, input: 'background', avatar: 10, avatarRing: false, noScrollbar: false },
  nova: { contentGap: 0, menuGap: 0, label: { px: 8, radius: 8, ring: 2 }, button: { radius: 8, px: 8, ring: 2, iconPad: 8 }, sub: { radius: 8, px: 8, ring: 2 }, floating: { radius: 10, edge: 'ring' }, inset: { radius: 14 }, input: 'background', avatar: 10, avatarRing: true, noScrollbar: true },
  rhea: { contentGap: 8, menuGap: 2, label: { px: 12, radius: 19.6, ring: 3 }, button: { radius: 19.6, px: 12, ring: 3, iconPad: 10 }, sub: { radius: 19.6, px: 12, ring: 3 }, floating: { radius: 18, edge: 'ring' }, inset: { radius: 18 }, input: 'input-50', avatar: 10, avatarRing: true, noScrollbar: true },
}
