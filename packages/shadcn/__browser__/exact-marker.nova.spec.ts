import { MARKER_GAP, markerSuite } from './exact-style.ts'

// Nova's marker against packages/base/gate/reference/shadcn-nova/marker.html. The classes are New York's, so the cells are New York's too.
markerSuite('nova', {
  gap: MARKER_GAP,
  todos: [
    'gap tap-floor: the marker as an <a> is 20 px tall, under the 24 px floor of a tap-target allow, so culm check reports it (SOURCE.md Gaps)',
    "gap marker-focus-outline: shadcn's marker <a> keeps its focus outline in ring/50 (no outline-none); Culm's <a> draws the browser default colour and the focus layer writes no outline decl (the decl exists: gap outline-none, corrected). Pixels over, light/dark: 1280 px 5032/7556, 834 px 3248/4880, 390 px 1472/2216 (the same in nova, as in New York: pinned in MARKER_GAP)",
    'gap style-font: nova names Geist, and the gate draws both pages in the system stack, so the text widths are not the live site\'s',
  ],
})
