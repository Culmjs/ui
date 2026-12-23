import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-09 against packages/base/gate/reference/shadcn*/sidebar-09.html and sidebar-09-collapsed.html. Pins as in exact-sidebar.ts's header comment.
// Causes, proved by masking the same rectangle on both pages at 1280 px (every cell then reads 0 to 9 px): the Unreads switch's thumb in dark (gap switch-thumb-dark; in rhea also its light shadow, gap switch-border), and the anti-aliasing of core's shapes (the logo box, the rail's icons, the avatar, the trigger) against shadcn's svg and css boxes.
sidebarSuite('rhea', 'sidebar-09', { pins: { open: {1280: {light: 384, dark: 600}, 834: {light: 384, dark: 600}}, collapsed: {1280: {light: 286, dark: 355}, 834: {light: 286, dark: 355}} } })
