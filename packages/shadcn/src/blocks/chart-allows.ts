// Generated from what `culm check` reads on every composition of every chart block (packages/shadcn/__browser__/chart-check.spec.ts, `CULM_FINDINGS=1`), pinned by check.spec.ts against the table in SOURCE.md (Check exceptions). One entry per (rule, block, part): the axis labels' contrast (3.1:1 in dark, shadcn's own #666), the first and last label's overflow past the chart, the layers that cover each other (the grid, the series, the hover columns are drawn in one box on purpose), and the literal chart colours (gap theme-chart-sidebar). The value labels over a grid line (contrast-chart-grid) are a gap: no entry.
import type { Plugin } from '@culmjs/core'

type Allow = NonNullable<Plugin['allow']>[number]

const PARTS: Record<string, Partial<Record<'contrast' | 'overflow' | 'overlap' | 'raw-colour', string[]>>> = {
  'shadcn.chart-area-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotf', 'plotg4', 'plotgr', 'plotgt', 'plotk0', 'plotov', 'plotpl'],
    'raw-colour': ['plotf', 'plotk0', 'plotk1', 'plotk2', 'plotk3'],
  },
  'shadcn.chart-bar-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-bar-label': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-bar-multiple': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-line-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
    'raw-colour': ['plotk0', 'plotk1', 'plotk2', 'plotk3'],
  },
  'shadcn.chart-line-dots': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plotrc', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['plotgr', 'plotov', 'plotpl'],
    'raw-colour': ['plotk0', 'plotk1', 'plotk2', 'plotk3'],
  },
  'shadcn.chart-line-label': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hrw', 'plotrc', 'plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5', 'plotv0', 'plotv5'],
    'overlap': ['plotgr', 'plotov', 'plotpl', 'plotvl'],
    'raw-colour': ['plotk0', 'plotk1', 'plotk2', 'plotk3'],
  },
  'shadcn.chart-tooltip-default': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-tooltip-indicator-line': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-tooltip-indicator-none': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-tooltip-label-custom': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-tooltip-label-formatter': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overlap': ['hd', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-tooltip-label-none': {
    'contrast': ['plott0', 'plott1', 'plott2', 'plott3', 'plott4', 'plott5'],
    'overflow': ['hd', 'plott1', 'plott3'],
    'overlap': ['hd', 'plotlb', 'plotov', 'plotpl'],
    'raw-colour': ['plotpb', 'plotwb'],
  },
  'shadcn.chart-pie-donut': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
    'raw-colour': ['ring', 'w0us', 'w1ls', 'w1us', 'w2ls', 'w2us', 'w3ls', 'w3us', 'w4ls', 'w4us'],
  },
  'shadcn.chart-pie-donut-text': {
    'overlap': ['ring', 'text', 'w0uc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
    'raw-colour': ['ring', 'w0us', 'w1us', 'w2ls', 'w2us', 'w3ls', 'w3us', 'w4ls', 'w4us'],
  },
  'shadcn.chart-pie-separator-none': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
    'raw-colour': ['ring', 'w0us', 'w1ls', 'w1us', 'w2ls', 'w2us', 'w3ls', 'w3us', 'w4ls', 'w4us'],
  },
  'shadcn.chart-pie-simple': {
    'overlap': ['ring', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4lc', 'w4uc', 'wedges'],
    'raw-colour': ['ring', 'w0us', 'w1ls', 'w1us', 'w2ls', 'w2us', 'w3ls', 'w3us', 'w4ls', 'w4us'],
  },
  'shadcn.chart-radar-default': {
    'overlap': ['grid', 'poly'],
    'raw-colour': ['grid', 'poly'],
  },
  'shadcn.chart-radial-simple': {
    'overlap': ['ring', 'tracks', 'w0lc', 'w0uc', 'w1lc', 'w1uc', 'w2lc', 'w2uc', 'w3lc', 'w3uc', 'w4uc', 'wedges'],
    'raw-colour': ['ring', 'w0ls', 'w0us', 'w1ls', 'w1us', 'w2ls', 'w2us', 'w3ls', 'w3us', 'w4us'],
  },
}

export const chartAllows = (): Allow[] =>
  Object.entries(PARTS).flatMap(([block, rules]) => Object.entries(rules).flatMap(([rule, parts]) => parts!.map((part): Allow => ({ rule: rule as Allow['rule'], block, part }))))
