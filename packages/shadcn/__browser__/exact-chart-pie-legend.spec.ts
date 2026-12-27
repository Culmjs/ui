import { chartSuite } from './exact-chart.ts'

// Pins (round 4): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look: the reference's chart colours) and rounded up 5%. What they are: the pie edges and the legend's text on whole pixels; at 390 the pie is the 300 design scaled to 292 (recharts lays it out again: its rim is 1 px off).
chartSuite('chart-pie-legend', { pins: { light: { 1280: 338, 834: 338, 390: 1729 }, dark: { 1280: 369, 834: 369, 390: 1765 } } })
