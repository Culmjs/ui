// Generated from what `culm check` reads on every composition of every chart block (packages/shadcn/__browser__/chart-check.spec.ts, `CULM_FINDINGS=1`), pinned by check.spec.ts against the table in SOURCE.md (Check exceptions). One entry per (rule, block, part): the axis labels' contrast (3.1:1 in dark, shadcn's own 666), the first and last label's overflow past the chart, the layers that cover each other (the grid, the series, the hover columns are drawn in one box on purpose), and the literal chart colours (gap theme-chart-sidebar). The value labels over a grid line (contrast-chart-grid) are a gap: no entry.
import type { Plugin } from '@culmjs/core'
import { labelTextIds } from './chart-interactive.ts'

type Allow = NonNullable<Plugin['allow']>[number]

const PARTS: Record<string, Partial<Record<'contrast' | 'overflow' | 'overlap' | 'raw-colour', string[]>>> = {
  // bar-interactive: the axis labels (contrast as everywhere, overflow of a label past the one band it is centred on), the grid under the series, and each button's tab laid over its total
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
    'overlap': ['plotgr', 'plotov', 'plotpl'],
    'raw-colour': ['plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5'],
  },
  'shadcn.chart-area-icons': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['legend', 'plotf', 'plotgr', 'plotk0', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-axes': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5', 'plotyt0', 'plotyt1', 'plotyt2'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-gradient': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-legend': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['legend', 'plotf', 'plotgr', 'plotk0', 'plotlb', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-linear': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-stacked': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
  },
  'shadcn.chart-area-stacked-expand': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotgr', 'plotk0', 'plotov', 'plotpl'],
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
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-label': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plote5', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5', 'plotv0', 'plotv5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl'],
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
    'overlap': ['plotgr', 'plotov', 'plotpl'],
  },
  'shadcn.chart-line-label-custom': {
    'overflow': ['hrw', 'plote0', 'plote1', 'plote2', 'plote3', 'plote4', 'plotv0', 'plotv4'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl'],
  },
  'shadcn.chart-pie-legend': {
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
  Object.entries(PARTS).flatMap(([block, rules]) => Object.entries(rules).flatMap(([rule, parts]) => parts!.map((part): Allow => ({ rule: rule as Allow['rule'], block, part }))))
