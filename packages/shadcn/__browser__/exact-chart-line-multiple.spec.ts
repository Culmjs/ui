import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the curve and its fill anti-aliased on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps), the axis labels on whole pixels.
chartSuite('chart-line-multiple', { pins: { light: { 1280: 327, 834: 327, 390: 157 }, dark: { 1280: 416, 834: 416, 390: 190 } } })
