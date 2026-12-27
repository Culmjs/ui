import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the curve and its fill anti-aliased on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps), the axis labels on whole pixels.
chartSuite('chart-area-linear', { pins: { light: { 1280: 15, 834: 15, 390: 15 }, dark: { 1280: 47, 834: 47, 390: 18 } } })
