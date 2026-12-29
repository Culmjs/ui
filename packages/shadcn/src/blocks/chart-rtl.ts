import type { Node, Plugin } from '@culmjs/core'

// gap chart-rtl: on a right-to-left page core mirrors a row, so the x labels and the hover columns of a chart run against its drawing. `culm check` says so: a chart root (by its origin) holding either row is a finding.
// The two rows are found by their names (nothing else on a compiled node says what a row is, and the plug-in is given no better) and the chart by `origin` (the walk has to name the block): a renamed row, or a tree without `origin`, gives no finding.
const mirrored = (n: Node): boolean => (n.kind === 'row' && (n.name === 'Axis labels' || n.name === 'Hover columns') && (n.children?.length ?? 0) > 1) || !!n.children?.some(mirrored)

export const chartRtlMeasure: NonNullable<Plugin['measure']> = {
  rules: { 'calendar-rtl': { class: 2, fix: 'On a right-to-left page set the calendar’s "Right to left" to "The site is right to left": otherwise its arrows point the wrong way, or it is mirrored twice.' }, 'resizable-rtl': { class: 2, fix: 'On a right-to-left page set the Resizable’s "Right to left" to "As the site reads": drawn from the right it is mirrored twice.' }, 'chart-rtl': { class: 2, fix: 'Do not use this chart on a right-to-left page: its values stand over the wrong labels. A pie, radar, radial or horizontal bar chart without hover columns reads right.' } },
  checks: ({ dir, trees }) => {
    if (dir !== 'rtl') return []
    const hits: ReturnType<NonNullable<Plugin['measure']>['checks']> = []
    const walk = (n: Node): void => {
      if (n.origin?.block === 'shadcn.resizable' && n.children?.[0]?.children?.some((k) => k.style?.base?.order)) hits.push({ rule: 'resizable-rtl', nodes: [n.id], observed: 'drawn from the right', expected: 'as the site reads', message: `${n.name ?? 'Resizable'}: on a right-to-left page these panels are mirrored twice, so they read left to right` })
      if (n.origin && /^shadcn\.chart(-|$)/.test(n.origin.block) && n.name !== 'Chart: rtl' && mirrored(n)) hits.push({ rule: 'chart-rtl', nodes: [n.id], observed: 'right to left', expected: 'a left-to-right page', message: `${n.name ?? n.origin.block}: on a right-to-left page the labels and tooltips run against the drawing, so a value stands over the wrong label` })
      const rtl = n.origin?.block === 'shadcn.calendar' ? n.children?.find((c) => c.kind === 'island')?.props?.settings : undefined
      if (rtl && (rtl as { rtl?: string }).rtl !== 'site') hits.push({ rule: 'calendar-rtl', nodes: [n.id], observed: (rtl as { rtl?: string }).rtl ?? 'left to right', expected: 'right to left: site', message: `${n.name ?? 'Calendar'}: on a right-to-left page this calendar is not set for one` })
      else n.children?.forEach(walk)
    }
    trees.forEach(walk)
    return hits
  },
}
