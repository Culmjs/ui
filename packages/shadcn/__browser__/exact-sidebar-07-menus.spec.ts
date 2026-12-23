import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

// new-york's sidebar-07 menus (team, user, a project) against shadcn's DropdownMenuContent (exact-sidebar-menus.ts).
sidebarMenusSuite('new-york', 'shadcn.sidebar-07', 'sidebar-07', [{ label: 'team', ref: 'sidebar-07-team-menu', opener: 'aside button[commandfor$=".tmenu"]' }, { label: 'user', ref: 'sidebar-07-user-menu', opener: 'aside button[commandfor$=".umenu"]' }, { label: 'project', ref: 'sidebar-07-project-menu', opener: 'aside button[commandfor$=".g1i0pm"]' }])
