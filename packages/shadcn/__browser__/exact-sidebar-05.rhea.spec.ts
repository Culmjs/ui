import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-05 against packages/base/gate/reference/shadcn-rhea/sidebar-05.html and sidebar-05-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('rhea', 'sidebar-05', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 785, dark: 1458}, 834: {light: 785, dark: 1458}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
