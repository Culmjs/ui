import type { BlockDef } from '@culmjs/core'
import { switchKit } from './tick.ts'

// shadcn.switch: shadcn v4 (new-york) switch.tsx at c666d3cf (a 32 x 18.4 px track, bg-input or bg-primary, with a 16 px thumb; size sm 24 x 14), a core switch field drawn from its own style; the table is styles/tick.ts.
export { switchKit }
export const switchBlock: BlockDef = switchKit('new-york')
