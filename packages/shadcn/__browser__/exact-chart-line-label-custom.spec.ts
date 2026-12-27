import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the round dots (boxes) against recharts' svg circles, the stretched curve (chart-stroke-stretch), the trending icon (chart-icon-caps), the labels' text on whole pixels.
chartSuite('chart-line-label-custom', { pins: { light: { 1280: 628, 834: 628, 390: 827 }, dark: { 1280: 628, 834: 628, 390: 823 } } })
