import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

sidebarMenusSuite('rhea', 'shadcn.sidebar-09', 'sidebar-09', [{ label: 'user', ref: 'sidebar-09-user-menu', opener: 'aside button[commandfor$=".umenu"]' }])
