import { drawerSuite } from './exact-drawer.ts'

// Nova's drawer against packages/base/gate/reference/shadcn-nova/drawer-open.html. The buttons are Nova's `border border-transparent bg-clip-padding`, which core draws, at rest and at keyboard focus (0 pixels over).
// Left over, in the dark scheme: 14 pixels in the stepper (each round button has 6 rim pixels, one over the noise floor, and the plus icon's round caps 2) and 18 with the sheet around it. Pinned at the measured count (the widest of the three widths): a cell fails above pin + 10 (`CULM_PINS=1` prints it).
const PINS: Record<string, { light?: number; dark?: number }> = { sheet: { dark: 18 }, stepper: { dark: 14 } }
drawerSuite('nova', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap drawer-chart-aa: the stepper\'s plus icon (a shape: butt caps and miter joins where lucide has round ones, `shape-stroke-caps`) and the round buttons\' rims differ from shadcn\'s by 3 or more levels in 14 pixels in the dark scheme (18 with the sheet); pinned, not dropped'],
})
