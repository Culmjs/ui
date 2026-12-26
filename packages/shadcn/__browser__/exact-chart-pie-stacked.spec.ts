import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the arcs of the two rings anti-aliased (chart-ring-edges) and the footer's icon (chart-icon-caps).
chartSuite('chart-pie-stacked', { pins: { light: { 1280: 322, 834: 322, 390: 266 }, dark: { 1280: 328, 834: 328, 390: 269 } } })
