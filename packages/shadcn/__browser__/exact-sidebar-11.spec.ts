import { sidebarSuite } from './exact-sidebar.ts'

// new-york's sidebar-11 against the reference pages sidebar-11.html and sidebar-11-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('new-york', 'sidebar-11', { pins: {open: {1280: {light: 134, dark: 146}, 834: {light: 134, dark: 146}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
