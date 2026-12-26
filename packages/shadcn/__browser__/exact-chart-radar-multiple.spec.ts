import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the trending icon (chart-icon-caps) and edge pixels of the rings and of the scaled polygons.
chartSuite('chart-radar-multiple', { pins: { light: { 1280: 65, 834: 65, 390: 79 }, dark: { 1280: 80, 834: 80, 390: 120 } } })
