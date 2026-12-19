import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the names and values inside and after the bars on whole pixels (a 1 px lower than recharts' dominant baseline), vertical grid lines (stretched), the trending icon (chart-icon-caps).
chartSuite('chart-bar-label-custom', { pins: { light: { 1280: 2434, 834: 2434, 390: 2348 }, dark: { 1280: 2432, 834: 2432, 390: 2351 } } })
