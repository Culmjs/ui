import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

// new-york's sidebar-08 menus (the user's and a project's) against shadcn's DropdownMenuContent (exact-sidebar-menus.ts).
sidebarMenusSuite('new-york', 'shadcn.sidebar-08', 'sidebar-08', [{ label: 'user', ref: 'sidebar-08-user-menu', opener: 'aside button[commandfor$=".umenu"]' }, { label: 'project', ref: 'sidebar-08-project-menu', opener: 'aside button[commandfor$=".g1i0pm"]' }])
