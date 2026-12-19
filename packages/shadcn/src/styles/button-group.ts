import type { StyleName } from './index.ts'

// shadcn.button-group: the numbers of each style. new-york is new-york-v4 button-group.tsx at c666d3cf; nova and rhea are registry/styles/style-<name>.css (.cn-button-group*) over bases/base/ui/button-group.tsx.
// The buttons are shadcn.button's, and the group squares the joined corners to the button's own corner; what the style changes is the text part and the separator.
export type ButtonGroupValues = {
  /** ButtonGroupText: the side padding (px-4 is 16, px-2.5 is 10), its corner (rounded-md 8, rounded-lg 10, rounded-2xl 18) and whether it has shadow-xs */
  text: { px: number; radius: number; shadow: boolean }
  /** ButtonGroupSeparator: base's `data-horizontal:mx-px data-vertical:my-px` is a margin of 1 along the rule; new-york has none */
  sepMargin: number
}

const newYork: ButtonGroupValues = { text: { px: 16, radius: 8, shadow: true }, sepMargin: 0 }
// nova: .cn-button-group-text bg-muted gap-2 rounded-lg border px-2.5 text-sm font-medium (no shadow); .cn-button-group-separator bg-input
const nova: ButtonGroupValues = { text: { px: 10, radius: 10, shadow: false }, sepMargin: 1 }
// rhea: the same with rounded-2xl (18 px)
const rhea: ButtonGroupValues = { text: { px: 10, radius: 18, shadow: false }, sepMargin: 1 }

export const buttonGroupValues: Record<StyleName, ButtonGroupValues> = { 'new-york': newYork, nova, rhea }
