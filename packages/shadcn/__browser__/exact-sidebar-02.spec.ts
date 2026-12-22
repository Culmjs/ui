import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-02 against packages/base/gate/reference/shadcn/sidebar-02.html and sidebar-02-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). The page is taller than the window (24 rows): the viewport is 1700 px.
// Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-02', { height: 1700, cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 112, dark: 110}, 834: {light: 112, dark: 110}}, collapsed: {1280: {light: 5103, dark: 5104}, 834: {light: 5103, dark: 5104}}} })
