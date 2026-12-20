import type { Row } from './chart-rows.ts'

// The radar demos (new-york-v4/charts/chart-radar-*.tsx), as rows: the grid, the dots and the series are `opts.radar`. Kept apart from chart-rows.ts (round 6).
const MONTHS = 'January,186\nFebruary,305\nMarch,237\nApril,273\nMay,209\nJune,214'
const FILLED = 'January,186\nFebruary,285\nMarch,237\nApril,203\nMay,209\nJune,264'
const TEXT = { line1: 'Trending up by 5.2% this month', line2: 'January - June 2024' }
const head = (title: string) => ({ title, description: 'Showing total visitors for the last 6 months', ...TEXT })
const radar = (name: string, title: string, o: Partial<Row>): Row => ({ name: `chart-radar-${name}`, type: 'radar', card: head(title), footer: 'centre', headPad: 16, data: MONTHS, names: ['Desktop'], aria: 'Radar chart of visitors by month', ...o })

export const RADAR_ROWS: Row[] = [
  radar('grid-none', 'Radar Chart - Grid None', { opts: { radar: { grid: 'none', dots: true } } }),
  radar('grid-circle', 'Radar Chart - Grid Circle', { opts: { radar: { grid: 'circle', dots: true } } }),
  radar('grid-circle-fill', 'Radar Chart - Grid Circle Filled', { data: FILLED, opts: { radar: { grid: 'circle', gridFill: true, fillOpacity: 0.5 } } }),
  radar('grid-circle-no-lines', 'Radar Chart - Grid Circle - No lines', { data: 'January,186\nFebruary,305\nMarch,237\nApril,203\nMay,209\nJune,214', opts: { radar: { grid: 'circle', spokes: false, dots: true } } }),
  radar('grid-custom', 'Radar Chart - Grid Custom', { opts: { radar: { spokes: false, radii: [90] } } }),
  radar('grid-fill', 'Radar Chart - Grid Filled', { data: FILLED, opts: { radar: { gridFill: true, fillOpacity: 0.5 } } }),
  radar('dots', 'Radar Chart - Dots', { headPad: 0, opts: { radar: { dots: true } } }),
  radar('lines-only', 'Radar Chart - Lines Only', { data: 'January,186,160\nFebruary,185,170\nMarch,207,180\nApril,173,160\nMay,160,190\nJune,174,204', names: ['Desktop', 'Mobile'], aria: 'Radar chart of visitors by month, desktop and mobile', opts: { radar: { spokes: false, lines: true } } }),
]
