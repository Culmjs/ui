import { chartSuite } from './exact-chart.ts'

// Pins (round 3): the pixels over the gate's noise floor that are left at each width, measured per scheme and rounded up 5%. What they are: the trending icon (chart-icon-caps), the ring edges anti-aliased, and the card's text on whole pixels.
chartSuite('chart-pie-donut-text', { pins: { light: { 1280: 219, 834: 219, 390: 183 }, dark: { 1280: 217, 834: 217, 390: 186 } } })
