import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the y axis's numbers and the area strokes anti-aliased on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps).
chartSuite('chart-area-axes', { pins: { light: { 1280: 1686, 834: 1686, 390: 926 }, dark: { 1280: 1699, 834: 1699, 390: 916 } } })
