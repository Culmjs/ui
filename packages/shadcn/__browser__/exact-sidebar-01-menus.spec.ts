import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

sidebarMenusSuite('new-york', 'shadcn.sidebar-01', 'sidebar-01', [{ label: 'version', ref: 'sidebar-01-version-menu', opener: 'aside button[commandfor$=".vmenu"]' }])
