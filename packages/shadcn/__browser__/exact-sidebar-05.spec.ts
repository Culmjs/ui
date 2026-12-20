import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-05 against packages/base/gate/reference/shadcn/sidebar-05.html and sidebar-05-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-05', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 629, dark: 1293}, 834: {light: 629, dark: 1293}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
