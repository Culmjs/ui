import type { StyleName } from './index.ts'

// shadcn.card: the numbers of each style. new-york is new-york-v4 card.tsx at c666d3cf; every number is one of its Tailwind classes (py-6 and gap-6 are 24, rounded-xl is 14, gap-2 is 8, px-6 is 24).

/** A text run: type size, weight and line height (a multiple of the size). */
export type Run = { size: number; weight?: number; lineHeight: number }

export type CardValues = {
  /** the card's padding and gap (new-york py-6 gap-6; nova py-(--card-spacing)) */
  pad: number
  gap: number
  radius: number
  /** the gap in the header, between the title and the description (and before a CardAction) */
  headGap: number
  /** where the horizontal padding sits: on the card (new-york: the same pixels as px-6 on each part, and three padding rules fewer in a page that holds 16,000 bytes of css), or on the header, the content and the footer (nova, rhea) */
  padOn: 'card' | 'parts'
  /** how the card's edge is drawn: `border` is new-york's (a 1 px border and shadow-sm); `ring` is nova's and rhea's (a 1 px shadow ring of the palette colour `ring`; `shadow` adds shadow-sm) */
  edge: 'border' | 'ring'
  ring: string
  shadow: boolean
  /** the footer: `band` is nova's (a fill, a top border, padding on every side, running to the card's bottom edge); `plain` is a row of content */
  footer: 'plain' | 'band'
  title: Run
  /** the content's text */
  body: Run
}

const newYork: CardValues = {
  pad: 24,
  gap: 24,
  radius: 14,
  headGap: 8,
  padOn: 'card',
  edge: 'border',
  ring: '',
  shadow: true,
  footer: 'plain',
  title: { size: 16, weight: 600, lineHeight: 1 },
  body: { size: 16, lineHeight: 1.5 },
}

// nova: registry/styles/style-nova.css (.cn-card*) over bases/base/ui/card.tsx. --card-spacing is 4 (16 px); text-sm on the card; the title is text-base leading-snug font-medium.
const nova: CardValues = {
  pad: 16,
  gap: 16,
  radius: 14,
  headGap: 4,
  padOn: 'parts',
  edge: 'ring',
  ring: 'card-ring',
  shadow: false,
  footer: 'band',
  title: { size: 16, weight: 500, lineHeight: 1.375 },
  body: { size: 14, lineHeight: 20 / 14 },
}

// rhea: registry/styles/style-rhea.css (.cn-card*). --card-spacing is 5 (20 px); the card is rounded-[min(var(--radius-4xl),24px)], ring-foreground/5 (dark 10) and shadow-sm; the header gap is 1.5; the title is text-base font-medium (line 1.5);
// the footer is plain (px only: no band, no border), and the card keeps its bottom padding.
const rhea: CardValues = {
  pad: 20,
  gap: 20,
  radius: 24,
  headGap: 6,
  padOn: 'parts',
  edge: 'ring',
  ring: 'card-ring-rhea',
  shadow: true,
  footer: 'plain',
  title: { size: 16, weight: 500, lineHeight: 1.5 },
  body: { size: 14, lineHeight: 20 / 14 },
}

export const cardValues: Record<StyleName, CardValues> = { 'new-york': newYork, nova, rhea }
