import { sidebarSuite } from './exact-sidebar.ts'

// new-york's variants of the sidebar (floating, inset, collapsible none, side right) against reference/.../sidebar-<variant>[-collapsed].html at 1280, 834 and 390 px: the docs' demo with the variant's props. Pins as in exact-sidebar.ts's header comment.
const V = 'shadcn.sidebar'
sidebarSuite('new-york', 'sidebar-floating', { block: V, look: 'floating-offcanvas', pins: {open: {1280: {light: 55, dark: 54}, 834: {light: 55, dark: 54}}, collapsed: {1280: {light: 2704, dark: 2704}, 834: {light: 2704, dark: 2704}}} })
sidebarSuite('new-york', 'sidebar-inset', { block: V, cause: 'the closed offcanvas page\'s rail strip (exact-sidebar.ts, CAUSE_ABOVE)', look: 'inset-offcanvas', pins: {open: {1280: {light: 54, dark: 54}, 834: {light: 54, dark: 54}}, collapsed: {1280: {light: 4432, dark: 2704}, 834: {light: 4432, dark: 2704}}} })
sidebarSuite('new-york', 'sidebar-none', { block: V, look: 'sidebar-none', noCollapsed: true, pins: {open: {1280: {light: 166, dark: 166}, 834: {light: 166, dark: 166}, 390: {light: 166, dark: 166}}} })
sidebarSuite('new-york', 'sidebar-right', { block: V, look: 'right', pins: {open: {1280: {light: 54, dark: 54}, 834: {light: 54, dark: 54}}} })
