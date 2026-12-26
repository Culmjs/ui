import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps) and the bars' edges on a stretched shape (chart-stroke-stretch); the tooltip itself is on the reference's pixel at 1280 and 390 (its place is read at two widths: gap chart-tooltip-position).
// Round 7 (review I4): a date is the date typed. The demo's rows are typed a day before shadcn's source (2024-07-14 to 2024-07-19: its captures were read in New York, where 2024-07-15 is Sunday evening), so the axis keeps its weekdays; the tooltip's label is the typed date, so the reference page's `2024-07-16` is `2024-07-15`.
chartSuite('chart-tooltip-indicator-line', { pins: { light: { 1280: 23, 834: 23, 390: 31 }, dark: { 1280: 110, 834: 110, 390: 88 } } })
