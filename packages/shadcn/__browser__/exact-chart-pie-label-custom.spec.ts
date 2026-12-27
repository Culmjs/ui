import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the trending icon (chart-icon-caps), the ring edges anti-aliased, the labels' text on whole pixels.
chartSuite('chart-pie-label-custom', { pins: { light: { 1280: 166, 834: 166, 390: 197 }, dark: { 1280: 158, 834: 158, 390: 187 } } })
