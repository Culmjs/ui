import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

sidebarMenusSuite('new-york', 'shadcn.sidebar-02', 'sidebar-02', [{ label: 'version', ref: 'sidebar-01-version-menu', opener: 'aside button[commandfor$=".vmenu"]' }])
