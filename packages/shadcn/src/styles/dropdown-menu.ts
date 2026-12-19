import type { StyleName } from './index.ts'
import { panelValues, type PanelValues } from './popup.ts'

// shadcn.dropdown-menu: new-york is new-york-v4 dropdown-menu.tsx at c666d3cf (content `min-w-[8rem] rounded-md border bg-popover p-1 shadow-md`; item `gap-2 rounded-sm px-2 py-1.5 text-sm`; label `px-2 py-1.5 text-sm font-medium`; checkbox and radio items `py-1.5 pr-2 pl-8`, their indicator `absolute left-2 size-3.5`; separator `-mx-1 my-1 h-px bg-border`; shortcut `ml-auto text-xs tracking-widest`).
// nova (style-nova.css .cn-dropdown-menu-*): `rounded-lg p-1 shadow-md ring-1`; item `gap-1.5 rounded-md px-1.5 py-1 text-sm`; label `px-1.5 py-1 text-xs font-medium`; checkbox and radio items `py-1 pr-8 pl-1.5`, indicator `absolute right-2`.
// nova and rhea are opaque and animated like new-york: the translucent menu (`cn-menu-translucent`: `bg-popover/70`, a blur, `animate-none!`) is the opt-in `menuColor: "default-translucent"`, which the shadcn CLI removes for the default "default" (registry/config.ts); the opening is `duration-100` in both. rhea: `rounded-2xl p-1 shadow-lg ring-1`; item `gap-2 min-h-7 rounded-xl px-2 py-1.5 text-sm`; label `px-2 py-1 text-xs`; separator `bg-border/50`; checkbox and radio items `py-1.5 pr-8 pl-2`.
// The demo menus are `w-56` (224 px): the content's own width is Base's `--anchor-width` with `min-w-32`, which no static page can set.
export type MenuValues = PanelValues & {
  /** w-56, the docs' demo */
  width: number
  item: { gap: number; px: number; py: number; minH: number; radius: number }
  label: { px: number; py: number; size: number; line: number; weight: number; muted: boolean }
  /** the separator's colour is `border`, at `alpha` */
  separator: { alpha: number }
  /** `check`: the indicator's side and the item's padding on that side (left in new-york, right in nova and rhea) */
  check: { side: 'left' | 'right'; pad: number; offset: number }
  /** the submenu's top edge against its row (Radix's alignOffset: none in new-york, -3 in Base's nova and rhea) */
  subTop: number
}

export const menuValues: Record<StyleName, MenuValues> = {
  'new-york': { ...panelValues['new-york'], width: 224, item: { gap: 8, px: 8, py: 6, minH: 0, radius: 6 }, label: { px: 8, py: 6, size: 14, line: 20, weight: 500, muted: false }, separator: { alpha: 1 }, check: { side: 'left', pad: 32, offset: 8 }, subTop: 0 },
  nova: { ...panelValues.nova, width: 224, item: { gap: 6, px: 6, py: 4, minH: 0, radius: 8 }, label: { px: 6, py: 4, size: 12, line: 16, weight: 500, muted: true }, separator: { alpha: 1 }, check: { side: 'right', pad: 32, offset: 8 }, subTop: -3 },
  rhea: { ...panelValues.rhea, radius: 18, width: 224, item: { gap: 8, px: 8, py: 6, minH: 28, radius: 14 }, label: { px: 8, py: 4, size: 12, line: 16, weight: 400, muted: true }, separator: { alpha: 0.5 }, check: { side: 'right', pad: 32, offset: 8 }, subTop: -3 },
}
