import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-16 against packages/base/gate/reference/shadcn*/sidebar-16.html and sidebar-16-collapsed.html. Pins as in exact-sidebar.ts's header comment.
sidebarSuite('rhea', 'sidebar-16', { trigger: ':first-child button[data-s-on="click:toggle:shown"]', cause: "the project rows' actions, which shadcn shows on hover only (gap sidebar-group-hover-reveal)", pins: {open: {1280: {light: 417, dark: 421}, 834: {light: 417, dark: 421}}} })
