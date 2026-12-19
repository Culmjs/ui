import type { BlockDef } from '@culmjs/core'
import { radioGroupKit } from './tick.ts'

// shadcn.radio-group: shadcn v4 (new-york) radio-group.tsx at c666d3cf (grid gap-3, items size-4 rounded-full border-input, a size-2 primary dot when checked), drawn from the field's own style; the table is styles/tick.ts.
// Its choices are not a setting (a text setting cannot carry a list), so the look ships three and the guide sends an agent to props.options.
export { radioGroupKit }
export const radioGroupBlock: BlockDef = radioGroupKit('new-york')
