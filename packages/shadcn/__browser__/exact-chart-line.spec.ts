import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the dots as circles of the stretched drawing (an ellipse a little off a circle away from 398 px), the trending icon (chart-icon-caps), the stretched curve's edge (chart-stroke-stretch).
chartSuite('chart-line-dots', { pins: { light: { 1280: 115, 834: 115, 390: 48 }, dark: { 1280: 195, 834: 195, 390: 83 } } })
