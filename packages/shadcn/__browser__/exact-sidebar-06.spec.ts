import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-06 against packages/base/gate/reference/shadcn/sidebar-06.html and sidebar-06-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-06', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 549, dark: 812}, 834: {light: 549, dark: 812}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
