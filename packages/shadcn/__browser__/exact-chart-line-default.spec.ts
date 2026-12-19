import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the dots as circles of the stretched drawing (an ellipse a little off a circle away from 398 px), the trending icon (chart-icon-caps), the stretched curve's edge (chart-stroke-stretch).
chartSuite('chart-line-default', { pins: { light: { 1280: 136, 834: 136, 390: 63 }, dark: { 1280: 220, 834: 220, 390: 112 } } })
