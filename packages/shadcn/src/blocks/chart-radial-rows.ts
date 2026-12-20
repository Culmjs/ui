import type { Row } from './chart-rows.ts'

// The radial demos (new-york-v4/charts/chart-radial-*.tsx), as rows: the angles, radii, corners and middle text are `opts.radial`. Kept apart from chart-rows.ts (round 6).
const BROWSERS = 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90'
const FOOT = { line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' }
const radial = (name: string, title: string, o: Partial<Row>): Row => ({ name: `chart-radial-${name}`, type: 'radial', card: { title, description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Radial chart of visitors by browser', ...o })

export const RADIAL_ROWS: Row[] = [
  radial('grid', 'Radial Chart - Grid', { opts: { radial: { inner: 30, outer: 100, grid: true } } }),
  radial('label', 'Radial Chart - Label', { opts: { radial: { inner: 30, outer: 110, start: -90, end: 380, track: true, arcLabels: true } } }),
  radial('text', 'Radial Chart - Text', { data: 'safari,200', aria: 'Radial chart of Safari visitors', opts: { radial: { inner: 80, outer: 90, start: 0, end: 250, cr: 10, track: true, discs: [90, 80], colours: [1], centre: { caption: 'Visitors', middle: true } } } }),
  radial('shape', 'Radial Chart - Shape', { data: 'safari,1260', aria: 'Radial chart of Safari visitors', opts: { radial: { inner: 65, outer: 95, end: 100, track: true, discs: [86, 74], colours: [1], centre: { caption: 'Visitors', middle: true } } } }),
  radial('stacked', 'Radial Chart - Stacked', { data: 'january,570,1260', names: ['Mobile', 'Desktop'], aria: 'Stacked radial chart of mobile and desktop visitors', opts: { radial: { inner: 80, outer: 110, end: 180, cr: 5, stack: true, colours: [1, 0], centre: { caption: 'Visitors', middle: false } } } }),
]
