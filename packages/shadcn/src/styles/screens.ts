import type { StyleName } from './index.ts'

// The screens' own numbers that differ by style. Everything else a screen draws is read from the kits of the parts (card, button, field, field text, field separator).
export type ScreenValues = {
  /** signup-02 in Nova and Rhea draws its inputs `bg-background` (bases/base/blocks/signup-02/components/signup-form.tsx); new-york-v4's does not */
  signup02InputFill: boolean
}

export const screenValues: Record<StyleName, ScreenValues> = {
  'new-york': { signup02InputFill: false },
  nova: { signup02InputFill: true },
  rhea: { signup02InputFill: true },
}
