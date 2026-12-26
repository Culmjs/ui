import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the curve and its fill anti-aliased on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps), the axis labels on whole pixels.
chartSuite('chart-line-linear', { pins: { light: { 1280: 287, 834: 287, 390: 145 }, dark: { 1280: 495, 834: 495, 390: 221 } } })
