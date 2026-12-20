import { chartSuite } from './exact-chart.ts'

// Pins (review pass, 2026-12-20): 5% over the measured count, which fell from 1,151 / 865 to 108 / 70 when the two causes the old comment named were removed (the outline at 0.8 opacity, and the dash that starts one dash off: the path now starts 4 px earlier, the fill alone is at 0.8, the stroke full). What is left: bar corners on a stretched shape (chart-stroke-stretch) and the trending icon (chart-icon-caps).
chartSuite('chart-bar-active', { pins: { light: { 1280: 114, 834: 114, 390: 74 }, dark: { 1280: 100, 834: 100, 390: 76 } } })
