import type { StyleName } from './index.ts'

// shadcn.spinner: the numbers of each style. new-york is new-york-v4 spinner.tsx at c666d3cf ("size-4 animate-spin", lucide's loader-circle); nova and rhea are bases/base/ui/spinner.tsx, "size-4 animate-spin" again, and no `.cn-spinner` rule in either style.
export type SpinnerValues = {
  /** size-4 */
  size: number
}

export const spinnerValues: Record<StyleName, SpinnerValues> = {
  'new-york': { size: 16 },
  nova: { size: 16 },
  rhea: { size: 16 },
}
