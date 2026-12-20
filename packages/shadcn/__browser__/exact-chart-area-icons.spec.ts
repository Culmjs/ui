import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the two natural curves' strokes (chart-stroke-stretch: the edge pixel a few levels off along the whole curve), the two legend icons and the footer's (chart-icon-caps: lucide's round caps are filled outlines, a few pixels at each end).
chartSuite('chart-area-icons', { pins: { light: { 1280: 603, 834: 603, 390: 447 }, dark: { 1280: 633, 834: 633, 390: 462 } } })
