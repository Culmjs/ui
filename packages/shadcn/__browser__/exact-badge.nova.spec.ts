import { badgeSuite } from './exact-s1.ts'

// Nova's badge against packages/base/gate/reference/shadcn-nova/badge.html.
badgeSuite('nova', { todos: [
  "gap badge-focus-outline: the badge <a> keeps shadcn's browser focus outline in ring/50 (base rule `* { outline-ring/50 }`, no outline-none); the focus layer writes no outline decl (the decl exists: gap outline-none, corrected) (the focus cells are compared with the outline removed from both pages)",
] })
