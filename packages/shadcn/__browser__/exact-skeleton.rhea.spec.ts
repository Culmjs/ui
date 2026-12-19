import { skeletonSuite } from './exact-style.ts'

// Rhea's skeleton against packages/base/gate/reference/shadcn-rhea/skeleton.html.
skeletonSuite('rhea', {
  todos: ["gap loops-reduced-motion: under prefers-reduced-motion: reduce core draws the skeleton still (every `animate` loop is written inside a no-preference query), where shadcn's animate-pulse keeps running (no motion-reduce variant; the same classes in shadcn's own blocks do not either). Culm is the quieter of the two"],
})
