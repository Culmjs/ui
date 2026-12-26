import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: bar ends and the labels' text on whole pixels, the trending icon (chart-icon-caps); at 390 the bars' rounded ends stretched (chart-stroke-stretch).
chartSuite('chart-bar-horizontal', { pins: { light: { 1280: 15, 834: 15, 390: 327 }, dark: { 1280: 20, 834: 20, 390: 354 } } })
