import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: stacked areas anti-aliased on a stretched shape (chart-stroke-stretch), the top stroke on the plot's edge, which recharts clips and the kit draws whole, the trending icon (chart-icon-caps).
chartSuite('chart-area-stacked-expand', { pins: { light: { 1280: 1289, 834: 1289, 390: 930 }, dark: { 1280: 1315, 834: 1315, 390: 946 } } })
