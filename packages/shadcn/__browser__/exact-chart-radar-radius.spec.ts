import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the trending icon (chart-icon-caps), edge pixels of the rings and polygons, and the five turned numbers of the radius axis.
chartSuite('chart-radar-radius', { pins: { light: { 1280: 61, 834: 61, 390: 79 }, dark: { 1280: 72, 834: 72, 390: 119 } } })
