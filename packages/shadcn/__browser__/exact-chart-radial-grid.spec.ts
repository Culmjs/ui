import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: edge pixels of the 14 spokes and 5 circles of the grid (1 px lines at fractional places, antialiased on the scaled layer) and of the bars, and the trending icon (chart-icon-caps).
chartSuite('chart-radial-grid', { pins: { light: { 1280: 363, 834: 363, 390: 296 }, dark: { 1280: 380, 834: 380, 390: 299 } } })
