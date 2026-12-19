import type { ButtonSize } from './button.ts'
import type { StyleName } from './index.ts'

// shadcn.collapsible: the docs demo's trigger is a ghost icon Button with className `size-8` (32 px). new-york's icon size is size-9, so its trigger is the icon-sm size (size-8); nova's and rhea's icon size is size-8 itself, and
// their icon-sm is size-7 (28 px), so they take `icon`. The rest of the demo (the header, the items) is the same classes in every style.
export type CollapsibleValues = {
  trigger: Extract<ButtonSize, 'icon' | 'icon-sm'>
  /** nova's and rhea's ghost button keeps `aria-expanded:bg-muted aria-expanded:text-foreground` while the collapsible is open; new-york's has no such class */
  expandedFill: boolean
}

export const collapsibleValues: Record<StyleName, CollapsibleValues> = {
  'new-york': { trigger: 'icon-sm', expandedFill: false },
  nova: { trigger: 'icon', expandedFill: true },
  rhea: { trigger: 'icon', expandedFill: true },
}
