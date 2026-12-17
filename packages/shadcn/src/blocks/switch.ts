import { INVALID, TICK, TIER, tickBlock } from './tick.ts'

// shadcn.switch: shadcn v4 (new-york) switch.tsx at c666d3cf (a 32 x 18.4 px track, bg-input or bg-primary, with a 16 px thumb; size sm 24 x 14). Core has no switch input and no appearance decl, so this is core's native tick box, in the same type as shadcn.checkbox: it draws as a checkbox, not a track and a thumb (SOURCE.md, Gaps: native-appearance).
export const switchBlock = tickBlock(
  'shadcn.switch',
  'Switch',
  `An on/off setting that posts like a tick box. It draws as the browser's own tick box, not shadcn's track and thumb (core has no switch), and has no sm size. ${TIER} ${TICK} ${INVALID}`,
  { input: 'checkbox', label: 'Airplane mode' },
)
