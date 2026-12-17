import { INVALID, TICK, TIER, tickBlock } from './tick.ts'

// shadcn.checkbox: shadcn v4 (new-york) checkbox.tsx at c666d3cf (size-4, rounded-[4px], border-input, shadow-xs, primary when checked). The control is core's own tick box, so what the browser paints is not shadcn's (SOURCE.md, Gaps: native-appearance).
export const checkboxBlock = tickBlock(
  'shadcn.checkbox',
  'Checkbox',
  `A single tick box, e.g. "I agree": the browser's own box in the primary colour, not shadcn's drawn one. ${TIER} ${TICK} ${INVALID}`,
  { input: 'checkbox', label: 'I agree' },
)
