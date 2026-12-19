import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the dots as circles of the stretched drawing (an ellipse a little off a circle away from 398 px), the trending icon (chart-icon-caps), the stretched curve's edge (chart-stroke-stretch). At 390 the value labels (HTML text on whole pixels: a row off from recharts' fractional one at the phone width, about 700 px of it).
chartSuite('chart-line-label', { pins: { light: { 1280: 135, 834: 135, 390: 331 }, dark: { 1280: 218, 834: 218, 390: 364 } } })
