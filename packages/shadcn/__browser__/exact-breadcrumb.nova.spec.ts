import { breadcrumbSuite } from './exact-s1.ts'

// Nova's breadcrumb against packages/base/gate/reference/shadcn-nova/breadcrumb.html.
breadcrumbSuite('nova', { todos: ["gap breadcrumb-focus-outline: shadcn's link keeps the browser's focus outline in ring/50 and a node has no outline decl: the focus cells are measured with the outline removed on both pages"] })
