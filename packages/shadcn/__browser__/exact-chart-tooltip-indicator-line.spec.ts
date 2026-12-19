import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps) and the bars' edges on a stretched shape (chart-stroke-stretch); the tooltip itself is on the reference's pixel at 1280 and 390 (its place is read at two widths: gap chart-tooltip-position).
chartSuite('chart-tooltip-indicator-line', { pins: { light: { 1280: 23, 834: 23, 390: 31 }, dark: { 1280: 110, 834: 110, 390: 88 } } })
