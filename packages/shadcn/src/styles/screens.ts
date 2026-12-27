import type { StyleName } from './index.ts'

// The screens' own numbers that differ by style. Everything else a screen draws is read from the kits of the parts (card, button, field, field text, field separator).
export type ScreenValues = {
  /**
   * signup-02's four inputs are `className="bg-background"` in bases/base/blocks/signup-02 (Nova and Rhea); new-york-v4's have none.
   * In Rhea the input is `border-transparent bg-input/50`, so the class passed in leaves nothing to see: shadcn's own fields are invisible, in light and dark. The owner chose visible ones (2026-12-27), so Rhea is `false`
   * and draws its own input, as on the other screens (README, Notes; SOURCE.md, Gaps); `true` puts shadcn's look back.
   */
  signup02InputFill: boolean
}

export const screenValues: Record<StyleName, ScreenValues> = {
  'new-york': { signup02InputFill: false },
  nova: { signup02InputFill: true },
  rhea: { signup02InputFill: false },
}
