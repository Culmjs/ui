import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-06 against packages/base/gate/reference/shadcn-rhea/sidebar-06.html and sidebar-06-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment. The dark open cell is rhea's card shadow under the newsletter card (with the svgs transparent it reads 203 px, and 0 with box-shadows off on both pages).
sidebarSuite('rhea', 'sidebar-06', { cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', pins: {open: {1280: {light: 26, dark: 229}, 834: {light: 26, dark: 229}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
