import { sidebarSuite } from './exact-sidebar.ts'

// rhea's sidebar-11 against the reference pages sidebar-11.html and sidebar-11-collapsed.html, open and collapsed, at 1280, 834 and 390 px (the collapsed cells at 1280 and 834). Pins as in exact-sidebar.ts's header comment.
sidebarSuite('rhea', 'sidebar-11', { pins: {open: {1280: {light: 201, dark: 213}, 834: {light: 201, dark: 213}}, collapsed: {1280: {light: 2703, dark: 2704}, 834: {light: 2703, dark: 2704}}} })
