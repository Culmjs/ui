import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-08 against packages/base/gate/reference/shadcn/sidebar-08.html and sidebar-08-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-08', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 361, dark: 392}, 834: {light: 361, dark: 392}}, collapsed: {1280: {light: 4432, dark: 2704}, 834: {light: 4432, dark: 2704}}} })
