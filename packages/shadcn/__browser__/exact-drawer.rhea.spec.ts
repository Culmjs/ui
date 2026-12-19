import { drawerSuite } from './exact-drawer.ts'

// Rhea's drawer against packages/base/gate/reference/shadcn-rhea/drawer-open.html. Rhea's capsules are `rounded-4xl border border-transparent bg-clip-padding`, which core draws (`bgClip: 'padding'`), so the buttons are exact.
// Left over: 12 pixels of the sheet's 24 px corners in the light scheme (at 1280 px only). Pinned at the measured count: a cell fails above pin + 10 (`CULM_PINS=1` prints it).
const PINS: Record<string, { light?: number; dark?: number }> = { sheet: { light: 12 } }
drawerSuite('rhea', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap drawer-corner-aa: the floating sheet\'s rounded corners (24 px, a 1 px border that is the fill in light) differ from shadcn\'s by 3 or more levels in 12 pixels in the light scheme at 1280 px; pinned, not dropped'],
})
