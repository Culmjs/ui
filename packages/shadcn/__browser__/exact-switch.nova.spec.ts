import { pinTable, switchSuite } from './exact-tick.ts'

// As new-york's (the inset and the dark thumb), plus the invalid cell's ring and the Nova track.
switchSuite('nova', {
  gap: pinTable({
    'unchecked': { 'rest': { light: 70, dark: 499 }, 'hover': { light: 70, dark: 499 }, 'focus-visible': { light: 72, dark: 433 } },
    'checked': { 'rest': { light: 84, dark: 239 }, 'hover': { light: 84, dark: 239 }, 'focus-visible': { light: 84, dark: 239 } },
    'disabled': { 'rest': { light: 58, dark: 474 } },
    'aria-invalid': { 'rest': { light: 73, dark: 504 }, 'hover': { light: 73, dark: 504 }, 'focus-visible': { light: 73, dark: 511 } },
    'size sm': { 'rest': { light: 49, dark: 292 }, 'hover': { light: 49, dark: 292 }, 'focus-visible': { light: 49, dark: 240 } },
    'size sm checked': { 'rest': { light: 56, dark: 136 }, 'hover': { light: 56, dark: 136 }, 'focus-visible': { light: 56, dark: 136 } },
  }),
  todos: [
    'gap switch-thumb-inset: core\'s tick track has `padding: 1px` and a 1 px border, so the thumb sits 2 px from the track\'s edge where shadcn\'s sits 1 px (the thumb is 1 px off at both ends)',
    'gap dark-after-state: dark:data-[state=unchecked]:bg-foreground (the thumb) and dark:bg-input/80 (the track) are dark layers that core writes after the checked layer, so they would also show when checked: the dark unchecked thumb is background where shadcn\'s is foreground',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
