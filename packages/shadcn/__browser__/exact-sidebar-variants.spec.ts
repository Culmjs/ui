import { sidebarSuite } from './exact-sidebar.ts'

// new-york's variants of the sidebar (floating, inset, collapsible none, side right) against reference/.../sidebar-<variant>[-collapsed].html at 1280, 834 and 390 px: the docs' demo with the variant's props. Pins as in exact-sidebar.ts's header comment.
const V = 'shadcn.sidebar'
sidebarSuite('new-york', 'sidebar-floating', { block: V, look: 'floating-offcanvas', pins: {open: {1280: {light: 55, dark: 54}, 834: {light: 55, dark: 54}}, collapsed: {1280: {light: 2704, dark: 2704}, 834: {light: 2704, dark: 2704}}} })
sidebarSuite('new-york', 'sidebar-inset', { block: V, look: 'inset-offcanvas', pins: {open: {1280: {light: 54, dark: 54}, 834: {light: 54, dark: 54}}, collapsed: {1280: {light: 220445, dark: 219672}, 834: {light: 220445, dark: 219672}}} })
sidebarSuite('new-york', 'sidebar-none', { block: V, look: 'sidebar-none', noCollapsed: true, pins: {open: {1280: {light: 54, dark: 54}, 834: {light: 54, dark: 54}, 390: {light: 230516, dark: 230512}}} })
sidebarSuite('new-york', 'sidebar-right', { block: V, look: 'right', pins: {open: {1280: {light: 54, dark: 54}, 834: {light: 54, dark: 54}}} })
