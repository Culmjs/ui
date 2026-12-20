import { chartSuite } from './exact-chart.ts'

// Pins (round 6): 5% over the measured count. Light 1,776 / 1,714 (1280 / 390), dark 1,802 / 1,716.
// What is left, proved by removing causes one at a time (trial builds, not kept): (1) the letters set by the browser's own widths (system-ui at 11 px measured in the reference page, instead of the Arial table): 1,798, no better, so the table is not the cause; (2) no letters at all: 1,432, so the five words are 344 px and the rest, 1,432, is the edges of the five rings and tracks (hairlines along the arcs, hottest where a sweep ends at the top; radial-simple's five rings are 367). The words' remaining 344 px are letter shapes set one at a time against a svg `textPath` (kerning, subpixel advance, and the reference's `mix-blend-luminosity`).
chartSuite('chart-radial-label', { pins: { light: { 1280: 1865, 834: 1865, 390: 1800 }, dark: { 1280: 1893, 834: 1893, 390: 1802 } } })
