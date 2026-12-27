import { markerSuite } from './exact-style.ts'

// Rhea's marker against packages/base/gate/reference/shadcn-rhea/marker.html. The classes are New York's, so the cells are New York's too.
markerSuite('rhea', {
  todos: [
    'gap tap-floor: the marker as an <a> is 20 px tall, under the 24 px floor of a tap-target allow, so culm check reports it (SOURCE.md Gaps)',
    'gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site\'s',
  ],
})
