import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-16 against packages/base/gate/reference/shadcn*/sidebar-16.html and sidebar-16-collapsed.html. Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-16', { trigger: ':first-child button[data-s-on="click:toggle:shown"]', cause: "the project rows' actions, which shadcn shows on hover only (gap sidebar-group-hover-reveal)", pins: {open: {1280: {light: 416, dark: 452}, 834: {light: 416, dark: 452}}} })
