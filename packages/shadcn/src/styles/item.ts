import type { StyleName } from './index.ts'

// shadcn.item: the numbers of each style. new-york is new-york-v4 item.tsx at c666d3cf; nova and rhea are registry/styles/style-<name>.css (.cn-item*) over bases/base/ui/item.tsx.
// Every number is one of the Tailwind classes (gap-4 is 16, py-2.5 is 10, rounded-md is 8, size-8 is 32).
export type ItemSize = {
  gap: number
  padding: number | [number, number, number, number]
  /** the image media's side: size-10 (40), `group-data-[size=sm]/item:size-8` (32), `group-data-[size=xs]/item:size-6` (24); new-york has no size classes on it */
  image: number
  /** ItemContent's gap: gap-1 (4), `group-data-[size=xs]/item:gap-0` (nova) or `gap-0.5` (rhea) */
  contentGap: number
  /** the description's type: text-sm (14), `group-data-[size=xs]/item:text-xs` (12), over the style's line */
  descSize: number
  descLine: number
}
export type ItemValues = {
  /** the corner: rounded-md 8, rounded-lg 10, rounded-2xl 18 */
  radius: number
  sizes: { default: ItemSize; sm: ItemSize; /** nova and rhea only (`cn-item-size-xs`) */ xs?: ItemSize }
  /** nova and rhea size the image media through the `image` node (the box hugs it), so the size option can write it; new-york's media is the 40 px box (its tree is kept) */
  imageSized: boolean
  /** rhea's xs picture is `rounded-lg` (10) where its default is rounded-xl */
  imageRadiusXs?: number
  /** the link form's focus ring: new-york's is on the link laid over the item; nova and rhea draw it with `focusWithin` on the item, written by the `link` option */
  linkFocus: 'cover' | 'within'
  /** the icon variant's media: new-york draws a 32 px bordered, muted square (size-8 rounded-sm border bg-muted); nova and rhea draw the bare svg (`[&_svg:not([class*='size-'])]:size-4`) */
  iconBox: boolean
  /** the image media's corner: rounded-sm 6 (nova, new-york), rounded-xl 14 (rhea) */
  imageRadius: number
  /** the link form's hover fill: new-york `[a]:hover:bg-accent/50`, nova and rhea `[a]:hover:bg-muted` */
  linkHover: 'accent-50' | 'muted'
  /** the description: new-york and nova leading-normal (1.5), rhea the text-sm line (20 over 14); new-york's has text-balance */
  description: { lineHeight: number; balance: boolean }
}

const newYork: ItemValues = {
  radius: 8,
  sizes: {
    default: { gap: 16, padding: 16, image: 40, contentGap: 4, descSize: 14, descLine: 1.5 },
    sm: { gap: 10, padding: [12, 16, 12, 16], image: 40, contentGap: 4, descSize: 14, descLine: 1.5 },
  },
  imageSized: false,
  linkFocus: 'cover',
  iconBox: true,
  imageRadius: 6,
  linkHover: 'accent-50',
  description: { lineHeight: 1.5, balance: true },
}
// nova: .cn-item rounded-lg border; size default and sm are both gap-2.5 px-3 py-2.5, xs gap-2 px-2.5 py-2. The title is `line-clamp-1 flex`: `flex` wins the display in the built css, so the clamp does nothing and a long title wraps (no clamp here either)
const nova: ItemValues = {
  radius: 10,
  sizes: {
    default: { gap: 10, padding: [10, 12, 10, 12], image: 40, contentGap: 4, descSize: 14, descLine: 1.5 },
    sm: { gap: 10, padding: [10, 12, 10, 12], image: 32, contentGap: 4, descSize: 14, descLine: 1.5 },
    xs: { gap: 8, padding: [8, 10, 8, 10], image: 24, contentGap: 0, descSize: 12, descLine: 1.5 },
  },
  imageSized: true,
  linkFocus: 'within',
  iconBox: false,
  imageRadius: 6,
  linkHover: 'muted',
  description: { lineHeight: 1.5, balance: false },
}
// rhea: .cn-item rounded-2xl border; default gap-3.5 px-4 py-3.5, sm gap-3.5 px-3.5 py-3; the image media is rounded-xl
const rhea: ItemValues = {
  radius: 18,
  sizes: {
    default: { gap: 14, padding: [14, 16, 14, 16], image: 40, contentGap: 4, descSize: 14, descLine: 20 / 14 },
    sm: { gap: 14, padding: [12, 14, 12, 14], image: 32, contentGap: 4, descSize: 14, descLine: 20 / 14 },
    // rhea's description has no `group-data-[size=xs]:text-xs` (nova's has): it stays text-sm
    xs: { gap: 8, padding: [8, 10, 8, 10], image: 24, contentGap: 2, descSize: 14, descLine: 20 / 14 },
  },
  imageSized: true,
  imageRadiusXs: 10,
  linkFocus: 'within',
  iconBox: false,
  imageRadius: 14,
  linkHover: 'muted',
  description: { lineHeight: 20 / 14, balance: false },
}

export const itemValues: Record<StyleName, ItemValues> = { 'new-york': newYork, nova, rhea }
