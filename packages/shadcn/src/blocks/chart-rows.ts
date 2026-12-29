import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { cartesian, gridCuts, SWAP, WIDE, type Cart, type Margin } from './chart-cartesian.ts'
import { DATA_RULE, LIMITS, joinNames, readData, serialise, splitNames, type Bounds, type ChartData, type ChartType } from './chart-data.ts'
import { fitReport } from './chart-fit.ts'
import { area, axisNumbers, bars, lineDots, signedDomain, topOf, type Cartesian, type Curve } from './chart-geometry.ts'
import { hbarChart } from './chart-horizontal.ts'
import { centreText, pie, radialChart } from './chart-polar.ts'
import { radarVariant, type RadarOpts } from './chart-radar.ts'
import { RADAR_ROWS } from './chart-radar-rows.ts'
import { RADIAL_ROWS } from './chart-radial-rows.ts'
import { radialVariant, type RadialVariant } from './chart-radial.ts'
import { CHART, body, card, footNode, footOf, legend, dataNode, dataOf, dataTable, namesNode, namesOf, type NameState, describe, fromRuns, frame, has, isSrOnly, named, tableSetting, type CardText } from './chart-parts.ts'
import type { IconName } from './icon-shape.ts'
import { interactiveCard, years, INTERACTIVE_DATA } from './chart-interactive.ts'
import { areaInteractiveCard, RANGES } from './chart-area-interactive.ts'
import { MONTHS as PIE_MONTHS, pieInteractiveCard } from './chart-pie-interactive.ts'
import { chooseOf } from './style.ts'
import { c } from '../palette.ts'
import { tooltipsTree } from './chart-page.ts'
import { hoverLayer, type Place, type Tip } from './chart-tooltip.ts'
const pct = (n: number) => ({ n: +n.toFixed(3), unit: '%' as const })
const px = (n: number) => ({ n, unit: 'px' as const })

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
  tick?: 'slice3' | 'weekday' | 'capital' | 'first3'
  /** the name a screen reader hears */
  aria: string
  opts?: { /** recharts' cursor: a muted band behind the hovered column (the demo's tooltip has no `cursor={false}`) */ cursor?: boolean; /** an interactive card (header buttons choose the series, a Select the days) drawing bars, a line or areas */ interactive?: 'bar' | 'line' | 'area'; /** a demo's own tooltip formatter: values with `kcal`, and under the last row a total */ format?: 'plain' | 'total'; /** the unit after each value and the name of the total's row (settings `unit`, `total`) */ unit?: string; totalLabel?: string; /** a width on the tooltip panel (px) */ tipWidth?: number; /** series a pie draws (pie-stacked: two rings) */ series?: number; /** the sector drawn 10 px out */ activeSector?: number; /** stacked pie: each series a ring [inner, outer] */ rings?: [number, number][]; icons?: IconName[]; dotIcon?: IconName; yAxis?: number; horizontal?: { margin: Margin; axisW: number; vgrid?: boolean; inside?: boolean }; signed?: boolean; pointColours?: boolean; active?: number; dotColours?: boolean; curve?: Curve; stack?: 'stack' | 'expand'; gradient?: boolean; areaOrder?: number[]; areaOpacity?: number[]; tipOrder?: number[]; noAxis?: boolean; colour?: number; labelNames?: boolean; size?: number; pieLabels?: 'line' | 'custom' | 'list'; legend?: boolean; dots?: boolean; stacked?: boolean; radius?: number; inner?: number; grid?: boolean; centreText?: string; margin?: Margin; valueLabels?: boolean; indicator?: 'dot' | 'line' | 'dashed' | 'none'; hideLabel?: boolean; hideIndicator?: boolean; /** the tooltip's label: a fixed text (`labelKey`) or the date as `toLocaleDateString` formats it (`labelFormatter`) */ label?: string | 'date-long'; defaultIndex?: number; /** where the tooltip sits (px from the chart box's top: wide, phone) */ tipTop?: [number, number]; noHover?: boolean; radar?: RadarOpts; radial?: RadialVariant; /** a chart of the `chart` component page (PAGE_ROWS): no card around it; this is its look */ bare?: string; /** literal colours for the series (the page's examples write hex) */ hex?: string[]; /** for a right-to-left page (recharts' `reversed`): the bars are boxes, so they, the labels and the hover columns all follow the page's direction */ rtl?: boolean }
}

const MONTHS = 'January,186\nFebruary,305\nMarch,237\nApril,73\nMay,209\nJune,214'
const TWO = 'January,186,80\nFebruary,305,200\nMarch,237,120\nApril,73,190\nMay,209,130\nJune,214,140'
const BROWSERS = 'chrome,275\nsafari,200\nfirefox,187\nedge,173\nother,90'
const TIP = '2024-07-14,450,300\n2024-07-15,380,420\n2024-07-16,520,120\n2024-07-17,140,550\n2024-07-18,600,350\n2024-07-19,480,400'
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
  { name: 'chart-bar-stacked', type: 'bar', card: { title: 'Bar Chart - Stacked + Legend', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Stacked bar chart of desktop and mobile', opts: { stacked: true, cursor: true, hideLabel: true, legend: true, radius: 4, margin: { t: 5, r: 5, b: 33, l: 5 }, tipTop: [124.5, 30.5] } },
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
  { name: 'chart-bar-label-custom', type: 'bar', card: { title: 'Bar Chart - Custom Label', description: 'January - June 2024', ...FOOT }, footer: 'icon-top', data: MONTHS, names: ['Desktop'], aria: 'Horizontal bar chart of desktop visitors by month', opts: { radius: 4, noHover: true, colour: 1, indicator: 'line', horizontal: { margin: { t: 0, r: 16, b: 0, l: 0 }, axisW: 0, vgrid: true, inside: true } } },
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
  { name: 'chart-area-interactive', type: 'interactive', card: { title: 'Area Chart - Interactive', description: 'Showing total visitors for the last 3 months' }, data: INTERACTIVE_DATA, names: ['Desktop', 'Mobile'], aria: 'Area chart', opts: { interactive: 'area' } },
  { name: 'chart-pie-interactive', type: 'interactivepie', card: { title: 'Pie Chart - Interactive', description: 'January - June 2024' }, data: PIE_MONTHS, names: ['Visitors'], aria: 'Donut chart of visitors by month', opts: {} },
  ...RADAR_ROWS,
  ...RADIAL_ROWS,
]

const AREA_MARGIN = { t: 0, r: 12, b: 0, l: 12 }
const BAR_MARGIN = { t: 5, r: 5, b: 5, l: 5 }
/** The weekday of an ISO date as typed (the demos' rows are typed a day before shadcn's source, whose captures were read in New York: see `dayLabel`). */
const weekday = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(t).getUTCDay()] : iso }
const MONTH_NAME = /^(january|february|march|april|may|june|july|august|september|october|november|december)$/i
const ISO = /^\d{4}-\d{2}-\d{2}$/
/** An ISO date as typed, short: `Jul 15`. */
const dayShort = (iso: string, year = false) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }) : iso }
/** What the axis says of a row's label: the demos' formatter (`value.slice(0, 3)` of a month, the weekday of a date, a capital), and only where it still tells the row: a label that is not a month is written whole (never "Wee" for "Week 12"), a date is `Jul 15`. */
const axisLabel = (row: Row, l: string, year = false) => (row.tick === 'first3' ? l.slice(0, 3) : row.tick === 'capital' ? l[0].toUpperCase() + l.slice(1) : row.tick === 'weekday' && ISO.test(l) ? weekday(l) : ISO.test(l) ? dayShort(l, year) : row.tick === 'slice3' && MONTH_NAME.test(l) ? l.slice(0, 3) : l)
/** A number as a tooltip says it: under 1 it keeps its digits (0.0004 is not "0"). */
const fmt = (n: number) => n.toLocaleString('en-US', Math.abs(n) < 1 ? { maximumFractionDigits: 8 } : {})

/** The date as typed, in long form. */
const dateLong = (iso: string) => { const t = Date.parse(`${iso}T00:00:00Z`); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : iso }
const tips = (row: Row, d: ChartData): Tip[] =>
  d.labels.map((l, i) => ({
    ...(row.opts?.hideLabel ? {} : { label: row.opts?.label === 'date-long' ? dateLong(l) : row.opts?.label ?? l }),
    indicator: row.opts?.hideIndicator ? 'none' : row.opts?.indicator ?? 'dot',
    ...(row.opts?.format ? { format: { kind: row.opts.format, unit: row.opts.unit ?? 'kcal', ...(row.opts.totalLabel ? { totalLabel: row.opts.totalLabel } : {}), ...(row.opts.format === 'total' ? { total: fmt(d.values.reduce((a, v) => a + v[i], 0)) } : {}) } } : {}),
    ...(row.opts?.tipWidth ? { width: row.opts.tipWidth } : {}),
    rows: order(row.opts?.tipOrder, d.values.length).map((k) => ({ colour: CHART[(row.opts?.pointColours || row.opts?.dotColours ? i : k + (row.opts?.colour ?? 0)) % CHART.length], name: row.names[k] ?? `Series ${k + 1}`, value: fmt(d.values[k][i]), ...(row.opts?.icons?.[k] ? { icon: row.opts.icons[k] } : {}) })),
  }))

/** The chart node(s) of a row drawn from `d`. */
function chart(row: Row, d: ChartData): Node[] {
  const o = row.opts ?? {}
  const labels = d.labels.map((l) => axisLabel(row, l, years(d.labels)))
  const name = describe(row.aria, row.names, d)
  const sd = { labels, values: d.values }
  const flat = (draw: (c: Cartesian) => ReturnType<typeof area>) => (w: number, h: number) => draw({ w, h: h + 30, margin: { t: 0, r: 0, b: 0, l: 0 } })
  const margin = o.margin ?? (row.type === 'bar' ? BAR_MARGIN : AREA_MARGIN)
  const place: Place = { top: o.tipTop ?? [38.5, 8.5], swap: SWAP, wide: WIDE, margin }
  const hover = o.noHover ? { columns: [] as Node[], floating: [] as Node[], state: undefined } : hoverLayer({ id: 'h', n: d.labels.length, mode: row.type === 'bar' ? 'bands' : 'points', tips: tips(row, d), initial: o.defaultIndex, place, cursor: o.cursor, logical: o.rtl })
  const max = topOf(d, !!o.stacked)
  const n = d.labels.length
  const [lo, hi] = o.signed ? signedDomain(Math.min(0, ...d.values.flat()), Math.max(0, ...d.values.flat())) : [0, max]
  const valueLabels = o.valueLabels ? d.values[0].map((v, i) => ({ x: row.type === 'bar' ? (i + 0.5) / n : i / Math.max(1, n - 1), y: 1 - (v - lo) / (hi - lo), ...(v < 0 ? { below: true } : {}), ...(o.signed ? { off: 5 } : {}), ...(o.signed ? { ink: v < 0 ? 1 : 0 } : {}), text: o.labelNames ? d.labels[i][0].toUpperCase() + d.labels[i].slice(1) : String(v) })) : undefined
  const base = { id: 'plot', ...(o.bare ? { bare: true } : {}), labels, name, ...(o.cursor ? { cursor: true } : {}), over: hover.columns, floating: hover.floating, ...(hover.state ? { state: hover.state } : {}) } as const
  if (o.horizontal) return [hbarChart({ id: 'plot', name, labels: o.horizontal.inside ? d.labels : labels, values: d.values[0], colours: d.labels.map((_, i) => (o.pointColours ? i : o.colour ?? 0)), radius: o.radius ?? 4, margin: o.horizontal.margin, axisW: o.horizontal.axisW, ...(o.horizontal.vgrid ? { vgrid: true } : {}), ...(o.horizontal.inside ? { inside: true } : {}) })]
  let cart: Cart | undefined
  if (row.type === 'area') {
    const prims = flat((cc) => area(cc, sd, 8, { ...(o.yAxis ? { ticks: o.yAxis } : {}), ...(o.curve ? { curve: o.curve } : {}), ...(o.stack ? { stack: o.stack } : {}), ...(o.gradient ? { gradient: true } : {}), ...(o.areaOrder ? { order: order(o.areaOrder, d.values.length) } : {}), ...(o.areaOpacity ? { opacity: o.areaOpacity } : {}) }))
    cart = { ...base, margin, mode: 'points', tickMargin: 8, how: 'reveal', ...(d.values.length > 1 ? { interleave: true } : {}), gridCuts: o.yAxis ? [2000, 2000] : gridCuts(margin), ...(o.yAxis ? { yAxis: { texts: yTexts(o.yAxis, d, !!o.stack, o.stack === 'expand'), gap: 14 } } : {}), ...(o.legend ? { legend: legend(row.names, CHART, { gap: 16, edge: 0, sides: 12, ...(o.icons ? { icons: o.icons } : {}) }) } : {}), fill: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.fill), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path' && p.stroke) }
  } else if (row.type === 'line') {
    let dotN = 0
    const shift = (ps: ReturnType<typeof lineDots>) => (o.colour ? ps.map((p) => ({ ...p, ...('fill' in p && p.fill && typeof p.fill === 'object' ? { fill: { series: p.fill.series + o.colour! } } : {}), ...('stroke' in p && p.stroke && typeof p.stroke === 'object' ? { stroke: { series: p.stroke.series + o.colour! } } : {}) })) as ReturnType<typeof lineDots> : ps)
    // coloured dots: each point its own colour and 5 px (line-dots-colors)
    const recolour = (ps: ReturnType<typeof lineDots>) => (o.dotColours ? shift(ps).map((p) => (p.t === 'circle' ? ({ ...p, r: 5, sw: 1, fill: { series: dotN % 5 }, stroke: { series: dotN++ % 5 } } as typeof p) : p)) : shift(ps))
    const prims = flat((cc) => recolour(lineDots(cc, sd, 8, { ...(o.curve ? { curve: o.curve } : {}), dots: !!o.dots || !!o.valueLabels })))
    cart = { ...base, ...(o.noAxis ? { noLabels: true } : {}), margin, mode: 'points', tickMargin: 8, how: 'reveal', gridCuts: gridCuts(margin), ...(valueLabels ? { valueLabels } : {}), strokes: (w, h) => prims(w, h).filter((p) => p.t === 'path'), ...(o.dots ? { dotsOf: (w: number, h: number) => prims(w, h).filter((p) => p.t === 'circle') } : {}), ...(o.dotIcon ? { dotIcon: { name: o.dotIcon, extra: [{ path: 'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z', fill: '#000000' }] } } : {}) }
  } else if (row.type === 'bar') {
    const prims = flat((cc) => bars(cc, sd, { stacked: o.stacked, radius: o.radius, grid: o.grid, ...(o.pointColours ? { pointSeries: d.labels.map((_, i) => i) } : {}), ...(o.active !== undefined ? { active: o.active } : {}), ...(o.signed ? { signed: true } : {}), ...(o.noAxis ? { noAxis: true } : {}) }))
    cart = { ...base, ...(o.noAxis ? { noLabels: true } : {}), margin, mode: 'bands', tickMargin: 10, how: 'rise', ...(o.legend ? { legend: legend(row.names, CHART, { gap: 16 }) } : {}), ...(valueLabels ? { valueLabels } : {}), ...(o.grid === false ? {} : { gridCuts: gridCuts(margin) }), ...(o.rtl ? { boxBars: boxBars(sd, o.radius ?? 4) } : { bars: (w: number, h: number) => prims(w, h).filter((p) => p.t === 'path') }) }
  }
  if (cart) {
    return [cartesian(cart)]
  }
  const v = d.values[0]
  if (row.type === 'pie') return [pie(v, d.labels, { ...(o.activeSector !== undefined ? { active: o.activeSector } : {}), ...(o.rings ? { rings: o.rings.map(([inner, outer], k) => ({ values: d.values[k] ?? d.values[0].map(() => 0), inner, outer })) } : {}), inner: o.inner ?? 0, title: row.aria, ...(o.pieLabels ? { labels: o.pieLabels } : {}), ...(o.legend ? { legend: { node: legend(d.labels.map((l) => l[0].toUpperCase() + l.slice(1)), CHART, { basis: 25, lift: 8 }), rows: Math.ceil(d.labels.length / 4) } } : {}), ...(o.centreText ? { text: centreText(fmt(v.reduce((a, b) => a + b, 0)), row.names[0]) } : {}) })]
  if (row.type === 'radar') return [radarVariant(d.labels, d.values, { title: row.aria, names: row.names, ...o.radar })]
  // the caption under a total is what the total counts: the demo's word while the series are the demo's, the author's names after
  const caption = (was: string) => (row.names.join() === ROWS.find((r) => r.name === row.name)?.names.join() ? was : row.names.join(' + ').length > 14 ? 'Total' : row.names.join(' + '))
  if (o.radial) return [radialVariant(d.values, d.labels, row.names, { title: row.aria, ...o.radial, ...(o.radial.centre ? { centre: { ...o.radial.centre, caption: caption(o.radial.centre.caption) } } : {}) })]
  return [radialChart(v, d.labels, { title: row.aria })]
}

/** The bars as boxes: a column per category holding a bar per series, 80% of the column and 4 px apart as recharts draws them, each as tall as its share of the axis. A row follows the page's direction, so a right-to-left page draws the categories from the right and a left-to-right page from the left, the labels and tooltips with them either way (a drawing does not mirror). Inside a pair recharts keeps the first series on the left on a right-to-left page too, so the pair is written last series first. */
function boxBars(d: ChartData, radius: number): Node {
  const top = topOf(d, false)
  const bar = (i: number, s: number): Node => ({ id: `rb${i}s${s}`, kind: 'box', name: 'Bar', slot: {}, style: { base: { width: 'fill', height: pct((100 * d.values[s][i]) / top), bg: CHART[s], radius } } })
  const group = (i: number): Node => ({ id: `rb${i}`, kind: 'column', name: 'Bar group', slot: {}, style: { base: { width: 'fill', height: 'fill', align: 'center' } }, children: [{ id: `rbr${i}`, kind: 'row', name: 'Bar pair', slot: {}, style: { base: { width: pct(80), height: 'fill', align: 'end', gap: 4 }, phone: { direction: 'row' } }, children: d.values.map((_, s) => bar(i, s)).reverse() }] })
  return { id: 'rbars', kind: 'row', name: 'Bar groups', slot: {}, style: { base: { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) } }, phone: { direction: 'row' } }, children: d.labels.map((_, i) => group(i)) }
}

/** A row's order of series (the stack's, the tooltip's) for the data a person typed: the row's own where the series exist, then any other, as typed. */
const order = (given: number[] | undefined, n: number): number[] => [...(given ?? []).filter((i) => i < n), ...Array.from({ length: n }, (_, i) => i).filter((i) => !(given ?? []).includes(i))]

/** The numbers of a y axis of `n` ticks (area-axes: 3): 0 to the nice top the drawing uses (`topOf`, the same call), the largest at the top, written as they are. */
const yTexts = (n: number, d: ChartData, stacked: boolean, expand: boolean): string[] => (expand ? axisNumbers(1, n) : axisNumbers(topOf(d, stacked, n), n))

const SERIES = (row: Row) => row.names

/** What a row's chart draws: rows and series, whether it goes under 0 (`signed`), whether its values need a sum (a pie). The shapes of the demos that draw one series or a fixed number say so here, so that a chart never draws half of what it was given. */
export const boundsOf = (row: Row): Bounds => {
  const l = LIMITS[row.type]
  const o = row.opts ?? {}
  let rows: [number, number] = [l.min, l.max]
  let series: [number, number] = [1, l.series]
  if (o.horizontal || o.pointColours || o.signed) series = [1, 1]
  if (o.series) series = [o.series, o.series]
  if (row.type === 'radial') { series = o.radial?.stack ? [2, 2] : [1, 1]; if (o.radial?.stack || o.radial?.discs) rows = [1, 1] }
  if (row.type === 'radar' && (o.radar?.customLabels || o.radar?.legend?.icons)) series = [2, 2]
  if (row.type === 'interactive') series = [2, 2]
  return { rows, series, signed: !!o.signed, positive: row.type === 'pie' || row.type === 'interactivepie' }
}

/** The series' names a chart shows: the data's (the header row's), the row's own for any the data does not name, `Series 3` after those. */
const seriesNames = (row: Row, d: ChartData): string[] => d.values.map((_, k) => d.names?.[k] || row.names[k] || `Series ${k + 1}`)
/** The names a chart shows: what `names` set, else the data's first line, else the chart's own, else `Series 3`. */
const withNames = (row: Row, d: ChartData, st: NameState): ChartData => ({ ...d, set: st.set, head: st.head, names: d.values.map((_, k) => (st.set[k] || st.head[k] || row.names[k] || `Series ${k + 1}`).slice(0, 40)) })
/** The names node goes next to the data node, in whatever card it is. */
const addNames = (n: Node, d: ChartData): Node => { const meta = namesNode({ set: d.set ?? [], head: d.head ?? [] }); const i = n.children!.findIndex((c) => c.id === 'data'); return meta.length && i >= 0 ? { ...n, children: [...n.children!.slice(0, i + 1), ...meta, ...n.children!.slice(i + 1)] } : n }

/** A tooltip's value with the width on its text and no box around it: the right-to-left look is a level deeper than the others and would be 13 deep on a gallery page (core allows 12). Not on every chart: a text with a width of its own is a css class of its own, about 170 B a chart. */
const flatValues = (n: Node): Node =>
  n.name === 'Value' && n.kind === 'box' ? { ...n.children![0]!, id: n.id, name: n.name, slot: n.slot, style: { ...n.children![0]!.style, base: { ...n.children![0]!.style!.base, ...n.style!.base } } } as Node : n.children ? { ...n, children: n.children.map(flatValues) } : n

function tree(given: Row, d: ChartData, text: string, tableHidden = true, was?: { title: string; description: string; active: number }): Node {
  const out = addNames(treeOf(given, d, text, tableHidden, was), d)
  return given.opts?.hex ? given.opts.hex.reduce((n, hex, i) => JSON.parse(JSON.stringify(n).replaceAll(JSON.stringify(CHART[i]), JSON.stringify(hex))) as Node, out) : out
}
function treeOf(given: Row, d: ChartData, text: string, tableHidden: boolean, was?: { title: string; description: string; active: number }): Node {
  // shadcn's stacked radial takes the larger value as the whole; with any other data each value is its true share
  if (given.opts?.radial?.stack && text !== given.data) given = { ...given, opts: { ...given.opts, radial: { ...given.opts.radial, sum: true } } }
  const row: Row = { ...given, names: seriesNames(given, d), aria: given.aria.replace(/ of .*$/, '') } // the name says what the chart is; the subject is the author's own series and rows
  if (row.type === 'interactivepie') return pieInteractiveCard({ name: row.names[0], title: was?.title ?? row.card.title, description: was?.description ?? row.card.description, d, text, tableHidden, active: Math.min(was?.active ?? 0, d.labels.length - 1) })
  if (row.type === 'interactive' && row.opts?.interactive === 'area') return areaInteractiveCard({ title: was?.title ?? row.card.title, description: was?.description ?? row.card.description, names: row.names, d, text, tableHidden, active: was?.active ?? 0 })
  if (row.type === 'interactive') return interactiveCard({ kind: row.opts?.interactive === 'line' ? 'line' : 'bar', title: was?.title ?? row.card.title, description: was?.description ?? row.card.description, names: row.names, d, text, tableHidden, active: was?.active ?? 0 })
  if (row.opts?.bare) return { id: 'root', kind: 'column', name: `Chart: ${row.opts.bare}`, slot: {}, style: { base: { width: 'fill', color: c('foreground') } }, children: [...(row.opts.rtl ? chart(row, d).map(flatValues) : chart(row, d)), dataNode(text), dataTable(d, SERIES(row), tableHidden)] }
  const f = row.footer
  const t = { ...row.card, ...(f ? { line1: row.card.line1 ?? '', line2: row.card.line2 ?? '' } : {}) }
  return card(f ? (t as CardText) : { title: t.title, description: t.description }, [...chart(row, d), dataNode(text), ...(tipWords(row) ? [tipWordsNode(row)] : []), dataTable(d, SERIES(row), tableHidden)], { clip: row.type === 'line' || row.type === 'area', centred: f === 'centre', top: f === 'icon-top', ...(row.headPad ? { headPad: row.headPad } : {}), ...(row.footPad ? { footPad: row.footPad } : {}) })
}

/** A node of the card at any depth, by its local id (what a settings function reads of what the person set). */
const deep = (n: Node, id: string): Node | undefined => (has(n, id) ? n : n.children?.map((c) => deep(c, id)).find(Boolean))

/** The card of the row drawn from `data`, in the place of what `root` holds: every child but the header and the footer (an interactive card keeps the person's title, description and chosen series too). */
function rebuild(row: Row, root: Node, data: ChartData, text: string): Node {
  const was = body(root).find((n) => has(n, 'datatable')) ?? deep(root, 'datatable')
  if (row.type === 'interactive' || row.type === 'interactivepie') {
    // the title and description are the person's, the state is the series chosen at first: kept; the totals in the buttons, the drawings and the labels follow the data
    const words = (id: string) => ((deep(root, id)?.props as { runs?: { text?: string }[] } | undefined)?.runs ?? []).map((r) => r.text ?? '').join('')
    const rebuilt = tree(row, data, text, was ? isSrOnly(was) : true, { title: words('title'), description: words('description'), active: row.opts?.interactive === 'area' ? Math.max(0, RANGES.findIndex((r) => r.key === root.state?.[0]?.initial)) : Number(String(root.state?.[0]?.initial).slice(1)) - (row.type === 'interactive' ? 1 : 0) })
    // the months are the data's: the state follows them, and a button that opens a layer names it by id
    const pre = root.id.includes('.') || root.id === 'root' ? '' : `${root.id}.`
    const walk = (nd: Node): Node => ({ ...nd, id: `${pre}${nd.id}`, ...(pre && nd.props && 'opens' in nd.props ? { props: { ...nd.props, opens: `${pre}${(nd.props as { opens: string }).opens}` } } : {}), ...(nd.children ? { children: nd.children.map(walk) } : {}) } as Node)
    root.children = rebuilt.children!.map(walk)
    root.state = rebuilt.state
    return root
  }
  const rebuilt = tree(row, data, text, was ? isSrOnly(was) : true)
  const { head, foot } = frame(root)
  root.children = [...head, ...named(root, body(rebuilt)), ...foot]
  return root
}

/** The area card's ranges are days ("Last 7 days"): its rows must be dates a day or so apart, or the name over the drawing is false. */
function notDays(labels: string[]): string | undefined {
  const t = labels.map((l) => (ISO.test(l) ? Date.parse(`${l}T00:00:00Z`) : NaN))
  const i = t.findIndex((x) => !Number.isFinite(x))
  const say = 'This card shows the last 7, 30 and 90 days: write one row a day, each with an ISO date as its label (2024-04-01).'
  if (i >= 0) return `Line ${i + 1}: "${labels[i].slice(0, 20)}" is not a date. ${say}`
  const back = t.findIndex((x, k) => k > 0 && x <= t[k - 1])
  if (back >= 0) return `Line ${back + 1}: ${labels[back]} is not after ${labels[back - 1]}: the rows must be in date order. ${say}`
  if (t.filter((x) => x >= t[t.length - 1] - 7 * 864e5).length < 2) return `Fewer than 2 rows fall in the last 7 days. ${say}`
  return undefined
}

/** A setting never answers `ok` and then breaks the page: what is drawn is measured, and what does not fit is refused in words (a settings function that throws refuses the change; core reports the message). */
function commit(row: Row, root: Node, given: ChartData, st: NameState = namesOf(root)): Node {
  const data = withNames(row, given, st)
  const probe = (rows: number) => tree(row, { ...data, labels: data.labels.slice(0, rows), values: data.values.map((v) => v.slice(0, rows)) }, serialise({ ...data, labels: data.labels.slice(0, rows), values: data.values.map((v) => v.slice(0, rows)) }), true, { title: '', description: '', active: 0 })
  if (row.opts?.interactive === 'area') {
    const why = notDays(data.labels)
    if (why) throw new Error(why)
  }
  const why = fitReport(data.labels.length, data.values.length, boundsOf(row).rows[0], probe)
  if (why) throw new Error(why)
  return rebuild(row, root, data, serialise(data))
}

/** What the setting rebuilds: every child of the card but its header and its footer, from the data that was understood. */
const dataFn = (row: Row): SettingFn => ({
  read: dataOf,
  apply: (root, value) => {
    const r = readData(fromRuns(value), boundsOf(row), row.names)
    if (!r.ok) throw new Error(r.error)
    const st = namesOf(root)
    // a first line of names is newer than what `names` said before it
    return commit(live(row, root), root, r.data, r.head ? { set: [], head: r.head } : st)
  },
})

/** The words of a tooltip that are the author's (the formatter's unit, the total's name, a fixed label): kept in a hidden node, so that a later change of the data draws them again. */
const tipWords = (row: Row): boolean => !!row.opts?.format || (typeof row.opts?.label === 'string' && row.opts.label !== 'date-long')
const tipWordsNode = (row: Row): Node => ({ id: 'tipwords', kind: 'text', name: 'Tooltip words', slot: {}, props: { level: 'p', runs: [{ text: JSON.stringify({ unit: row.opts?.unit ?? 'kcal', total: row.opts?.totalLabel ?? 'Total', label: row.opts?.label ?? '' }) }] }, style: { base: { hidden: true } } })
/** The row with the tooltip words the card holds now (a setting may have changed them). */
const live = (row: Row, root: Node): Row => {
  if (!tipWords(row)) return row
  const n = deep(root, 'tipwords')
  if (!n) return row
  try { const w = JSON.parse(((n.props as { runs: { text: string }[] }).runs[0]).text) as { unit: string; total: string; label: string }; return { ...row, opts: { ...row.opts, unit: w.unit, totalLabel: w.total, ...(typeof row.opts?.label === 'string' ? { label: w.label } : {}) } } } catch { return row }
}
/** `unit`, `total` and `label`: the tooltip's words. */
const tipFn = (row: Row, part: 'unit' | 'total' | 'label'): SettingFn => ({
  read: (root) => { const r = live(row, root); return part === 'unit' ? r.opts?.unit ?? 'kcal' : part === 'total' ? r.opts?.totalLabel ?? 'Total' : String(r.opts?.label ?? '') },
  apply: (root, value) => {
    const r = live(row, root)
    const r2 = { ...r, opts: { ...r.opts, ...(part === 'unit' ? { unit: String(value) } : part === 'total' ? { totalLabel: String(value) } : { label: String(value) }) } }
    const d = readData(fromRuns(dataOf(root)), boundsOf(r2), r2.names, true)
    if (!d.ok) throw new Error(d.error)
    return commit(r2, root, d.data)
  },
})

/** The footer's two lines and its arrow: a setting each, the demo's words by default. An empty line is no row (and with neither line, no footer); `trend` is up, down or none. */
const footFn = (row: Row, part: 'line1' | 'line2' | 'trend'): SettingFn => ({
  read: (root) => (footOf(root)[part] ?? ''),
  apply: (root, value) => {
    const f = footOf(root)
    const v = String(value)
    const next = part === 'trend' ? { ...f, trend: (v.trim().toLowerCase() === 'down' ? 'down' : v.trim().toLowerCase() === 'none' ? 'none' : 'up') as 'up' | 'down' | 'none' } : { ...f, [part]: v === '' ? undefined : v }
    const foot = footNode(next, { centred: row.footer === 'centre', top: row.footer === 'icon-top', ...(row.footPad ? { footPad: row.footPad } : {}) })
    const { head } = frame(root)
    root.children = [...head, ...body(root), ...(foot ? named(root, [foot]) : [])]
    return root
  },
})

/** The month the pie card shows first: a function, not actions, for only the data says how many there are. */
const activeFn = (row: Row): SettingFn => ({
  read: (root) => `row${Number(String(root.state?.[0]?.initial).slice(1)) + 1}`,
  apply: (root, value) => {
    const r = readData(fromRuns(dataOf(root)), boundsOf(row), row.names, true)
    if (!r.ok) throw new Error(r.error)
    const i = Number(String(value).slice(3))
    const n = r.data.labels.length
    if (i > n) throw new Error(`There is no row ${i}: the data has ${n} rows (Row 1 to Row ${n}).`)
    root.state = [{ name: 'month', values: r.data.labels.map((_, k) => `m${k}`), initial: `m${i - 1}` }]
    return root
  },
})

/** The series' names, as the author names them: the data's header row says it too; this setting writes it there. */
const namesFn = (row: Row): SettingFn => ({
  read: (root) => {
    const r = readData(fromRuns(dataOf(root)), boundsOf(row), row.names, true)
    return r.ok ? joinNames(withNames(row, r.data, namesOf(root)).names!) : row.names.join(', ')
  },
  apply: (root, value) => {
    const r = readData(fromRuns(dataOf(root)), boundsOf(row), row.names, true)
    if (!r.ok) throw new Error(r.error)
    const given = splitNames(fromRuns(value))
    while (given.length && given[given.length - 1] === '') given.pop()
    if (given.length > r.data.values.length) throw new Error(`${given.length} names were given and this chart has ${r.data.values.length} series (${withNames(row, r.data, namesOf(root)).names!.join(', ')}). Give at most ${r.data.values.length}.`)
    return commit(live(row, root), root, r.data, { ...namesOf(root), set: given })
  },
})

const SHORT = 'Data: a label (dates as typed), a number per series, names on a first line; commas, semicolons or tabs; unreadable lines are refused.'
// gap chart-edited-allows
const CHECK = ' Own data: `culm check` exits 1; the build passes.'
// measured on a `culm init` site (header, footer, text styles) with this core: __tests__/chart-fit-site.spec.ts
const LIMIT_CSS = 'Set limits.css to 22000; with another chart, 32000.'
const areaGuide = `shadcn's chart-area-interactive: two stacked series over 2 to 120 days. From 640 px the Select picks 90, 30 or 7 days; \`active\` sets the first. No hover tooltip; a screen reader reads the table (\`table\` shows it). ${SHORT} ${LIMIT_CSS}${CHECK}`
const interactiveGuide = (row: Row) => row.opts?.interactive === 'area' ? areaGuide : `shadcn's ${row.name}: two series over 2 to 120 days. Two header tabs choose the series; \`active\` picks the first. No hover tooltip; a screen reader reads the table (\`table\` shows it). ${SHORT} limits.css: 22000 beside blocks, 32000 beside charts.${CHECK}`
const PIE_GUIDE = `shadcn's chart-pie-interactive: a donut of 2 to 6 rows. The Select chooses the month, its sector stands out; \`active\` picks the first. No hover tooltip; each panel's name says the numbers (\`table\` shows them). ${SHORT} ${LIMIT_CSS}${CHECK}`
const guideOf = (row: Row) => (row.type === 'interactivepie' ? PIE_GUIDE : row.type === 'interactive' ? interactiveGuide(row) : `shadcn's ${row.name}. ${DATA_RULE}${row.opts?.signed ? ' Negatives go below zero.' : ''}${row.footer ? ' Footer and arrow: settings.' : ''} Three a page may need limits.css 22000.${CHECK}`)

export function chartBlock(row: Row): BlockDef {
  const own = readData(row.data, { ...boundsOf(row), rows: [1, 1e6] }, row.names, true)
  if (!own.ok) throw new Error(`${row.name}: ${own.error}`)
  const fallback = own.data
  const id = `shadcn.${row.name}`
  const settings: Setting[] = [
    { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
    { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'description.props.runs' }] },
    { key: 'data', label: `Data (${boundsOf(row).rows[0] === boundsOf(row).rows[1] ? boundsOf(row).rows[0] : `${boundsOf(row).rows[0]} to ${boundsOf(row).rows[1]}`} rows; a label and a number per series; a first line of names)`, type: 'textarea', fn: `${id}.data` },
    { key: 'names', label: 'Series names (separated by commas)', type: 'text', fn: `${id}.names` },
    ...(row.opts?.format ? [{ key: 'unit', label: 'Tooltip unit', type: 'text' as const, fn: `${id}.unit` }] : []),
    ...(row.opts?.format === 'total' ? [{ key: 'total', label: 'Tooltip total row', type: 'text' as const, fn: `${id}.total` }] : []),
    ...(typeof row.opts?.label === 'string' && row.opts.label !== 'date-long' ? [{ key: 'label', label: 'Tooltip label', type: 'text' as const, fn: `${id}.label` }] : []),
    ...(row.footer ? [
      { key: 'footer1', label: 'Footer, first line (empty: no line)', type: 'text' as const, fn: `${id}.footer1` },
      { key: 'footer2', label: 'Footer, second line (empty: no line)', type: 'text' as const, fn: `${id}.footer2` },
      { key: 'trend', label: 'Footer arrow', type: 'select' as const, options: ['up', 'down', 'none'].map((value) => ({ label: value, value })), fn: `${id}.trend` },
    ] : []),
    tableSetting(),
    ...(row.type === 'interactivepie' ? [{ key: 'active', label: 'Month chosen first', type: 'select' as const, options: [1, 2, 3, 4, 5, 6].map((i) => ({ label: `Row ${i}`, value: `row${i}` })), fn: `${id}.active` }] : []),
    ...(row.opts?.interactive === 'area' ? [{ key: 'active', label: 'Days shown first', type: 'select' as const, options: RANGES.map((r, i) => ({ label: r.label, value: `r${i + 1}` })), actions: [{ do: 'choose' as const, options: chooseOf(Object.fromEntries(RANGES.map((r, i) => [`r${i + 1}`, { '$root.state': [{ name: 'range', values: RANGES.map((x) => x.key), initial: r.key }] }]))), default: 'r1' }] }] : row.type === 'interactive' ? [{ key: 'active', label: 'Series shown first', type: 'select' as const, options: [{ label: row.names[0], value: 'first' }, { label: row.names[1], value: 'second' }], actions: [{ do: 'choose' as const, options: chooseOf({ first: { '$root.state': [{ name: 'tab', values: ['t1', 't2'], initial: 't1' }] }, second: { '$root.state': [{ name: 'tab', values: ['t1', 't2'], initial: 't2' }] } }), default: 'first' }] }] : []),
  ]
  // the two with the Select are at 2 (its button's tree)
  return { id, version: row.type === 'interactive' ? (row.opts?.interactive === 'area' ? 3 : 2) : row.type === 'interactivepie' ? 2 : 1, name: row.card.title, category: 'content', guide: guideOf(row), looks: [{ id: 'default', name: 'Default', tree: tree(row, fallback, own.text) }], settings }
}

// The `chart` component page's own examples (docs/components/base/chart): one block, a look per preview. Data, ticks and margins are the page's (measured on the live page, 509 px card: bars from y 5 of a 286 px box, 31 px wide; with the axis to 251; with the legend to 223).
/** The colours the component page's examples write literally (`chartConfig`), read back from the live page's bars (rgb(37, 99, 235); the right-to-left one's blue-500 and blue-300), so no token stands for them: a site's chart colours do not move these previews, as they do not on shadcn's page. */
const HEX = ['#2563eb', '#60a5fa']
const RTL_HEX = ['#2b7fff', '#8ec5ff']
export const PAGE_HEX = [...HEX, ...RTL_HEX]
const page = (bare: string, name: string, opts: NonNullable<Row['opts']>, more: Partial<Row> = {}): Row => ({ name: 'chart', type: 'bar', card: { title: name, description: '' }, data: TWO, names: ['Desktop', 'Mobile'], tick: 'slice3', aria: 'Bar chart', ...more, opts: { bare, hex: HEX, radius: 4, ...opts } })
const AXIS: NonNullable<Row['opts']> = { margin: { t: 5, r: 5, b: 5, l: 5 }, cursor: true }
const LEGEND: NonNullable<Row['opts']> = { margin: { t: 5, r: 5, b: 33, l: 5 }, cursor: true, legend: true }
const BARE: NonNullable<Row['opts']> = { noAxis: true, noHover: true, margin: { t: 5, r: 5, b: -25, l: 5 } }
export const PAGE_ROWS: Row[] = [
  page('example', 'Bars', { ...BARE, grid: false }),
  page('grid', 'With a grid', BARE),
  page('axis', 'With an axis', { noHover: true, margin: AXIS.margin }),
  page('tooltip', 'With a tooltip', AXIS),
  page('legend', 'With a legend', LEGEND),
  page('rtl', 'Right to left', { ...LEGEND, rtl: true, hex: RTL_HEX, tipWidth: 150 }, { tick: 'first3', names: ['سطح المكتب', 'الجوال'], data: 'يناير,186,80\nفبراير,305,200\nمارس,237,120\nأبريل,73,190\nمايو,209,130\nيونيو,214,140' }),
]
const PAGE_LOOKS: [string, string][] = [['default', 'Bars'], ['grid', 'Grid'], ['axis', 'Axis'], ['tooltip', 'Tooltip'], ['legend', 'Legend'], ['rtl', 'Right to left']]
export function chartPageBlock(): BlockDef {
  const looks = PAGE_ROWS.map((row, i) => { const r = readData(row.data, boundsOf(row), row.names, true); if (!r.ok) throw new Error(`chart ${row.opts!.bare}: ${r.error}`); return { id: PAGE_LOOKS[i][0], name: PAGE_LOOKS[i][1], tree: tree(row, r.data, row.data) } })
  return {
    id: 'shadcn.chart', version: 1, name: 'Chart', category: 'content',
    guide: `shadcn's chart page: bar charts of two series without a card (looks: bars, grid, axis, tooltip, legend, right to left, tooltip styles). The demos of shadcn's /charts are the \`shadcn.chart-*\` blocks. ${SHORT}${CHECK}`,
    looks: [...looks, { id: 'tooltips', name: 'Tooltip styles', tree: tooltipsTree() }],
    settings: [
      { key: 'data', label: 'Data (a label and a number per series; a first line of names)', type: 'textarea', fn: 'shadcn.chart.data' },
      { key: 'names', label: 'Series names (separated by commas)', type: 'text', fn: 'shadcn.chart.names' },
      tableSetting(),
    ],
  }
}
/** `data` and `names` of `shadcn.chart`: the row is the one the tree's root names. The tooltip styles look holds no data. */
const pageFn = (make: (row: Row) => SettingFn): SettingFn => {
  const of = (root: Node) => { const row = PAGE_ROWS.find((r) => root.name === `Chart: ${r.opts!.bare}`); return row && make(row) }
  return {
    read: (root) => of(root)?.read(root) ?? '',
    apply: (root, value) => { const fn = of(root); if (!fn) throw new Error('This look shows four tooltips and has no data: choose another look.'); return fn.apply(root, value) },
  }
}

export const chartBlocks = (): BlockDef[] => [chartPageBlock(), ...ROWS.map(chartBlock)]
export const chartSettingFns = (): Record<string, SettingFn> => ({ 'shadcn.chart.data': pageFn(dataFn), 'shadcn.chart.names': pageFn(namesFn), ...Object.fromEntries(ROWS.flatMap((r) => [[`shadcn.${r.name}.data`, dataFn(r)], [`shadcn.${r.name}.names`, namesFn(r)], ...(r.type === 'interactivepie' ? [[`shadcn.${r.name}.active`, activeFn(r)]] : []), ...(r.opts?.format ? [[`shadcn.${r.name}.unit`, tipFn(r, 'unit')]] : []), ...(r.opts?.format === 'total' ? [[`shadcn.${r.name}.total`, tipFn(r, 'total')]] : []), ...(typeof r.opts?.label === 'string' && r.opts.label !== 'date-long' ? [[`shadcn.${r.name}.label`, tipFn(r, 'label')]] : []), ...(r.footer ? [[`shadcn.${r.name}.footer1`, footFn(r, 'line1')], [`shadcn.${r.name}.footer2`, footFn(r, 'line2')], [`shadcn.${r.name}.trend`, footFn(r, 'trend')]] : [])]))})
