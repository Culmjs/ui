import { sidebarMenusSuite } from './exact-sidebar-menus.ts'

// new-york's sidebar-07 team menu against shadcn's DropdownMenuContent (exact-sidebar-menus.ts).
sidebarMenusSuite('new-york', 'shadcn.sidebar-07', 'sidebar-07', [{ label: 'team', ref: 'sidebar-07-team-menu', opener: 'aside button[commandfor$=".tmenu"]' }])
