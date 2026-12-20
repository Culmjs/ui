import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-01 against packages/base/gate/reference/shadcn-rhea/sidebar-01.html and sidebar-01-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834).
// The pins are the pixels over the noise floor that the kit does not draw as shadcn does, measured per width and scheme (CULM_PINS=1 prints them; a cell fails above pin + 10): the kit's icons are strokes of a path (gap shape-stroke-caps), the second line of the two-line buttons is placed by hand (gap sidebar-lg-text), the row actions are drawn at rest (gap sidebar-group-hover-reveal), the closed page's rail line (gap sidebar-rail-cursor).
sidebarSuite('rhea', 'sidebar-01', { pins: {open: {1280: {light: 285, dark: 974}, 834: {light: 285, dark: 974}, 390: {light: 36, dark: 36}}, collapsed: {1280: {light: 2735, dark: 2736}, 834: {light: 2735, dark: 2736}}} })
