import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the labels over the bars on whole pixels, the nice domain of data across zero (a fitted rule: signedDomain), the trending icon (chart-icon-caps).
chartSuite('chart-bar-negative', { pins: { light: { 1280: 1306, 834: 1306, 390: 1190 }, dark: { 1280: 1340, 834: 1340, 390: 1238 } } })
