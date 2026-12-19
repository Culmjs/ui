import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (lucide's round-capped stroke drawn as a filled outline: gap chart-icon-caps), the axis labels and the card's text on whole pixels, bar edges anti-aliased on a stretched shape (gap chart-stroke-stretch). At 390 the value labels (HTML text on whole pixels: a row off from recharts' fractional one at the phone width, about 700 px of it).
chartSuite('chart-bar-label', { pins: { light: { 1280: 106, 834: 106, 390: 968 }, dark: { 1280: 179, 834: 179, 390: 1006 } } })
