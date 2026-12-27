import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the tooltip's names and values on half pixels, the stacked bars' round corners, the panel's shadow and the two icons at 10 px (footprints and waves are stroked with butt caps: a fifth of a pixel at the ends).
chartSuite('chart-tooltip-icons', { pins: { light: { 1280: 53, 834: 53, 390: 70 }, dark: { 1280: 114, 834: 114, 390: 128 } } })
