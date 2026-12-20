import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the trending icon (chart-icon-caps), the two legend icons (lucide's round caps drawn as filled outlines of stadiums, 12 px), edge pixels of the rings and polygons.
chartSuite('chart-radar-icons', { pins: { light: { 1280: 101, 834: 101, 390: 116 }, dark: { 1280: 117, 834: 117, 390: 157 } } })
