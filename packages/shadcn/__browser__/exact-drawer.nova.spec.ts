import { drawerSuite } from './exact-drawer.ts'

// Nova's drawer against packages/base/gate/reference/shadcn-nova/drawer-open.html. Every button is Nova's `border border-transparent bg-clip-padding`, which core draws (`bgClip: 'padding'`), so the footer and the trigger are exact.
// Left over: the dark scheme's antialiasing at the round stepper buttons' rims (14 pixels) and, with the sheet that holds them, 18. Pinned at the measured count (the widest of the three widths): a cell fails above pin + 10 (`CULM_PINS=1` prints it).
const PINS: Record<string, { light?: number; dark?: number }> = { sheet: { dark: 18 }, stepper: { dark: 14 } }
drawerSuite('nova', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap drawer-button-aa: the 32 px round outline buttons of the stepper differ from shadcn\'s by 3 or more levels in 14 pixels of their rim in the dark scheme (18 with the sheet around them); the light scheme and every other button are exact; pinned, not dropped'],
})
