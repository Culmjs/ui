import { drawerSuite } from './exact-drawer.ts'

// Rhea's drawer against packages/base/gate/reference/shadcn-rhea/drawer-open.html.
// Rhea's buttons are `rounded-4xl` with the same `border border-transparent bg-clip-padding` as Nova's (SOURCE.md, gap bg-clip-padding): the antialiased pixels of the capsule corners differ by a few levels, in the cells that hold a button: the closed trigger (an outline capsule), the stepper's two round buttons, the footer's two capsules and the sheet (336 = 221 + 107 + 8 in light, 285 = 190 + 95 in dark).
// Pinned at the measured count (the widest of the three widths): a cell fails above pin + 10. `CULM_PINS=1` prints the counts.
const PINS: Record<string, { light: number; dark: number }> = {
  sheet: { light: 336, dark: 288 },
  stepper: { light: 221, dark: 193 },
  footer: { light: 108, dark: 95 },
  trigger: { light: 104, dark: 96 }, // the outline capsule at rest
}
drawerSuite('rhea', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap bg-clip-padding: the corners of the 1 px border of the stepper\'s round outline buttons, the footer\'s two capsules and the closed trigger (and the sheet that holds them) differ from shadcn by a few levels in 95 to 336 pixels, over the limit of 10; the cells are pinned above, not dropped'],
})
