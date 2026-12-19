import { pinTable, checkboxSuite } from './exact-tick.ts'

// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one, destructive/20
checkboxSuite('new-york', {
  gap: pinTable({
    'aria-invalid': { 'focus-visible': { dark: 224 } },
    'checked and aria-invalid': { 'focus-visible': { dark: 238 } },
  }),
  todos: [
    'gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
