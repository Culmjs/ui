import { sidebar13Suite } from './exact-sidebar-13.ts'

// new-york's sidebar-13 against packages/base/gate/reference/shadcn/sidebar-13.html and sidebar-13-open.html (exact-sidebar-13.ts). Pins as in exact-sidebar.ts's header comment.
sidebar13Suite('new-york', { cause: 'the dark scrollbar of the content column (gap sidebar-dark-scrollbar): with scrollbars hidden on both pages the dark cell falls from 6,379 to 139 (New York)', pins: {content: {1280: {light: 144, dark: 6379}, 834: {light: 144, dark: 6379}, 390: {light: 0, dark: 6240}}, page: {1280: {light: 144, dark: 6379}, 834: {light: 144, dark: 6379}, 390: {light: 0, dark: 6240}}} })
