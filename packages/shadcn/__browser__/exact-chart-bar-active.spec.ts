import { chartSuite } from './exact-chart.ts'

// Pins (round 5): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the active bar's dash (recharts offsets it by 4, the kit cannot) and its 0.8 opacity on the stroke, bar corners on a stretched shape (chart-stroke-stretch), the trending icon (chart-icon-caps).
chartSuite('chart-bar-active', { pins: { light: { 1280: 1151, 834: 1151, 390: 865 }, dark: { 1280: 1135, 834: 1135, 390: 865 } } })
