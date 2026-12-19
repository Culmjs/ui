import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the dots as 8 px boxes against recharts' svg circles (about 250 px at 1280 and 390), the trending icon (chart-icon-caps), the stretched curve's edge (chart-stroke-stretch).
chartSuite('chart-line-default', { pins: { light: { 1280: 173, 834: 173, 390: 63 }, dark: { 1280: 256, 834: 256, 390: 112 } } })
