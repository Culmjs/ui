import { badgeSuite } from './exact-s1.ts'

// Rhea's badge against packages/base/gate/reference/shadcn-rhea/badge.html.
badgeSuite('rhea', { todos: [
  "gap badge-focus-outline: the badge <a> keeps shadcn's browser focus outline in ring/50 (base rule `* { outline-ring/50 }`, no outline-none); a node has no outline decl (the focus cells are compared with the outline removed from both pages)",
] })
