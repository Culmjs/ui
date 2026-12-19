import { breadcrumbSuite } from './exact-s1.ts'

// Rhea's breadcrumb against packages/base/gate/reference/shadcn-rhea/breadcrumb.html.
breadcrumbSuite('rhea', { todos: ["gap breadcrumb-focus-outline: shadcn's link keeps the browser's focus outline in ring/50 and a node has no outline decl: the focus cells are measured with the outline removed on both pages"] })
