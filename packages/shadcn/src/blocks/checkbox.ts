import type { BlockDef } from '@culmjs/core'
import { checkboxKit } from './tick.ts'

// shadcn.checkbox: shadcn v4 (new-york) checkbox.tsx at c666d3cf (size-4, rounded-[4px], border-input, shadow-xs, primary when checked), drawn from the field's own style; the table is styles/tick.ts.
export { checkboxKit }
export const checkboxBlock: BlockDef = checkboxKit('new-york')
