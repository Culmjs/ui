import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are (looked at: the diff at 8x, a few scattered pixels): the trending icon (chart-icon-caps, 12 px), and edge pixels of the faint rings and of the polygon's scaled layer a few levels over the floor.
chartSuite('chart-radar-grid-circle-no-lines', { pins: { light: { 1280: 32, 834: 32, 390: 59 }, dark: { 1280: 86, 834: 86, 390: 151 } } })
