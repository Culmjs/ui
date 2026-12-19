import { drawerSuite } from './exact-drawer.ts'

// Rhea's drawer against packages/base/gate/reference/shadcn-rhea/drawer-open.html. Rhea's capsules are `rounded-4xl border border-transparent bg-clip-padding`, which core draws, at rest and at keyboard focus: every button cell is exact.
// Left over: 12 pixels of the sheet in the light scheme at 1280 px: 4 on the plus icon (round caps: `shape-stroke-caps`) and 8 on the edges of the chart's bars; none is at the sheet's corners. Pinned at the measured count: a cell fails above pin + 10.
const PINS: Record<string, { light?: number; dark?: number }> = { sheet: { light: 12 } }
drawerSuite('rhea', {
  gap: (part, cell) => PINS[part]?.[cell.scheme],
  todos: ['gap drawer-chart-aa: the chart\'s 13 bars (one hand-worked path) and the plus icon (`shape-stroke-caps`) rasterise 3 or more levels apart from shadcn\'s in 12 pixels of the sheet in the light scheme at 1280 px; pinned, not dropped'],
})
