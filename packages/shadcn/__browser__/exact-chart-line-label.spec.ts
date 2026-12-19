import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the round dots (boxes: a class each) against recharts' svg circles, the stretched curve's edge (chart-stroke-stretch), the trending icon (chart-icon-caps), the labels' text on whole pixels.
chartSuite('chart-line-label', { pins: { light: { 1280: 293, 834: 293, 390: 502 }, dark: { 1280: 375, 834: 375, 390: 531 } } })
