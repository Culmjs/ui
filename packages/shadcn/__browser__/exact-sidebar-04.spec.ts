import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-04 against packages/base/gate/reference/shadcn/sidebar-04.html and sidebar-04-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-04', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 35, dark: 37}, 834: {light: 35, dark: 37}}, collapsed: {1280: {light: 2704, dark: 2704}, 834: {light: 2704, dark: 2704}}} })
