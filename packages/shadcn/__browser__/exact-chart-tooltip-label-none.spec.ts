import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps) and the bars' edges on a stretched shape (chart-stroke-stretch); the tooltip itself is on the reference's pixel at 1280 and 390 (its place is read at two widths: gap chart-tooltip-position).
chartSuite('chart-tooltip-label-none', { pins: { light: { 1280: 36, 834: 36, 390: 46 }, dark: { 1280: 96, 834: 96, 390: 106 } } })
