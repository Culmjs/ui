import { c } from '../palette.ts'
import type { Node } from '@culmjs/core'

// The lucide icons the toggle, the toggle group and the tabs draw, as a `shape` stroked with currentColor (core 1.14): the shape follows the button's text colour as shadcn's svg does, in every state.
// Core's icon table has home, search, settings and code (compile/icons.ts, lucide's own paths); the others are lucide's current markup (bold, italic, underline, bookmark, app-window). A button's own icon is 1em (14 px beside a 14 px word), shadcn's svg is size-4 (16 px), so the icon is a shape.
// Where a line has round caps in lucide (italic, underline, code, app-window) the shape is the filled outline of the stroke instead (`filled`): a shape's stroke has butt caps. `svg` is the markup inside lucide's <svg> (the reference pages use it as it is), `d` the same geometry as one path for the shape. A shape's stroke has butt caps and miter joins where lucide's are round (a shape has no cap or join setting; a stroked point at each open end is dropped by Chrome, and a filled disc there leaves 13 px over where round caps leave 6: measured on the italic): gap icon-caps.
/** The outline of a line `(x1, y1)` to `(x2, y2)` stroked 2 wide with round caps, as a path to fill: a stadium. */
const stadium = (x1: number, y1: number, x2: number, y2: number) => {
  const l = Math.hypot(x2 - x1, y2 - y1)
  const nx = -(y2 - y1) / l
  const ny = (x2 - x1) / l
  const f = (n: number) => String(+n.toFixed(4))
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A1 1 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A1 1 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}Z`
}
/** A polyline stroked `w` wide with round caps and joins, as one filled path (a shape's own stroke has butt caps and miter joins, where lucide's icons are round): a quad per segment and a disc per vertex, all wound the same way so the nonzero fill is their union. */
export function capsules(polys: [number, number][][], w: number): string {
  const r = w / 2
  const f = (n: number) => String(+n.toFixed(3))
  let d = ''
  for (const pts of polys) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i]
      const [x1, y1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, y1 - y0)
      const nx = ((y1 - y0) / len) * r
      const ny = (-(x1 - x0) / len) * r
      const q = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]
      const area = q.reduce((a, [x, y], k) => a + (x * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * y), 0)
      if (area > 0) q.reverse() // anticlockwise on screen, as the discs below
      d += `M${q.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}Z`
    }
    for (const [x, y] of pts) d += `M${f(x - r)},${f(y)}A${r},${r},0,1,0,${f(x + r)},${f(y)}A${r},${r},0,1,0,${f(x - r)},${f(y)}Z`
  }
  return d
}
export const LUCIDE = {
  bold: { svg: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>', d: 'M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8' },
  italic: { svg: '<line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/>', d: [stadium(19, 4, 10, 4), stadium(14, 20, 5, 20), stadium(15, 4, 9, 20)].join(''), filled: true },
  underline: { svg: '<path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/>', d: `M5 4V10A7 7 0 0 0 19 10V4A1 1 0 0 0 17 4V10A5 5 0 0 1 7 10V4A1 1 0 0 0 5 4Z${stadium(4, 20, 20, 20)}`, filled: true },
  bookmark: { svg: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>', d: 'm19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z' },
  'app-window': {
    svg: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/>',
    // the rounded rectangle's stroke as a ring (outer radius 3, inner 1, wound as the stadiums are, so the lines add to it) and the three lines as stadiums
    d: `M20 3H4A3 3 0 0 0 1 6V18A3 3 0 0 0 4 21H20A3 3 0 0 0 23 18V6A3 3 0 0 0 20 3ZM4 5H20A1 1 0 0 1 21 6V18A1 1 0 0 1 20 19H4A1 1 0 0 1 3 18V6A1 1 0 0 1 4 5Z${stadium(10, 4, 10, 8)}${stadium(2, 8, 22, 8)}${stadium(6, 4, 6, 8)}`,
    filled: true,
  },
  code: {
    svg: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    d: [stadium(16, 18, 22, 12), stadium(22, 12, 16, 6), stadium(8, 6, 2, 12), stadium(2, 12, 8, 18)].join(''),
    filled: true,
  },
  home: {
    svg: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    d: 'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  },
  search: { svg: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>', d: 'm21 21-4.34-4.34M3 11a8 8 0 1 0 16 0 8 8 0 1 0-16 0z' },
  settings: {
    svg: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    d: 'M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0z',
  },
  // the charts' icons (round 6): the markup is what lucide-react at shadcn's pinned version renders (read in the captured cards: its trending icons are two polylines each, where lucide's newest has paths; the shape is the same). The round caps of the trending icons are filled outlines (as the italic's); the curved footprints and waves are stroked (butt caps, 2 px: 10 px in a tooltip, where a cap is a fifth of a pixel).
  'trending-up': {
    svg: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    d: capsules([[[22, 7], [13.5, 15.5], [8.5, 10.5], [2, 17]], [[16, 7], [22, 7], [22, 13]]], 2),
    filled: true,
  },
  // the Select's chevron (round 7)
  'chevron-down': {
    svg: '<path d="m6 9 6 6 6-6"/>',
    d: capsules([[[6, 9], [12, 15], [18, 9]]], 2),
    filled: true,
  },
  'trending-down': {
    svg: '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    d: capsules([[[22, 17], [13.5, 8.5], [8.5, 13.5], [2, 7]], [[16, 17], [22, 17], [22, 11]]], 2),
    filled: true,
  },
  // the dot of line-dots-custom: the two lines as outlines with round ends, the circle (r 3) as a ring of its stroke (r 2 to 4); the demo's own fill of the circle is `hsl(var(--background))`, which the browser rejects, so the circle is painted black (a separate disc in the chart, not part of the icon)
  'git-commit-vertical': {
    svg: '<path d="M12 3v6"/><circle cx="12" cy="12" r="3"/><path d="M12 15v6"/>',
    d: `${capsules([[[12, 3], [12, 9]], [[12, 15], [12, 21]]], 2)}M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z`,
    filled: true,
  },
  footprints: {
    svg: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
    d: 'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4',
  },
  waves: {
    svg: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
    d: 'M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1',
  },
  // charts: the legend keys of shadcn's radar-icons demo (lucide-react, copied from its icon files: 'arrow-up-from-line' m18 9-6-6-6 6 / M12 3v14 / M5 21h14; 'arrow-down-from-line' M19 3H5 / M12 21V7 / m6 15 6 6 6-6), each line a stadium as 'code' is
  'arrow-up-from-line': {
    svg: '<path d="m18 9-6-6-6 6"/><path d="M12 3v14"/><path d="M5 21h14"/>',
    d: [stadium(18, 9, 12, 3), stadium(12, 3, 6, 9), stadium(12, 3, 12, 17), stadium(5, 21, 19, 21)].join(''),
    filled: true,
  },
  'arrow-down-from-line': {
    svg: '<path d="M19 3H5"/><path d="M12 21V7"/><path d="m6 15 6 6 6-6"/>',
    d: [stadium(19, 3, 5, 3), stadium(12, 21, 12, 7), stadium(6, 15, 12, 21), stadium(12, 21, 18, 15)].join(''),
    filled: true,
  },
} as const
export type IconName = keyof typeof LUCIDE
export const ICON_CHOICES = ['none', 'bookmark', 'bold', 'italic', 'underline', 'app-window', 'code', 'home', 'search', 'settings'] as const

/** lucide's own <svg> around its markup, sized by the class the page gives it (size-4 is 16 px). */
export const svgOf = (name: IconName, cls: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${LUCIDE[name].svg}</svg>`

const px = (n: number) => ({ n, unit: 'px' as const })

/** The icon as a shape behind a button's label, `size` px square at `x`, `y` from the padding box. Hidden (a hidden node does not count for a `has` layer) when `name` is absent. */
/** How the shape is painted: the outline of a stroke is filled, any other icon is stroked. */
const paint = (name: IconName): Record<string, string | { color: string; width: number }> => ('filled' in LUCIDE[name] ? { fill: 'currentColor' } : { fill: 'none', stroke: { color: 'currentColor', width: 2 } })

export const iconShape = (id: string, name: IconName | undefined, x: number, y: number, size = 16): Node => ({
  id,
  kind: 'shape',
  name: 'Icon',
  slot: {},
  placement: { mode: 'behind', x, y },
  props: { geometry: { type: 'path', d: LUCIDE[name ?? 'bold'].d, view: [24, 24] }, ...paint(name ?? 'bold'), label: name ?? 'icon' },
  style: { base: { width: px(size), height: px(size), ...(name ? {} : { hidden: true }) } },
})

/** What choosing an icon writes on the shape `id`: its path and whether it shows. `none` hides the shape and keeps a path (a shape with no geometry is refused). */
export const iconWrites = (id: string, name: (typeof ICON_CHOICES)[number]): Record<string, unknown> => ({
  [`${id}.style.base.hidden`]: name === 'none',
  [`${id}.props.geometry`]: { type: 'path', d: LUCIDE[name === 'none' ? 'bold' : name].d, view: [24, 24] },
  [`${id}.props.label`]: name === 'none' ? 'icon' : name,
  ...Object.fromEntries(Object.entries(paint(name === 'none' ? 'bold' : name)).map(([k, v]) => [`${id}.props.${k}`, v])),
})

/** The same icon filled and stroked, hidden: what a pressed toggle shows over its icon (shadcn's `group-aria-pressed/toggle:fill-foreground`). */
export const fillShape = (id: string, name: IconName, x: number, y: number, size = 16, blue = false): Node => {
  const n = iconShape(id, name, x, y, size)
  n.props = { ...n.props, ...fillPaint(name, blue) }
  n.style!.base!.hidden = true
  return n
}
/** New York's docs fill the pressed bookmark with Tailwind v4's blue-500, `oklch(62.3% 0.214 259.815)`, which is #2b7fff in sRGB (the blue channel clips): fill and stroke both (`data-[state=on]:*:[svg]:fill-blue-500 stroke-blue-500`). */
export const BLUE_500 = '#2b7fff'
/** The pressed icon fills with accent-foreground (Nova's and Rhea's fill-accent-foreground) or, in New York, blue-500; a filled outline with the fill alone, any other icon keeping a stroke. */
export const fillPaint = (name: IconName, blue = false): Record<string, never> => {
  const fill = (blue ? BLUE_500 : c('accent-foreground')) as never
  return 'filled' in LUCIDE[name] ? { fill } : { fill, stroke: { color: blue ? BLUE_500 : 'currentColor', width: 2 } as never }
}
