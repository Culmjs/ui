import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the tooltip's value and unit on half pixels, the stacked bars' round corners and the panel's shadow.
chartSuite('chart-tooltip-formatter', { pins: { light: { 1280: 130, 834: 130, 390: 114 }, dark: { 1280: 165, 834: 165, 390: 170 } } })
