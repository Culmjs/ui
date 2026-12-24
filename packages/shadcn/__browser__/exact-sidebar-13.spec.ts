import { sidebar13Suite } from './exact-sidebar-13.ts'

// new-york's sidebar-13 against packages/base/gate/reference/shadcn/sidebar-13.html and sidebar-13-open.html (exact-sidebar-13.ts). Pins as in exact-sidebar.ts's header comment.
sidebar13Suite('new-york', { pins: {content: {1280: {light: 144, dark: 139}, 834: {light: 144, dark: 139}}, page: {1280: {light: 144, dark: 139}, 834: {light: 144, dark: 139}}} })
