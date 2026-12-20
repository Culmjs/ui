import { pinTable, checkboxSuite } from './exact-tick.ts'

// dark:aria-invalid:ring-destructive/40 is a focus-only ring (SOURCE.md, Gaps: dark-after-state): the dark focus ring here is the light one, destructive/20
checkboxSuite('new-york', {
  gap: pinTable({
    'aria-invalid': { 'focus-visible': { dark: 224 } },
    'checked and aria-invalid': { 'focus-visible': { dark: 238 } },
  }),
  todos: [
    'gap checkbox-transition-shadow: shadcn\'s checkbox is `transition-shadow`, so only the focus ring eases and the fill and border change at once; core\'s `transition.what` takes none of its own for a shadow, so the kit writes `all` 150 ms and the fill fades (style-opening.spec.ts asserts the fade)',
    'gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
