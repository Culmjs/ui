import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the trending icon (chart-icon-caps), edge pixels of the rings and polygons, and the legend's text on whole pixels.
chartSuite('chart-radar-legend', { pins: { light: { 1280: 62, 834: 62, 390: 77 }, dark: { 1280: 80, 834: 80, 390: 120 } } })
