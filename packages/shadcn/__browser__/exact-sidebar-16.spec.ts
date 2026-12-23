import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-16 against packages/base/gate/reference/shadcn*/sidebar-16.html and sidebar-16-collapsed.html. Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-16', { trigger: ':first-child button[data-s-on="click:toggle:shown"]', cause: "the project rows' actions, which shadcn shows on hover only (gap sidebar-group-hover-reveal; hiding them drops each pin by about 108), and anti-aliasing of the shapes in the icon and chevron columns (gap shape-stroke-caps; new-york: all but 10 to 24 px of the pin are inside x 16-31 and 227-238)", pins: {open: {1280: {light: 416, dark: 452}, 834: {light: 416, dark: 452}}} })
