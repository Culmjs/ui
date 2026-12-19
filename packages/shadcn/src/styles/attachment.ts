import type { StyleName } from './index.ts'

// shadcn.attachment: the numbers of each style. new-york is new-york-v4 attachment.tsx at c666d3cf; nova is style-nova.css (.cn-attachment*), the same numbers as new-york (rounded-xl, rounded-lg at xs, focus-within:ring-ring/50);
// rhea is style-rhea.css: rounded-2xl (--radius-2xl, 1.8 x the base radius, 18 px), rounded-xl at xs (14 px), focus-within:ring-ring/30. Its action is the style's ghost icon-xs button (buttonKit).

export type AttachmentValues = {
  /** the card's corners per size (the media keeps rounded-lg and, at xs, rounded-md, in every style) */
  radius: { default: number; sm: number; xs: number }
  /** the palette colour of the focus ring drawn by the trigger (ring-ring/50 or /30) */
  ring: 'ring-50' | 'ring-30'
}

const newYork: AttachmentValues = { radius: { default: 14, sm: 14, xs: 10 }, ring: 'ring-50' }
const nova: AttachmentValues = { radius: { default: 14, sm: 14, xs: 10 }, ring: 'ring-50' }
const rhea: AttachmentValues = { radius: { default: 18, sm: 18, xs: 14 }, ring: 'ring-30' }

export const attachmentValues: Record<StyleName, AttachmentValues> = { 'new-york': newYork, nova, rhea }
