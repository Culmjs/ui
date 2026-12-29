// Generated from what `culm check` reads on every composition of every chart block (packages/shadcn/__browser__/chart-check.spec.ts, `CULM_FINDINGS=1`), pinned by check.spec.ts against the table in SOURCE.md (Check exceptions). One entry per (rule, block, part): the axis labels' contrast (3.1:1 in dark, shadcn's own 666), the first and last label's overflow past the chart, the layers that cover each other (the grid, the series, the hover columns are drawn in one box on purpose), and the literal chart colours (gap theme-chart-sidebar). The value labels over a grid line (contrast-chart-grid) are a gap: no entry.
import type { Plugin } from '@culmjs/core'
import { labelTextIds } from './chart-interactive.ts'
import { pieAllowParts } from './chart-pie-interactive.ts'
import { pageAllows } from './chart-page.ts'
import { chartPageBlock } from './chart-rows.ts'

type Allow = NonNullable<Plugin['allow']>[number]

// a line's dot lies in its hover column under the column's hit box, which is on top on purpose: the pointer is then always over the column it is in
const dotted = (n: number) => Array.from({ length: n }, (_, i) => [`hx${i}`, `plotd${i}`]).flat()

const PARTS: Record<string, Partial<Record<'contrast' | 'overflow' | 'overlap' | 'raw-colour' | 'tap-target', string[]>>> = {
  // bar-interactive: the axis labels (contrast as everywhere, overflow of a label past the one band it is centred on), the grid under the series, and each button's tab laid over its total
  'shadcn.chart-area-interactive': {
    'contrast': ['plot0x0t17', 'plot0x0t34', 'plot0x0t52', 'plot0x0t69', 'plot0x0t90', 'plot0x1t15', 'plot0x1t23', 'plot0x1t31', 'plot0x1t39', 'plot0x1t47', 'plot0x1t56', 'plot0x1t64', 'plot0x1t7', 'plot0x1t72', 'plot0x1t80', 'plot0x1t90', 'plot1x0t10', 'plot1x0t16', 'plot1x0t22', 'plot1x0t30', 'plot1x0t4', 'plot1x1t11', 'plot1x1t14', 'plot1x1t17', 'plot1x1t2', 'plot1x1t20', 'plot1x1t23', 'plot1x1t26', 'plot1x1t30', 'plot1x1t5', 'plot1x1t8', 'plot2x0t1', 'plot2x0t3', 'plot2x0t5', 'plot2x0t7', 'plot2x1t1', 'plot2x1t2', 'plot2x1t3', 'plot2x1t4', 'plot2x1t5', 'plot2x1t6', 'plot2x1t7'],
    'overflow': ['plot0x0t17', 'plot0x0t34', 'plot0x0t52', 'plot0x0t69', 'plot0x0t90', 'plot0x1t15', 'plot0x1t23', 'plot0x1t31', 'plot0x1t39', 'plot0x1t47', 'plot0x1t56', 'plot0x1t64', 'plot0x1t7', 'plot0x1t72', 'plot0x1t80', 'plot0x1t90', 'plot1x0t10', 'plot1x0t16', 'plot1x0t22', 'plot1x0t30', 'plot1x0t4', 'plot1x1t11', 'plot1x1t14', 'plot1x1t17', 'plot1x1t2', 'plot1x1t20', 'plot1x1t23', 'plot1x1t26', 'plot1x1t30', 'plot1x1t5', 'plot1x1t8', 'plot2x0t1', 'plot2x0t3', 'plot2x0t5', 'plot2x0t7', 'plot2x1t1', 'plot2x1t2', 'plot2x1t3', 'plot2x1t4', 'plot2x1t5', 'plot2x1t6', 'plot2x1t7'],
    'overlap': ['legend', 'plot0d0k', 'plot0d1k', 'plot0d2k', 'plot0f', 'plot1d0k', 'plot1d1k', 'plot1d2k', 'plot1f', 'plot2d0k', 'plot2d1k', 'plot2d2k', 'plot2f', 'plotgr', 'plotls0', 'plotls1', 'plotls2', 'plotpl', 'selectb', 'selectc', 'selectv'],
  },
  'shadcn.chart-pie-interactive': { 'overlap': pieAllowParts().overlap, 'tap-target': pieAllowParts().tap },
  'shadcn.chart-line-interactive': {
    'contrast': labelTextIds('line'),
    'overflow': labelTextIds('line'),
    'overlap': ['plotgr', 'plotpl', 't1', 't2', 'tot0', 'tot1'],
  },
  'shadcn.chart-bar-interactive': {
    'contrast': labelTextIds(),
    'overflow': labelTextIds(),
    'overlap': ['plotgr', 'plotpl', 't1', 't2', 'tot0', 'tot1'],
  },
  'shadcn.chart-pie-stacked': {
    'overlap': ['ring', 'w0uc', 'w1uc', 'w1x0uc', 'w1x1uc', 'w1x2lc', 'w1x2uc', 'w1x3lc', 'w1x3uc', 'w1x4lc', 'w1x4uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-pie-donut-active': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-tooltip-icons': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-formatter': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-advanced': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-dots-custom': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', ...dotted(6)],
    'raw-colour': ['plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5'],
  },
  'shadcn.chart-area-icons': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['legend', 'plotgr', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-axes': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5', 'plotyt0', 'plotyt1', 'plotyt2'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-gradient': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-legend': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['legend', 'plotgr', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-linear': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-stacked': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-stacked-expand': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-step': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-bar-active': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-bar-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-bar-horizontal': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
  },
  'shadcn.chart-bar-label': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl'],
  },
  'shadcn.chart-bar-label-custom': {
    'contrast': ['plotn0', 'plotn1', 'plotn2', 'plotn3', 'plotn4', 'plotn5'],
    'overflow': ['plotq1'],
    'overlap': ['plotpl', 'plottx'],
  },
  'shadcn.chart-bar-mixed': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4'],
  },
  'shadcn.chart-bar-multiple': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-bar-negative': {
    'contrast': ['plotu2', 'plotu4'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotv0', 'plotv1', 'plotvl'],
  },
  'shadcn.chart-bar-stacked': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['legend', 'plotgr', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-dots': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', ...dotted(6)],
  },
  'shadcn.chart-line-label': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5', 'plotv0', 'plotv5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl', ...dotted(6)],
  },
  'shadcn.chart-line-linear': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-multiple': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-step': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-indicator-line': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-indicator-none': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-label-custom': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-label-formatter': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
  },
  'shadcn.chart-tooltip-label-none': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd', 'plott1', 'plott3'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-dots-colors': {
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4'],
    'overlap': ['plotgr', 'plotov', 'plotpl', ...dotted(5)],
  },
  'shadcn.chart-line-label-custom': {
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plotv0', 'plotv4'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl', ...dotted(5)],
  },
  'shadcn.chart-pie-legend': {
    'contrast': ['lg0t'],
    'overflow': ['lg0d', 'lg0t', 'lg1d', 'lg1t', 'lg2d', 'lg2t', 'lg3d', 'lg3t', 'lg4d', 'lg4t'],
    'overlap': ['legend', 'piebox', 'ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-pie-donut': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-pie-donut-text': {
    'overlap': ['ring', 'text', 'w0uc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-pie-label': {
    'contrast': ['words'],
    'overlap': ['lines', 'ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges', 'words'],
  },
  'shadcn.chart-pie-label-custom': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges', 'words'],
  },
  'shadcn.chart-pie-label-list': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges', 'words'],
  },
  'shadcn.chart-pie-separator-none': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-pie-simple': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-radar-default': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-none': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-circle': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-circle-fill': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-circle-no-lines': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-custom': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-grid-fill': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-dots': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-lines-only': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-multiple': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-legend': {
    'overlap': ['grid', 'legend', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-icons': {
    'overlap': ['grid', 'legend', 'poly'],
    'raw-colour': ['grid'],
  },
  'shadcn.chart-radar-label-custom': {
    'contrast': ['cl3'],
    'overlap': ['cl', 'grid', 'poly'],
  },
  'shadcn.chart-radar-radius': {
    'contrast': ['axis'],
    'overlap': ['axis', 'grid', 'poly'],
  },
  'shadcn.chart-radial-grid': {
    'overlap': ['grid', 'ring', 'w0lc', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4uc', 'wedges'],
  },
  'shadcn.chart-radial-label': {
    'overlap': ['arcs', 'ring', 'tracks', 'wedges', 'wr0', 'wr1', 'wr2', 'wr3', 'wr4'],
    'raw-colour': ['arcs'],
  },
  'shadcn.chart-radial-shape': {
    'overlap': ['discs', 'ring', 'text', 'tracks', 'wedges'],
  },
  'shadcn.chart-radial-stacked': {
    'overflow': ['wr1'],
    'overlap': ['ring', 'text', 'w0uc', 'wedges', 'wr1'],
  },
  'shadcn.chart-radial-text': {
    'overlap': ['discs', 'ring', 'text', 'tracks', 'wedges'],
  },
  'shadcn.chart-radial-simple': {
    'overlap': ['ring', 'tracks', 'w0lc', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4uc', 'wedges'],
  },
}

export const chartAllows = (): Allow[] =>
  Object.entries({ ...PARTS, 'shadcn.chart': pageAllows(chartPageBlock().looks.map((l) => l.tree)) }).flatMap(([block, rules]) => Object.entries(rules).flatMap(([rule, parts]) => parts!.map((part): Allow => ({ rule: rule as Allow['rule'], block, part }))))
