import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the rounded ends of the two bars, and the trending icon (chart-icon-caps).
chartSuite('chart-radial-stacked', { pins: { light: { 1280: 26, 834: 26, 390: 83 }, dark: { 1280: 34, 834: 34, 390: 84 } } })
