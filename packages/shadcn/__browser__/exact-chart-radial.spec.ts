import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps), the ring edges anti-aliased, and the card's text on whole pixels.
chartSuite('chart-radial-simple', { pins: { light: { 1280: 367, 834: 367, 390: 277 }, dark: { 1280: 378, 834: 378, 390: 286 } } })
