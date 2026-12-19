import { sidebarSuite } from './exact-sidebar.ts'

// nova's variants of the sidebar (floating, inset, collapsible none, side right) against reference/.../sidebar-<variant>[-collapsed].html at 1280, 834 and 390 px: the docs' demo with the variant's props. Pins as in exact-sidebar.ts's header comment.
const V = 'shadcn.sidebar'
sidebarSuite('nova', 'sidebar-floating', { block: V, look: 'floating-offcanvas', pins: {open: {1280: {light: 185, dark: 197}, 834: {light: 185, dark: 197}, 390: {light: 135, dark: 134}}, collapsed: {1280: {light: 2835, dark: 2834}, 834: {light: 2835, dark: 2834}}} })
sidebarSuite('nova', 'sidebar-inset', { block: V, look: 'inset-offcanvas', pins: {open: {1280: {light: 185, dark: 184}, 834: {light: 185, dark: 184}, 390: {light: 135, dark: 134}}, collapsed: {1280: {light: 220445, dark: 219672}, 834: {light: 220445, dark: 219672}}} })
sidebarSuite('nova', 'sidebar-none', { block: V, look: 'sidebar-none', noCollapsed: true, pins: {open: {1280: {light: 185, dark: 184}, 834: {light: 185, dark: 184}, 390: {light: 230516, dark: 230512}}} })
sidebarSuite('nova', 'sidebar-right', { block: V, look: 'right', pins: {open: {1280: {light: 185, dark: 184}, 834: {light: 185, dark: 184}, 390: {light: 135, dark: 134}}, collapsed: {1280: {light: 135, dark: 134}, 834: {light: 135, dark: 134}}} })
