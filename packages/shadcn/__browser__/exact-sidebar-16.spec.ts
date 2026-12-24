import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-16 against packages/base/gate/reference/shadcn*/sidebar-16.html and sidebar-16-collapsed.html. Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-16', { trigger: ':first-child button[data-s-on="click:toggle:shown"]', cause: "anti-aliasing of the shapes in the icon and chevron columns (gap shape-stroke-caps): with the svgs, avatar and trigger transparent on both pages every cell reads 1 px", pins: {open: {1280: {light: 308, dark: 344}, 834: {light: 308, dark: 344}}} })
