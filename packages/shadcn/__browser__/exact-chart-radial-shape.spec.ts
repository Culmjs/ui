import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the middle text, the arc edges and the trending icon (chart-icon-caps).
chartSuite('chart-radial-shape', { pins: { light: { 1280: 42, 834: 42, 390: 27 }, dark: { 1280: 45, 834: 45, 390: 30 } } })
