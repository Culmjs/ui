import { c } from '../palette.ts'
import type { Node } from '@culmjs/core'

// The lucide icons the toggle, the toggle group and the tabs draw, as a `shape` stroked with currentColor (core 1.14): the shape follows the button's text colour as shadcn's svg does, in every state.
// Core's icon table has home, search, settings and code (compile/icons.ts, lucide's own paths); the others are lucide's current markup (bold, italic, underline, bookmark, app-window). A button's own icon is 1em (14 px beside a 14 px word), shadcn's svg is size-4 (16 px), so the icon is a shape.
// Where a line has round caps in lucide (italic, underline, code, app-window) the shape is the filled outline of the stroke instead (`filled`): a shape's stroke has butt caps. `svg` is the markup inside lucide's <svg> (the reference pages use it as it is), `d` the same geometry as one path for the shape. A shape's stroke has butt caps and miter joins where lucide's are round (a shape has no cap or join setting; a stroked point at each open end is dropped by Chrome, and a filled disc there leaves 13 px over where round caps leave 6: measured on the italic): gap icon-caps.
/** The outline of a line `(x1, y1)` to `(x2, y2)` stroked 2 wide with round caps, as a path to fill: a stadium. */
export const stadium = (x1: number, y1: number, x2: number, y2: number) => {
  const l = Math.hypot(x2 - x1, y2 - y1)
  const nx = -(y2 - y1) / l
  const ny = (x2 - x1) / l
  const f = (n: number) => String(+n.toFixed(4))
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A1 1 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A1 1 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}Z`
}
/** A ring of radius 10 (stroke 2: outer 11, inner 9, wound the other way). */
const RING = 'M1 12a11 11 0 1 0 22 0a11 11 0 1 0-22 0ZM3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0Z'
/** A dash of lucide's circle-dashed (an arc of radius 10 about 12,12 from `(x0, y0)` to `(x1, y1)`, stroked 2 wide with round caps) as its filled outline: the outer arc, a cap, the inner arc back, a cap. */
const dash = (x0: number, y0: number, x1: number, y1: number) => {
  const f = (n: number) => String(+n.toFixed(4))
  const at = (x: number, y: number, r: number) => `${f(12 + ((x - 12) / 10) * r)} ${f(12 + ((y - 12) / 10) * r)}`
  return `M${at(x0, y0, 11)}A11 11 0 0 1 ${at(x1, y1, 11)}A1 1 0 0 1 ${at(x1, y1, 9)}A9 9 0 0 0 ${at(x0, y0, 9)}A1 1 0 0 1 ${at(x0, y0, 11)}Z`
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
  'arrow-left': { svg: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', d: 'M12 19l-7-7 7-7M19 12H5' },
  'arrow-right': { svg: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', d: 'M5 12h14M12 5l7 7-7 7' },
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
  // the AI elements' icons (lucide's markup as the live docs draw it, 2026-12-19): a ring and its strokes are filled outlines (round caps, as above), a curve is stroked (butt caps: gap ai-icon-set)
  circle: { svg: '<circle cx="12" cy="12" r="10"/>', d: RING, filled: true },
  'circle-check': { svg: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', d: `${RING}${stadium(9, 12, 11, 14)}${stadium(11, 14, 15, 10)}`, filled: true },
  'circle-x': { svg: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>', d: `${RING}${stadium(15, 9, 9, 15)}${stadium(9, 9, 15, 15)}`, filled: true },
  'chevron-right': { svg: '<path d="m9 18 6-6-6-6"/>', d: `${stadium(9, 18, 15, 12)}${stadium(15, 12, 9, 6)}`, filled: true },
  'arrow-up-right': { svg: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', d: `${stadium(7, 7, 17, 7)}${stadium(17, 7, 17, 17)}${stadium(7, 17, 17, 7)}`, filled: true },
  'list-checks': { svg: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>', d: [stadium(3, 17, 5, 19), stadium(5, 19, 9, 15), stadium(3, 7, 5, 9), stadium(5, 9, 9, 5), stadium(13, 6, 21, 6), stadium(13, 12, 21, 12), stadium(13, 18, 21, 18)].join(''), filled: true },
  'list-todo': { svg: '<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>', d: `M4 4h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM4 6v4h4V6Z${stadium(3, 17, 5, 19)}${stadium(5, 19, 9, 15)}${stadium(13, 6, 21, 6)}${stadium(13, 12, 21, 12)}${stadium(13, 18, 21, 18)}`, filled: true },
  route: { svg: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>', d: 'M3 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15M15 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
  file: { svg: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>', d: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4' },
  'file-code': { svg: '<path d="M10 12.5 8 15l2 2.5"/><path d="m14 12.5 2 2.5-2 2.5"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/>', d: 'M10 12.5 8 15l2 2.5M0 0m14 12.5 2 2.5-2 2.5M14 2v4a2 2 0 0 0 2 2h4M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z' },
  'file-text': { svg: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>', d: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8' },
  folder: { svg: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>', d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' },
  layers: { svg: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>', d: 'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83zM2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17' },
  'rotate-cw': { svg: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>', d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5' },
  pencil: { svg: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>', d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4' },
  'refresh-ccw': { svg: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>', d: 'M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5' },
  paperclip: { svg: '<path d="M13.234 20.252 21 12.3"/><path d="m16 6-8.414 8.586a2 2 0 0 0 0 2.828 2 2 0 0 0 2.828 0l8.414-8.586a4 4 0 0 0 0-5.656 4 4 0 0 0-5.656 0l-8.415 8.585a6 6 0 1 0 8.486 8.486"/>', d: 'M13.234 20.252 21 12.3M16 6l-8.414 8.586a2 2 0 0 0 0 2.828 2 2 0 0 0 2.828 0l8.414-8.586a4 4 0 0 0 0-5.656 4 4 0 0 0-5.656 0l-8.415 8.585a6 6 0 1 0 8.486 8.486' },
  telescope: { svg: '<path d="m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44"/><path d="m13.56 11.747 4.332-.924"/><path d="m16 21-3.105-6.21"/><path d="M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z"/><path d="m6.158 8.633 1.114 4.456"/><path d="m8 21 3.105-6.21"/><circle cx="12" cy="13" r="2"/>', d: 'm10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44M13.56 11.747l4.332-.924M16 21l-3.105-6.21M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455zM6.158 8.633l1.114 4.456M8 21l3.105-6.21M10 13a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
  'arrow-up': { svg: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>', d: `${stadium(5, 12, 12, 5)}${stadium(12, 5, 19, 12)}${stadium(12, 19, 12, 5)}`, filled: true },
  'message-circle-dashed': {
    svg: '<path d="M13.5 3.1c-.5 0-1-.1-1.5-.1s-1 .1-1.5.1"/><path d="M19.3 6.8a10.45 10.45 0 0 0-2.1-2.1"/><path d="M20.9 13.5c.1-.5.1-1 .1-1.5s-.1-1-.1-1.5"/><path d="M17.2 19.3a10.45 10.45 0 0 0 2.1-2.1"/><path d="M10.5 20.9c.5.1 1 .1 1.5.1s1-.1 1.5-.1"/><path d="M3.5 17.5 2 22l4.5-1.5"/><path d="M3.1 10.5c0 .5-.1 1-.1 1.5s.1 1 .1 1.5"/><path d="M6.8 4.7a10.45 10.45 0 0 0-2.1 2.1"/>',
    d: 'M13.5 3.1c-.5 0-1-.1-1.5-.1s-1 .1-1.5.1M19.3 6.8a10.45 10.45 0 0 0-2.1-2.1M20.9 13.5c.1-.5.1-1 .1-1.5s-.1-1-.1-1.5M17.2 19.3a10.45 10.45 0 0 0 2.1-2.1M10.5 20.9c.5.1 1 .1 1.5.1s1-.1 1.5-.1M3.5 17.5 2 22l4.5-1.5M3.1 10.5c0 .5-.1 1-.1 1.5s.1 1 .1 1.5M6.8 4.7a10.45 10.45 0 0 0-2.1 2.1',
  },
  x: { svg: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', d: `${stadium(18, 6, 6, 18)}${stadium(6, 6, 18, 18)}`, filled: true },
  'circle-dashed': {
    svg: '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/>',
    d: [dash(10.1, 2.182, 13.9, 2.182), dash(13.9, 21.818, 10.1, 21.818), dash(17.609, 3.721, 20.299, 6.421), dash(2.182, 13.9, 2.182, 10.1), dash(20.279, 17.609, 17.579, 20.299), dash(21.818, 10.1, 21.818, 13.9), dash(3.721, 6.391, 6.421, 3.701), dash(6.391, 20.279, 3.701, 17.579)].join(''),
    filled: true,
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
  // the context menu's item icons (lucide's markup as the live docs draw it, 2026-12-28), stroked
  copy: { svg: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>', d: 'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' },
  scissors: { svg: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>', d: 'M3 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8.12 8.12 12 12M20 4 8.12 15.88M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14.8 14.8 20 20' },
  'clipboard-paste': { svg: '<path d="M11 14h10"/><path d="M16 4h2a2 2 0 0 1 2 2v1.344"/><path d="m17 18 4-4-4-4"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"/><rect x="8" y="2" width="8" height="4" rx="1"/>', d: 'M11 14h10M16 4h2a2 2 0 0 1 2 2v1.344M17 18l4-4-4-4M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z' },
  trash: { svg: '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>', d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' },
  share: { svg: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>', d: 'M12 2v13M16 6l-4-4-4 4M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8' },
} as const
export type IconName = keyof typeof LUCIDE
export const ICON_CHOICES = ['none', 'bookmark', 'bold', 'italic', 'underline', 'app-window', 'code', 'home', 'search', 'settings'] as const

/** lucide's own <svg> around its markup, sized by the class the page gives it (size-4 is 16 px). */
export const svgOf = (name: IconName, cls: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${LUCIDE[name].svg}</svg>`

const px = (n: number) => ({ n, unit: 'px' as const })

/** The icon as a shape behind a button's label, `size` px square at `x`, `y` from the padding box. Hidden (a hidden node does not count for a `has` layer) when `name` is absent. */
/** How the shape is painted: the outline of a stroke is filled, any other icon is stroked. */
export const paint = (name: IconName): Record<string, string | { color: string; width: number }> => ('filled' in LUCIDE[name] ? { fill: 'currentColor' } : { fill: 'none', stroke: { color: 'currentColor', width: 2 } })

export const iconShape = (id: string, name: IconName | undefined, x: number, y: number, size = 16): Node => ({
  id,
  kind: 'shape',
  name: 'Icon',
  slot: {},
  placement: { mode: 'behind', x, y },
  props: { geometry: { type: 'path', d: LUCIDE[name ?? 'bold'].d, view: [24, 24] }, ...paint(name ?? 'bold'), label: name ?? 'icon' },
  style: { base: { width: px(size), height: px(size), ...(name ? {} : { hidden: true }) } },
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
