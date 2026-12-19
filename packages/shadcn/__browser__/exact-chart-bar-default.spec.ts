import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (lucide's round-capped stroke drawn as a filled outline: gap chart-icon-caps), the axis labels and the card's text on whole pixels, bar edges anti-aliased on a stretched shape (gap chart-stroke-stretch).
chartSuite('chart-bar-default', { pins: { light: { 1280: 74, 834: 74, 390: 79 }, dark: { 1280: 141, 834: 141, 390: 147 } } })
