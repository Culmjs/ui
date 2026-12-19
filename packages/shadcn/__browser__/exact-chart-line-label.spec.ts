import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the dots as 8 px boxes against recharts' svg circles (about 250 px at 1280 and 390), the trending icon (chart-icon-caps), the stretched curve's edge (chart-stroke-stretch). At 390 the value labels (HTML text on whole pixels: a row off from recharts' fractional one at the phone width, about 700 px of it).
chartSuite('chart-line-label', { pins: { light: { 1280: 359, 834: 359, 390: 521 }, dark: { 1280: 461, 834: 461, 390: 565 } } })
