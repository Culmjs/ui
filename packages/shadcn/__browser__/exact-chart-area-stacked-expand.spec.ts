import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: stacked areas: each fill and stroke anti-aliased on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps); in the expanded one also the top stroke on the plot's edge, which recharts clips and the kit draws whole.
chartSuite('chart-area-stacked-expand', { pins: { light: { 1280: 1289, 834: 1289, 390: 1205 }, dark: { 1280: 1315, 834: 1315, 390: 1222 } } })
