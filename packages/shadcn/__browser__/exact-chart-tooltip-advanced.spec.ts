import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the tooltip's mono text on half pixels (the value and its unit are one baseline in recharts' flex, two boxes here), the stacked bars' round corners and the panel's shadow.
chartSuite('chart-tooltip-advanced', { pins: { light: { 1280: 163, 834: 163, 390: 159 }, dark: { 1280: 248, 834: 248, 390: 203 } } })
