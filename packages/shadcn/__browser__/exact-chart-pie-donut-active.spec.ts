import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the ring's arcs anti-aliased (chart-ring-edges: a path of arcs is not painted as recharts' Sector) and the footer's icon (chart-icon-caps).
chartSuite('chart-pie-donut-active', { pins: { light: { 1280: 213, 834: 213, 390: 213 }, dark: { 1280: 222, 834: 222, 390: 223 } } })
