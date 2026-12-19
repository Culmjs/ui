import type { StyleName } from './index.ts'

// shadcn.separator: the numbers of each style. new-york is new-york-v4 separator.tsx at c666d3cf; nova and rhea are bases/base/ui/separator.tsx at the same commit, whose class string names no `cn-*` rule
// ("shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch"), so the style CSS adds nothing and all three are one line, 1 px (h-px, w-px) in the border colour.
export type SeparatorValues = {
  /** h-px and w-px */
  thickness: number
}

export const separatorValues: Record<StyleName, SeparatorValues> = {
  'new-york': { thickness: 1 },
  nova: { thickness: 1 },
  rhea: { thickness: 1 },
}
