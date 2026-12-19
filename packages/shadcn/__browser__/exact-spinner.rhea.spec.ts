import { spinnerSuite } from './exact-style.ts'

// Rhea's spinner against packages/base/gate/reference/shadcn-rhea/spinner.html.
spinnerSuite('rhea', {
  todos: ["gap loops-reduced-motion: under prefers-reduced-motion: reduce core draws the spinner still (every `animate` loop is written inside a no-preference query), where shadcn's animate-spin keeps running (no motion-reduce variant; the same classes in shadcn's own blocks do not either). Culm is the quieter of the two"],
})
