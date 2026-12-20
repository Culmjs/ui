import { chartSuite } from './exact-chart.ts'

// Pins (round 6): the pixels over the gate's noise floor at each width, per scheme, 5% over the measured count. What they are: the five words along the arcs: recharts lays a svg `textPath` along each bar and the kit places every letter by an Arial width table (the page's font is a few percent off it, so each letter is a pixel or two out; 300 px a word), plus the rings' edges and the trending icon (chart-icon-caps). The reference's labels are `mix-blend-luminosity` white (white on the bars); the kit's are white.
chartSuite('chart-radial-label', { pins: { light: { 1280: 1865, 834: 1865, 390: 1800 }, dark: { 1280: 1893, 834: 1893, 390: 1802 } } })
