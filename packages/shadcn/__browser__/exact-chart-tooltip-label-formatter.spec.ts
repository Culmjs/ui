import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps) and the bars' edges on a stretched shape (chart-stroke-stretch); the tooltip itself is on the reference's pixel at 1280 and 390 (its place is read at two widths: gap chart-tooltip-position).
chartSuite('chart-tooltip-label-formatter', { pins: { light: { 1280: 44, 834: 44, 390: 31 }, dark: { 1280: 131, 834: 131, 390: 88 } } })
