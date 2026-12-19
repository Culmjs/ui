import type { StyleName } from './index.ts'

// shadcn.item: the numbers of each style. new-york is new-york-v4 item.tsx at c666d3cf; nova and rhea are registry/styles/style-<name>.css (.cn-item*) over bases/base/ui/item.tsx.
// Every number is one of the Tailwind classes (gap-4 is 16, py-2.5 is 10, rounded-md is 8, size-8 is 32).
export type ItemSize = { gap: number; padding: number | [number, number, number, number] }
export type ItemValues = {
  /** the corner: rounded-md 8, rounded-lg 10, rounded-2xl 18 */
  radius: number
  sizes: { default: ItemSize; sm: ItemSize }
  /** the icon variant's media: new-york draws a 32 px bordered, muted square (size-8 rounded-sm border bg-muted); nova and rhea draw the bare svg (`[&_svg:not([class*='size-'])]:size-4`) */
  iconBox: boolean
  /** the image media's corner: rounded-sm 6 (nova, new-york), rounded-xl 14 (rhea) */
  imageRadius: number
  /** the link form's hover fill: new-york `[a]:hover:bg-accent/50`, nova and rhea `[a]:hover:bg-muted` */
  linkHover: 'accent-50' | 'muted'
  /** the description: new-york and nova leading-normal (1.5), rhea the text-sm line (20 over 14); new-york's has text-balance */
  description: { lineHeight: number; balance: boolean }
  /** line-clamp-1 on the title (Base's ItemTitle; new-york's has none) */
  titleClamp: boolean
}

const newYork: ItemValues = {
  radius: 8,
  sizes: { default: { gap: 16, padding: 16 }, sm: { gap: 10, padding: [12, 16, 12, 16] } },
  iconBox: true,
  imageRadius: 6,
  linkHover: 'accent-50',
  description: { lineHeight: 1.5, balance: true },
  titleClamp: false,
}
// nova: .cn-item rounded-lg border; size default and sm are both gap-2.5 px-3 py-2.5
const nova: ItemValues = {
  radius: 10,
  sizes: { default: { gap: 10, padding: [10, 12, 10, 12] }, sm: { gap: 10, padding: [10, 12, 10, 12] } },
  iconBox: false,
  imageRadius: 6,
  linkHover: 'muted',
  description: { lineHeight: 1.5, balance: false },
  titleClamp: true,
}
// rhea: .cn-item rounded-2xl border; default gap-3.5 px-4 py-3.5, sm gap-3.5 px-3.5 py-3; the image media is rounded-xl
const rhea: ItemValues = {
  radius: 18,
  sizes: { default: { gap: 14, padding: [14, 16, 14, 16] }, sm: { gap: 14, padding: [12, 14, 12, 14] } },
  iconBox: false,
  imageRadius: 14,
  linkHover: 'muted',
  description: { lineHeight: 20 / 14, balance: false },
  titleClamp: true,
}

export const itemValues: Record<StyleName, ItemValues> = { 'new-york': newYork, nova, rhea }
