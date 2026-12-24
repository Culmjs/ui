import { sidebarSuite } from './exact-sidebar.ts'

// nova's sidebar-07 against packages/base/gate/reference/shadcn-nova/sidebar-07.html and sidebar-07-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834).
// The pins are the pixels over the noise floor that the kit does not draw as shadcn does, measured per width and scheme (CULM_PINS=1 prints them; a cell fails above pin + 10). Proved at 1280 px by making the causes transparent on both pages (2026-12-23): every svg, the avatar, the logo box, the trigger and the rail; every cell then reads 0 to 17 px. They are the anti-aliasing of core's shapes against shadcn's svg and css boxes (gap shape-stroke-caps) and, in the closed offcanvas pages, the rail's strip (exact-sidebar.ts, CAUSE_ABOVE).
sidebarSuite('nova', 'sidebar-07', { pins: {open: {1280: {light: 272, dark: 270}, 834: {light: 272, dark: 270}}, collapsed: {1280: {light: 104, dark: 102}, 834: {light: 104, dark: 102}}} })
