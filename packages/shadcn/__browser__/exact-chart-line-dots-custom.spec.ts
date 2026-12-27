import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor that are left at each width, measured per scheme (in the blue Look) and rounded up 5%. What they are: the six dots (lucide's git-commit-vertical, 24 px: recharts' svg puts it on a fraction of a pixel, so its lines and ring straddle two pixel columns where the kit's sit on one: 45 to 70 px each), the curve's stroke (chart-stroke-stretch) and the footer's icon (chart-icon-caps).
chartSuite('chart-line-dots-custom', { pins: { light: { 1280: 465, 834: 465, 390: 393 }, dark: { 1280: 538, 834: 538, 390: 435 } } })
