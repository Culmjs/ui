import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { cartesian, gridCuts, SWAP, WIDE, type Cart, type Margin } from './chart-cartesian.ts'
import { DATA_RULE, LIMITS, parseData, type ChartData, type ChartType } from './chart-data.ts'
import { area, bars, lineDots, niceMax, signedDomain, type Cartesian, type Curve } from './chart-geometry.ts'
import { hbarChart } from './chart-horizontal.ts'
import { centreText, pie, radialChart } from './chart-polar.ts'
import { radarVariant, type RadarOpts } from './chart-radar.ts'
import { RADAR_ROWS } from './chart-radar-rows.ts'
import { RADIAL_ROWS } from './chart-radial-rows.ts'
import { radialVariant, type RadialVariant } from './chart-radial.ts'
import { CHART, body, card, legend, dataNode, dataOf, dataTable, describe, fromRuns, frame, has, named, tableSetting, type CardText } from './chart-parts.ts'
import type { IconName } from './icon-shape.ts'
import { interactiveCard, INTERACTIVE_DATA } from './chart-interactive.ts'
import { chooseOf } from './style.ts'
import { hoverLayer, type Place, type Tip } from './chart-tooltip.ts'

// shadcn's charts, one block per demo with shadcn's name (`shadcn.chart-area-default`), from one table of rows and one `chartBlock(row)` (round 3). A demo is a row, a capture of the live site and a spec line. The `data` setting is a settings function of the same block, so a stacked or horizontal demo is never redrawn as a grouped one.

export type Row = {
  name: string
  type: ChartType
  card: Pick<CardText, 'title' | 'description'> & Partial<Pick<CardText, 'line1' | 'line2'>>
  /** the footer: absent for none; `icon-first` rows are `flex gap-2` (text at the top of the icon), `centre` is a centred `flex-col` footer */
  footer?: 'icon-centre' | 'icon-top' | 'centre'
  headPad?: number
  /** the footer's `pt-4` (radar-legend, radar-icons) */
  footPad?: number
  /** the block's own data (`label,value,...` per line) and the series' names */
  data: string
  names: string[]
  /** the axis label of a row: the first 3 letters (the demos' month formatter), or the weekday of an ISO date as the site's browser showed it */
  tick?: 'slice3' | 'weekday' | 'capital'
  /** the name a screen reader hears */
  aria: string
  opts?: { /** an interactive card (header buttons choose the series) drawing bars or a line */ interactive?: 'bar' | 'line'; /** a demo's own tooltip formatter: values with `kcal`, and under the last row a total */ format?: 'plain' | 'total'; /** a width on the tooltip panel (px) */ tipWidth?: number; /** series a pie draws (pie-stacked: two rings) */ series?: number; /** the sector drawn 10 px out */ activeSector?: number; /** stacked pie: each series a ring [inner, outer] */ rings?: [number, number][]; icons?: IconName[]; dotIcon?: IconName; yAxis?: number; horizontal?: { margin: Margin; axisW: number; vgrid?: boolean; inside?: boolean }; signed?: boolean; pointColours?: boolean; active?: number; dotColours?: boolean; curve?: Curve; stack?: 'stack' | 'expand'; gradient?: boolean; areaOrder?: number[]; areaOpacity?: number[]; tipOrder?: number[]; noAxis?: boolean; colour?: number; labelNames?: boolean; size?: number; pieLabels?: 'line' | 'custom' | 'list'; legend?: boolean; dots?: boolean; stacked?: boolean; radius?: number; inner?: number; grid?: boolean; centreText?: string; margin?: Margin; valueLabels?: boolean; indicator?: 'dot' | 'line' | 'dashed' | 'none'; hideLabel?: boolean; hideIndicator?: boolean; /** the tooltip's label: a fixed text (`labelKey`) or the date as `toLocaleDateString` formats it (`labelFormatter`) */ label?: string | 'date-long'; defaultIndex?: number; /** where the tooltip sits (px from the chart box's top: wide, phone) */ tipTop?: [number, number]; noHover?: boolean; radar?: RadarOpts; radial?: RadialVariant }
}

const MONTHS = 'January,186\nFebruary,305\nMarch,237\nApril,73\nMay,209\nJune,214'
const TWO = 'January,186,80\nFebruary,305,200\nMarch,237,120\nApril,73,190\nMay,209,130\nJune,214,140'
const BROWSERS = 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90'
const TIP = '2024-07-15,450,300\n2024-07-16,380,420\n2024-07-17,520,120\n2024-07-18,140,550\n2024-07-19,600,350\n2024-07-20,480,400'
const FOOT = { line1: 'Trending up by 5.2% this month', line2: 'Showing total visitors for the last 6 months' }

/** The pilots and the demos built so far. */
export const ROWS: Row[] = [
  { name: 'chart-area-default', type: 'area', card: { title: 'Area Chart', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Area chart', opts: { indicator: 'line' } },
  { name: 'chart-bar-multiple', type: 'bar', card: { title: 'Bar Chart - Multiple', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Bar chart', opts: { indicator: 'dashed' } },
  { name: 'chart-line-dots', type: 'line', card: { title: 'Line Chart - Dots', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { dots: true, hideLabel: true } },
  { name: 'chart-pie-donut-text', type: 'pie', card: { title: 'Pie Chart - Donut with Text', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: 'chrome,275\nsafari,200\nfirefox,287\nedge,173\nother,190', names: ['Visitors'], aria: 'Donut chart of visitors by browser', opts: { inner: 60, centreText: 'Visitors' } },
  { name: 'chart-radar-default', type: 'radar', card: { title: 'Radar Chart', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'centre', headPad: 16, data: 'January,186\nFebruary,305\nMarch,237\nApril,273\nMay,209\nJune,214', names: ['Desktop'], aria: 'Radar chart of visitors by month' },
  { name: 'chart-radial-simple', type: 'radial', card: { title: 'Radial Chart', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90', names: ['Visitors'], aria: 'Radial chart of visitors by browser' },
  { name: 'chart-tooltip-default', type: 'bar', card: { title: 'Tooltip - Default', description: 'Default tooltip with ChartTooltipContent.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1 } },
  // the first batch of round 3: the demos that are an option of a pilot (bar-default, line-default, the pies without text), the tooltip variants (one tooltip content each, over the tooltip-default chart) and the two charts with labels over their marks
  { name: 'chart-bar-default', type: 'bar', card: { title: 'Bar Chart', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: 'January,186\nFebruary,305\nMarch,237\nApril,73\nMay,209\nJune,214', names: ['Desktop'], tick: 'slice3', aria: 'Bar chart', opts: { radius: 8, hideLabel: true } },
  { name: 'chart-line-default', type: 'line', card: { title: 'Line Chart', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { hideLabel: true } },
  { name: 'chart-pie-donut', type: 'pie', card: { title: 'Pie Chart - Donut', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Donut chart of visitors by browser', opts: { inner: 60 } },
  { name: 'chart-pie-simple', type: 'pie', card: { title: 'Pie Chart', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0 } },
  { name: 'chart-pie-separator-none', type: 'pie', card: { title: 'Pie Chart - Separator None', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0 } },
  { name: 'chart-bar-label', type: 'bar', card: { title: 'Bar Chart - Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Bar chart', opts: { radius: 8, hideLabel: true, valueLabels: true, margin: { t: 20, r: 0, b: 0, l: 0 } } },
  { name: 'chart-line-label', type: 'line', card: { title: 'Line Chart - Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { dots: true, indicator: 'line', valueLabels: true, margin: { t: 20, r: 12, b: 0, l: 12 } } },
  { name: 'chart-tooltip-indicator-line', type: 'bar', card: { title: 'Tooltip - Line Indicator', description: 'Tooltip with line indicator.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, indicator: 'line' } },
  { name: 'chart-tooltip-indicator-none', type: 'bar', card: { title: 'Tooltip - No Indicator', description: 'Tooltip with no indicator.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideIndicator: true } },
  { name: 'chart-tooltip-label-none', type: 'bar', card: { title: 'Tooltip - No Label', description: 'Tooltip with no label.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideIndicator: true, hideLabel: true, tipTop: [124.5, 30.5] } },
  { name: 'chart-tooltip-label-custom', type: 'bar', card: { title: 'Tooltip - Custom label', description: 'Tooltip with custom label from chartConfig.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, indicator: 'line', label: 'Activities' } },
  { name: 'chart-tooltip-label-formatter', type: 'bar', card: { title: 'Tooltip - Label Formatter', description: 'Tooltip with label formatter.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, label: 'date-long' } },
  // round 4, batch 1: labels and legends
  { name: 'chart-pie-legend', type: 'pie', card: { title: 'Pie Chart - Legend', description: 'January - June 2024' }, data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0, size: 300, legend: true } },
  { name: 'chart-pie-label', type: 'pie', card: { title: 'Pie Chart - Label', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0, pieLabels: 'line' } },
  { name: 'chart-pie-label-custom', type: 'pie', card: { title: 'Pie Chart - Custom Label', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0, pieLabels: 'custom' } },
  { name: 'chart-pie-label-list', type: 'pie', card: { title: 'Pie Chart - Label List', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Pie chart of visitors by browser', opts: { inner: 0, pieLabels: 'list' } },
  { name: 'chart-bar-stacked', type: 'bar', card: { title: 'Bar Chart - Stacked + Legend', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked bar chart of desktop and mobile', opts: { stacked: true, hideLabel: true, legend: true, radius: 4, margin: { t: 5, r: 5, b: 33, l: 5 }, tipTop: [124.5, 30.5] } },
  { name: 'chart-line-label-custom', type: 'line', card: { title: 'Line Chart - Custom Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: BROWSERS, names: ['Visitors'], aria: 'Line chart of visitors by browser', opts: { dots: true, indicator: 'line', hideLabel: true, valueLabels: true, labelNames: true, noAxis: true, colour: 1, pointColours: true, margin: { t: 24, r: 24, b: -30, l: 24 } } },
  // round 4, batch 2: curves, stacks, gradients
  { name: 'chart-area-linear', type: 'area', card: { title: 'Area Chart - Linear', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Area chart', opts: { curve: 'linear', hideLabel: true } },
  { name: 'chart-area-step', type: 'area', card: { title: 'Area Chart - Step', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Area chart', opts: { curve: 'step', hideLabel: true } },
  { name: 'chart-line-linear', type: 'line', card: { title: 'Line Chart - Linear', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { curve: 'linear', hideLabel: true } },
  { name: 'chart-line-step', type: 'line', card: { title: 'Line Chart - Step', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { curve: 'step', hideLabel: true } },
  { name: 'chart-line-multiple', type: 'line', card: { title: 'Line Chart - Multiple', description: 'January - June 2024', line1: FOOT.line1, line2: FOOT.line2 }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Line chart', opts: { curve: 'monotone' } },
  { name: 'chart-area-stacked', type: 'area', card: { title: 'Area Chart - Stacked', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked area chart of desktop and mobile', opts: { stack: 'stack', areaOrder: [1, 0], tipOrder: [1, 0] } },
  { name: 'chart-area-stacked-expand', type: 'area', card: { title: 'Area Chart - Stacked Expanded', description: 'Showing total visitors for the last 6months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: 'January,186,80,45\nFebruary,305,200,100\nMarch,237,120,150\nApril,73,190,50\nMay,209,130,100\nJune,214,140,160', names: ['Desktop', 'Mobile', 'Other'], tick: 'slice3', aria: 'Stacked area chart of desktop, mobile and other, as shares', opts: { stack: 'expand', areaOrder: [2, 1, 0], areaOpacity: [0.4, 0.4, 0.1], tipOrder: [2, 1, 0], indicator: 'line', margin: { t: 12, r: 12, b: 0, l: 12 } } },
  { name: 'chart-area-gradient', type: 'area', card: { title: 'Area Chart - Gradient', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked area chart of desktop and mobile', opts: { stack: 'stack', gradient: true, areaOrder: [1, 0], tipOrder: [1, 0] } },
  { name: 'chart-area-legend', type: 'area', card: { title: 'Area Chart - Legend', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked area chart of desktop and mobile', opts: { stack: 'stack', areaOrder: [1, 0], tipOrder: [1, 0], indicator: 'line', legend: true, margin: { t: 0, r: 12, b: 28, l: 12 } } },

  // round 5, batch (a): bars with a colour a point, negative bars, coloured dots
  { name: 'chart-bar-active', type: 'bar', card: { title: 'Bar Chart - Active', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: 'chrome,187\nsafari,200\nfirefox,275\nedge,173\nother,90', names: ['Visitors'], tick: 'capital', aria: 'Bar chart of visitors by browser', opts: { radius: 8, hideLabel: true, pointColours: true, active: 2 } },
  { name: 'chart-bar-negative', type: 'bar', card: { title: 'Bar Chart - Negative', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: 'January,186\nFebruary,205\nMarch,-207\nApril,173\nMay,-209\nJune,214', names: ['Visitors'], aria: 'Bar chart of visitors by month, some negative', opts: { radius: 0, hideLabel: true, hideIndicator: true, signed: true, noAxis: true, valueLabels: true, labelNames: true, margin: { t: 5, r: 5, b: -25, l: 5 } } },
  { name: 'chart-line-dots-colors', type: 'line', card: { title: 'Line Chart - Dots Colors', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: BROWSERS, names: ['Visitors'], aria: 'Line chart of visitors by browser', opts: { dots: true, indicator: 'line', hideLabel: true, noAxis: true, colour: 1, dotColours: true, margin: { t: 24, r: 24, b: -30, l: 24 } } },
  { name: 'chart-bar-horizontal', type: 'bar', card: { title: 'Bar Chart - Horizontal', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Horizontal bar chart', opts: { radius: 5, noHover: true, hideLabel: true, horizontal: { margin: { t: 0, r: 0, b: 0, l: -20 }, axisW: 60 } } },
  { name: 'chart-bar-mixed', type: 'bar', card: { title: 'Bar Chart - Mixed', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: BROWSERS, names: ['Visitors'], tick: 'capital', aria: 'Horizontal bar chart of visitors by browser', opts: { radius: 5, noHover: true, hideLabel: true, pointColours: true, horizontal: { margin: { t: 0, r: 0, b: 0, l: 0 }, axisW: 60 } } },
  { name: 'chart-bar-label-custom', type: 'bar', card: { title: 'Bar Chart - Custom Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: TWO, names: ['Desktop'], aria: 'Horizontal bar chart of desktop visitors by month', opts: { radius: 4, noHover: true, colour: 1, indicator: 'line', horizontal: { margin: { t: 0, r: 16, b: 0, l: 0 }, axisW: 0, vgrid: true, inside: true } } },
  { name: 'chart-area-icons', type: 'area', card: { title: 'Area Chart - Icons', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked area chart of desktop and mobile', opts: { stack: 'stack', areaOrder: [1, 0], tipOrder: [1, 0], indicator: 'line', legend: true, icons: ['trending-down', 'trending-up'], margin: { t: 0, r: 12, b: 28, l: 12 } } },
  { name: 'chart-line-dots-custom', type: 'line', card: { title: 'Line Chart - Custom Dots', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], tick: 'slice3', aria: 'Line chart', opts: { dots: true, hideLabel: true, dotIcon: 'git-commit-vertical' } },
  { name: 'chart-pie-donut-active', type: 'pie', card: { title: 'Pie Chart - Donut Active', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: BROWSERS, names: ['Visitors'], aria: 'Donut chart of visitors by browser', opts: { inner: 60, activeSector: 0 } },
  { name: 'chart-pie-stacked', type: 'pie', card: { title: 'Pie Chart - Stacked', description: 'January - June 2024', ...FOOT }, footer: 'centre', data: 'january,186,80\nfebruary,305,200\nmarch,237,120\napril,173,190\nmay,209,130', names: ['Desktop', 'Mobile'], aria: 'Stacked pie chart of desktop and mobile visitors by month', opts: { series: 2, rings: [[0, 60], [70, 90]] } },
  { name: 'chart-tooltip-icons', type: 'bar', card: { title: 'Tooltip - Icons', description: 'Tooltip with icons.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideLabel: true, icons: ['footprints', 'waves'], tipTop: [124.5, 30.5] } },
  { name: 'chart-tooltip-formatter', type: 'bar', card: { title: 'Tooltip - Formatter', description: 'Tooltip with custom formatter .' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideLabel: true, format: 'plain', tipTop: [124.5, 22.5] } },
  { name: 'chart-tooltip-advanced', type: 'bar', card: { title: 'Tooltip - Advanced', description: 'Tooltip with custom formatter and total.' }, data: TIP, names: ['Running', 'Swimming'], tick: 'weekday', aria: 'Stacked bar chart of running and swimming', opts: { stacked: true, grid: false, defaultIndex: 1, hideLabel: true, format: 'total', tipWidth: 180, tipTop: [15.5, 5] } },
  { name: 'chart-area-axes', type: 'area', card: { title: 'Area Chart - Axes', description: 'Showing total visitors for the last 6 months', line1: FOOT.line1, line2: 'January - June 2024' }, footer: 'icon-centre', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked area chart of desktop and mobile', opts: { stack: 'stack', areaOrder: [1, 0], tipOrder: [1, 0], yAxis: 3, margin: { t: 0, r: 12, b: 0, l: 40 } } },
  { name: 'chart-bar-interactive', type: 'interactive', card: { title: 'Bar Chart - Interactive', description: 'Showing total visitors for the last 3 months' }, data: INTERACTIVE_DATA, names: ['Desktop', 'Mobile'], aria: 'Bar chart', opts: {} },
  { name: 'chart-line-interactive', type: 'interactive', card: { title: 'Line Chart - Interactive', description: 'Showing total visitors for the last 3 months' }, data: INTERACTIVE_DATA, names: ['Desktop', 'Mobile'], aria: 'Line chart', opts: { interactive: 'line' } },
  ...RADAR_ROWS,
  ...RADIAL_ROWS,
]

const AREA_MARGIN = { t: 0, r: 12, b: 0, l: 12 }
const BAR_MARGIN = { t: 5, r: 5, b: 5, l: 5 }
/** The weekday the site's own browser showed for an ISO date: `new Date("2024-07-15").toLocaleDateString("en-US", { weekday: "short" })` is UTC midnight shown west of UTC, the day before. */
const weekday = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][new Date(t).getUTCDay()] : iso }
const axisLabel = (row: Row, l: string) => (row.tick === 'capital' ? l[0].toUpperCase() + l.slice(1) : row.tick === 'slice3' ? l.slice(0, 3) : row.tick === 'weekday' ? weekday(l) : l)
const fmt = (n: number) => n.toLocaleString('en-US')

/** The date as the site's browser wrote it: a UTC midnight shown west of UTC is the day before (see `weekday`). */
const dateLong = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? new Date(t - 864e5).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : iso }
const tips = (row: Row, d: ChartData): Tip[] =>
  d.labels.map((l, i) => ({
    ...(row.opts?.hideLabel ? {} : { label: row.opts?.label === 'date-long' ? dateLong(l) : row.opts?.label ?? l }),
    indicator: row.opts?.hideIndicator ? 'none' : row.opts?.indicator ?? 'dot',
    ...(row.opts?.format ? { format: { kind: row.opts.format, unit: 'kcal', ...(row.opts.format === 'total' ? { total: fmt(d.values.reduce((a, v) => a + v[i], 0)) } : {}) } } : {}),
    ...(row.opts?.tipWidth ? { width: row.opts.tipWidth } : {}),
    rows: order(row.opts?.tipOrder, d.values.length).map((k) => ({ colour: CHART[(row.opts?.pointColours || row.opts?.dotColours ? i : k + (row.opts?.colour ?? 0)) % CHART.length], name: row.names[k] ?? `Series ${k + 1}`, value: fmt(d.values[k][i]), ...(row.opts?.icons?.[k] ? { icon: row.opts.icons[k] } : {}) })),
  }))

/** The chart node(s) of a row drawn from `d`. */
function chart(row: Row, d: ChartData): Node[] {
  const o = row.opts ?? {}
  const labels = d.labels.map((l) => axisLabel(row, l))
  const name = describe(row.aria, row.names, d)
  const sd = { labels, values: d.values }
  const flat = (draw: (c: Cartesian) => ReturnType<typeof area>) => (w: number, h: number) => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
  const margin = o.margin ?? (row.type === 'bar' ? BAR_MARGIN : AREA_MARGIN)
  const place: Place = { top: o.tipTop ?? [38.5, 8.5], swap: SWAP, wide: WIDE, margin }
  const hover = o.noHover ? { columns: [] as Node[], floating: [] as Node[], state: undefined } : hoverLayer({ id: 'h', n: d.labels.length, mode: row.type === 'bar' ? 'bands' : 'points', tips: tips(row, d), initial: o.defaultIndex, place })
  const max = niceMax(Math.max(...(o.stacked ? d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0)) : d.values.flat())))
  const n = d.labels.length
  const [lo, hi] = o.signed ? signedDomain(Math.min(0, ...d.values.flat()), Math.max(0, ...d.values.flat())) : [0, max]
  const valueLabels = o.valueLabels ? d.values[0].map((v, i) => ({ x: row.type === 'bar' ? (i + 0.5) / n : i / Math.max(1, n - 1), y: 1 - (v - lo) / (hi - lo), ...(v < 0 ? { below: true } : {}), ...(o.signed ? { off: 5 } : {}), ...(o.signed ? { ink: v < 0 ? 1 : 0 } : {}), text: o.labelNames ? d.labels[i][0].toUpperCase() + d.labels[i].slice(1) : String(v) })) : undefined
  const base = { id: 'plot', labels, name, over: hover.columns, floating: hover.floating, ...(hover.state ? { state: hover.state } : {}) } as const
  if (o.horizontal) return [hbarChart({ id: 'plot', name, labels: o.horizontal.inside ? d.labels : labels, values: d.values[0], colours: d.labels.map((_, i) => (o.pointColours ? i : o.colour ?? 0)), radius: o.radius ?? 4, margin: o.horizontal.margin, axisW: o.horizontal.axisW, ...(o.horizontal.vgrid ? { vgrid: true } : {}), ...(o.horizontal.inside ? { inside: true } : {}) })]
  let cart: Cart | undefined
  if (row.type === 'area') {
    const prims = flat((cc) => area(cc, sd, 8, { ...(o.curve ? { curve: o.curve } : {}), ...(o.stack ? { stack: o.stack } : {}), ...(o.gradient ? { gradient: true } : {}), ...(o.areaOrder ? { order: order(o.areaOrder, d.values.length) } : {}), ...(o.areaOpacity ? { opacity: o.areaOpacity } : {}) }))
    cart = { ...base, margin, mode: 'points', tickMargin: 8, how: 'reveal', gridCuts: o.yAxis ? [2000, 2000] : gridCuts(margin), ...(o.yAxis ? { yAxis: { texts: yTexts(o.yAxis, d, !!o.stack), fracs: [], gap: 14 } } : {}), ...(o.legend ? { legend: legend(row.names, CHART, { gap: 16, edge: 0, sides: 12, ...(o.icons ? { icons: o.icons } : {}) }) } : {}), fill: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.fill), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.stroke) }
  } else if (row.type === 'line') {
    let dotN = 0
    const shift = (ps: ReturnType<typeof lineDots>) => (o.colour ? ps.map((p) => ({ ...p, ...('fill' in p && p.fill && typeof p.fill === 'object' ? { fill: { series: p.fill.series + o.colour! } } : {}), ...('stroke' in p && p.stroke && typeof p.stroke === 'object' ? { stroke: { series: p.stroke.series + o.colour! } } : {}) })) as ReturnType<typeof lineDots> : ps)
    // coloured dots: each point its own colour and 5 px (line-dots-colors)
    const recolour = (ps: ReturnType<typeof lineDots>) => (o.dotColours ? shift(ps).map((p) => (p.t === 'circle' ? ({ ...p, r: 5, sw: 1, fill: { series: dotN % 5 }, stroke: { series: dotN++ % 5 } } as typeof p) : p)) : shift(ps))
    const prims = flat((cc) => recolour(lineDots(cc, sd, 8, { ...(o.curve ? { curve: o.curve } : {}), dots: !!o.dots || !!o.valueLabels })))
    cart = { ...base, ...(o.noAxis ? { noLabels: true } : {}), margin, mode: 'points', tickMargin: 8, how: 'reveal', gridCuts: gridCuts(margin), ...(valueLabels ? { valueLabels } : {}), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path'), ...(o.dots ? { dotsOf: (w: number, h: number) => prims(w, h).filter((p) => p.t === 'circle') } : {}), ...(o.dotIcon ? { dotIcon: { name: o.dotIcon, extra: [{ path: 'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z', fill: '#000000' }] } } : {}) }
  } else if (row.type === 'bar') {
    const prims = flat((cc) => bars(cc, sd, { stacked: o.stacked, radius: o.radius, grid: o.grid, ...(o.pointColours ? { pointSeries: d.labels.map((_, i) => i) } : {}), ...(o.active !== undefined ? { active: o.active } : {}), ...(o.signed ? { signed: true } : {}), ...(o.noAxis ? { noAxis: true } : {}) }))
    cart = { ...base, ...(o.noAxis ? { noLabels: true } : {}), margin, mode: 'bands', tickMargin: 10, how: 'rise', ...(o.legend ? { legend: legend(row.names, CHART, { gap: 16 }) } : {}), ...(valueLabels ? { valueLabels } : {}), ...(o.grid === false ? {} : { gridCuts: gridCuts(margin) }), bars: (w, h) => prims(w, h).filter((p) => p.t === 'path') }
  }
  if (cart) {
    return [cartesian(cart)]
  }
  const v = d.values[0]
  if (row.type === 'pie') return [pie(v, d.labels, { ...(o.activeSector !== undefined ? { active: o.activeSector } : {}), ...(o.rings ? { rings: o.rings.map(([inner, outer], k) => ({ values: d.values[k] ?? d.values[0].map(() => 0), inner, outer })) } : {}), inner: o.inner ?? 0, title: row.aria, ...(o.pieLabels ? { labels: o.pieLabels } : {}), ...(o.legend ? { legend: { node: legend(d.labels.map((l) => l[0].toUpperCase() + l.slice(1)), CHART, { basis: 25, lift: 8 }), rows: Math.ceil(d.labels.length / 4) } } : {}), ...(o.centreText ? { text: centreText(fmt(v.reduce((a, b) => a + b, 0)), o.centreText) } : {}) })]
  if (row.type === 'radar') return [radarVariant(d.labels, d.values, { title: row.aria, names: row.names, ...o.radar })]
  if (o.radial) return [radialVariant(d.values, d.labels, row.names, { title: row.aria, ...o.radial })]
  return [radialChart(v, d.labels, { title: row.aria })]
}

/** A row's order of series (the stack's, the tooltip's) for the data a person typed: the row's own where the series exist, then any other, as typed. */
const order = (given: number[] | undefined, n: number): number[] => [...(given ?? []).filter((i) => i < n), ...Array.from({ length: n }, (_, i) => i).filter((i) => !(given ?? []).includes(i))]

/** The numbers of a y axis of `n` ticks (area-axes: 3): 0 to the nice maximum, the largest at the top. */
const yTexts = (n: number, d: ChartData, stacked: boolean): string[] => {
  const top = niceMax(Math.max(...(stacked ? d.labels.map((_, i) => d.values.reduce((a, v) => a + v[i], 0)) : d.values.flat())), n)
  return Array.from({ length: n }, (_, k) => String(Math.round(((n - 1 - k) * top) / (n - 1))))
}

const SERIES = (row: Row) => row.names

function tree(row: Row, d: ChartData, text: string, tableHidden = true, was?: { title: string; description: string; active: number }): Node {
  if (row.type === 'interactive') return interactiveCard({ kind: row.opts?.interactive ?? 'bar', title: was?.title ?? row.card.title, description: was?.description ?? row.card.description, names: row.names, d, text, tableHidden, active: was?.active ?? 0 })
  const f = row.footer
  const t = { ...row.card, ...(f ? { line1: row.card.line1 ?? '', line2: row.card.line2 ?? '' } : {}) }
  return card(f ? (t as CardText) : { title: t.title, description: t.description }, [...chart(row, d), dataNode(text), dataTable(d, SERIES(row), tableHidden)], { centred: f === 'centre', top: f === 'icon-top', ...(row.headPad ? { headPad: row.headPad } : {}), ...(row.footPad ? { footPad: row.footPad } : {}) })
}

/** A node of the card at any depth, by its local id (what a settings function reads of what the person set). */
const deep = (n: Node, id: string): Node | undefined => (has(n, id) ? n : n.children?.map((c) => deep(c, id)).find(Boolean))

/** What the setting rebuilds: every child of the card but its header and footer, from the data that was understood. */
const dataFn = (row: Row, fallback: ChartData): SettingFn => ({
  read: dataOf,
  apply: (root, value) => {
    const { data, text } = parseData(fromRuns(value), row.type, fallback, !!row.opts?.signed, row.opts?.series)
    const was = body(root).find((n) => has(n, 'datatable')) ?? deep(root, 'datatable')
    if (row.type === 'interactive') {
      // the title and description are the person's, the state is the series chosen at first: kept; the totals in the buttons, the drawings and the labels follow the data
      const words = (id: string) => ((deep(root, id)?.props as { runs?: { text?: string }[] } | undefined)?.runs ?? []).map((r) => r.text ?? '').join('')
      const rebuilt = tree(row, data, text, was ? !!was.style?.base?.hidden : true, { title: words('title'), description: words('description'), active: root.state?.[0]?.initial === 't2' ? 1 : 0 })
      root.children = named(root, rebuilt.children!)
      return root
    }
    const rebuilt = tree(row, data, text, was ? !!was.style?.base?.hidden : true)
    const { head, foot } = frame(root)
    root.children = [...head, ...named(root, body(rebuilt)), ...foot]
    return root
  },
})

const interactiveGuide = (row: Row) => `shadcn's ${row.name}: Desktop and Mobile over up to 120 days. The two header buttons are tabs (arrow keys move, the chosen one is announced as selected) and choose which series the ${row.opts?.interactive === 'line' ? 'line' : 'bars'} draw; \`active\` picks the first. One day a line: date, desktop, mobile (2024-04-01 reads Mar 31, as on the site; no thousands separator). No hover tooltip (gap chart-hover-long): every number is in the data table (setting \`table\`).`
const guideOf = (row: Row) => (row.type === 'interactive' ? interactiveGuide(row) : `shadcn's ${row.name}. ${DATA_RULE}${row.opts?.signed ? ' This chart keeps negative values: bars go under the zero line.' : ''}`.slice(0, 500))

export function chartBlock(row: Row): BlockDef {
  const fallback = parseData(row.data, row.type, { labels: ['A', 'B', 'C'], values: [[1, 2, 3]] }, !!row.opts?.signed, row.opts?.series).data
  const id = `shadcn.${row.name}`
  const settings: Setting[] = [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    { key: 'data', label: `Data (${LIMITS[row.type].min}+ rows: label,value per line; 1,200 is two values)`, type: 'textarea', fn: `${id}.data` },
    tableSetting,
    ...(row.type === 'interactive' ? [{ key: 'active', label: 'Series shown first', type: 'select' as const, options: [{ label: row.names[0], value: 'first' }, { label: row.names[1], value: 'second' }], actions: [{ do: 'choose' as const, options: chooseOf({ first: { '$root.state': [{ name: 'tab', values: ['t1', 't2'], initial: 't1' }] }, second: { '$root.state': [{ name: 'tab', values: ['t1', 't2'], initial: 't2' }] } }), default: 'first' }] }] : []),
  ]
  return { id, version: 1, name: row.card.title, category: 'content', guide: guideOf(row), looks: [{ id: 'default', name: 'Default', tree: tree(row, fallback, parseData(row.data, row.type, fallback, !!row.opts?.signed, row.opts?.series).text) }], settings }
}

export const chartBlocks = (): BlockDef[] => ROWS.map(chartBlock)
export const chartSettingFns = (): Record<string, SettingFn> => Object.fromEntries(ROWS.map((r) => [`shadcn.${r.name}.data`, dataFn(r, parseData(r.data, r.type, { labels: ['A', 'B', 'C'], values: [[1, 2, 3]] }, !!r.opts?.signed, r.opts?.series).data)]))
