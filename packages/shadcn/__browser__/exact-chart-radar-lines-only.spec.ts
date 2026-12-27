import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the two 2 px strokes: a stroke on a diagonal is anti-aliased on the polygon's scaled (composited) layer a fraction of a pixel off recharts' (looked at: same lines, same width, 8 to 20 levels along the edges), and the trending icon (chart-icon-caps).
chartSuite('chart-radar-lines-only', { pins: { light: { 1280: 480, 834: 480, 390: 440 }, dark: { 1280: 627, 834: 627, 390: 554 } } })
