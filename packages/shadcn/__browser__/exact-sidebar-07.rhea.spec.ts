import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-07 against packages/base/gate/reference/shadcn-rhea/sidebar-07.html and sidebar-07-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834).
// The pins are the pixels over the noise floor that the kit does not draw as shadcn does, measured per width and scheme (CULM_PINS=1 prints them; a cell fails above pin + 10): the kit's icons are strokes of a path (gap shape-stroke-caps), the second line of the two-line buttons is placed by hand (gap sidebar-lg-text), the row actions are drawn at rest (gap sidebar-group-hover-reveal), the closed page's rail line (gap sidebar-rail-cursor).
sidebarSuite('rhea', 'sidebar-07', { pins: {open: {1280: {light: 1023, dark: 1038}, 834: {light: 1023, dark: 1038}, 390: {light: 147, dark: 146}}, collapsed: {1280: {light: 2195, dark: 2221}, 834: {light: 2195, dark: 2221}}} })
