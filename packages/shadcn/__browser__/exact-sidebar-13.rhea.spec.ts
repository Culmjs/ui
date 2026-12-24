import { sidebar13Suite } from './exact-sidebar-13.ts'

// rhea's sidebar-13 against packages/base/gate/reference/shadcn-rhea/sidebar-13.html and sidebar-13-open.html (exact-sidebar-13.ts). Pins as in exact-sidebar.ts's header comment.
sidebar13Suite('rhea', { pins: {content: {1280: {light: 149, dark: 144}, 834: {light: 149, dark: 144}}, page: {1280: {light: 149, dark: 144}, 834: {light: 149, dark: 144}}} })
