import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the rounded ends of the bar and track (the corner arcs, antialiased at 3 to 20 levels), the middle text on whole pixels, and the trending icon (chart-icon-caps).
chartSuite('chart-radial-text', { pins: { light: { 1280: 160, 834: 160, 390: 192 }, dark: { 1280: 165, 834: 165, 390: 196 } } })
