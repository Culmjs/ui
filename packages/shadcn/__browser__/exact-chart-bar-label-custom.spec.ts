import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. The names and values are now on recharts' pixel (they were 2,316 over, a whole pixel low: the box is placed 0.9 px above the band's centre, see `UP` in chart-horizontal.ts). What stays: the plot's last vertical grid line, which the plot's clip (the bars' rise) cuts to half of its 1 px at the plot's right edge (about 160 to 220 px, a line the full height), and the trending icon's edge (chart-icon-caps, 12 px).
chartSuite('chart-bar-label-custom', { pins: { light: { 1280: 250, 834: 250, 390: 186 }, dark: { 1280: 248, 834: 248, 390: 186 } } })
