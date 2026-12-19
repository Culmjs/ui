import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the round dots (boxes: a class each) against recharts' svg circles, the stretched curve's edge (chart-stroke-stretch), the trending icon (chart-icon-caps), the labels' text on whole pixels.
chartSuite('chart-line-label-custom', { pins: { light: { 1280: 628, 834: 628, 390: 1259 }, dark: { 1280: 628, 834: 628, 390: 1253 } } })
