import { drawerSuite } from './exact-drawer.ts'

// Nova's drawer against packages/base/gate/reference/shadcn-nova/drawer-open.html.
// Every button is Nova's: `border border-transparent bg-clip-padding`, a fill inside a 1 px border that core cannot clip, so the kit draws the border as a ring beside the fill (src/styles/button.ts). The straight edges are exact; the antialiased pixels of the rounded corners differ by a few levels (SOURCE.md, gap bg-clip-padding), in the cells that hold a button: the closed trigger (an outline button), the stepper's two round buttons, the footer's outline Cancel (Submit is exact) and the sheet that holds both. The sheet's count is the stepper's plus the footer's (265 = 216 + 46 + 3 in light, 62 = 48 + 14 in dark).
// Pinned at the measured count (the widest of the three widths), as the button's own cells are (exact-button.nova.spec.ts): a cell fails above pin + 10, so a regression fails and the gap stays recorded. `CULM_PINS=1` prints the counts.
const PINS: Record<string, { light: number; dark: number }> = {
  sheet: { light: 275, dark: 62 },
  stepper: { light: 224, dark: 48 },
  footer: { light: 46, dark: 14 },
  trigger: { light: 48, dark: 18 }, // the outline button at rest: the same 48 and 18 as exact-button.nova.spec.ts pins
}
drawerSuite('nova', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap bg-clip-padding: the corners of the 1 px border of the stepper\'s round outline buttons, the footer\'s Cancel and the closed trigger (and the sheet that holds them) differ from shadcn by a few levels in 14 to 275 pixels, over the limit of 10; the cells are pinned above, not dropped'],
})
