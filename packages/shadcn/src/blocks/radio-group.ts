import { OPTIONS, TICK, TIER, tickBlock } from './tick.ts'

const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

// shadcn.radio-group: shadcn v4 (new-york) radio-group.tsx at c666d3cf (grid gap-3, items size-4 rounded-full border-input, a size-2 primary dot when checked). The control is core's radio group, a fieldset of native radios, so what the browser paints is not shadcn's, and core fixes the gap between items at 6 px (SOURCE.md, Gaps: native-appearance).
// Its choices are not a setting (a text setting cannot carry a list), so the look ships three and the guide sends an agent to props.options.
export const radioGroupBlock = tickBlock(
  'shadcn.radio-group',
  'Radio group',
  `A group of radio buttons, one choice: the browser's own radios in the primary colour, not shadcn's drawn ones. ${TIER} ${OPTIONS} ${TICK}`,
  { input: 'radio', label: 'Choose one', options },
)
