import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-14 against packages/base/gate/reference/shadcn/sidebar-14.html and sidebar-14-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-14', { pins: {} })
