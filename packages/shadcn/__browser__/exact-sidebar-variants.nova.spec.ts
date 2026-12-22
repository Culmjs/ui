import { sidebarSuite } from './exact-sidebar.ts'

// nova's variants of the sidebar (floating, inset, collapsible none, side right) against reference/.../sidebar-<variant>[-collapsed].html at 1280, 834 and 390 px: the docs' demo with the variant's props. Pins as in exact-sidebar.ts's header comment.
const V = 'shadcn.sidebar'
sidebarSuite('nova', 'sidebar-floating', { block: V, look: 'floating-offcanvas', pins: {open: {1280: {light: 68, dark: 83}, 834: {light: 68, dark: 83}}, collapsed: {1280: {light: 2704, dark: 2704}, 834: {light: 2704, dark: 2704}}} })
sidebarSuite('nova', 'sidebar-inset', { block: V, cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', look: 'inset-offcanvas', pins: {open: {1280: {light: 68, dark: 70}, 834: {light: 68, dark: 70}}, collapsed: {1280: {light: 4432, dark: 2704}, 834: {light: 4432, dark: 2704}}} })
sidebarSuite('nova', 'sidebar-none', { block: V, look: 'sidebar-none', noCollapsed: true, pins: {open: {1280: {light: 180, dark: 182}, 834: {light: 180, dark: 182}, 390: {light: 180, dark: 182}}} })
sidebarSuite('nova', 'sidebar-right', { block: V, look: 'right', pins: {open: {1280: {light: 68, dark: 70}, 834: {light: 68, dark: 70}}} })
