import { pinTable, switchSuite } from './exact-tick.ts'

// As nova's, plus rhea's border-2 and the thumb's shadow-sm.
switchSuite('rhea', {
  gap: pinTable({
    'unchecked': { 'rest': { light: 99, dark: 32 }, 'hover': { light: 99, dark: 32 }, 'focus-visible': { light: 191, dark: 144 } },
    'checked': { 'rest': { light: 91, dark: 332 }, 'hover': { light: 91, dark: 332 }, 'focus-visible': { light: 93, dark: 332 } },
    'disabled': { 'rest': { light: 53 } },
    'aria-invalid': { 'rest': { light: 198, dark: 140 }, 'hover': { light: 198, dark: 140 }, 'focus-visible': { light: 198, dark: 140 } },
    'size sm': { 'rest': { light: 70, dark: 29 }, 'hover': { light: 70, dark: 29 }, 'focus-visible': { light: 137, dark: 122 } },
    'size sm checked': { 'rest': { light: 65, dark: 211 }, 'hover': { light: 65, dark: 211 }, 'focus-visible': { light: 62, dark: 210 } },
  }),
  todos: [
    'gap switch-label-size: the exact cells blank the label, so they cannot see it: the row is 16 px (core\'s 1.15em track is 18.4 px only at a 16 px row, and a field takes no fractional height) where shadcn\'s Label is text-sm, 14 px',
    'gap switch-border: rhea\'s thumb has `shadow-sm`, which a mark cannot take; and the track\'s `border-2` is core\'s 1 px border plus its 1 px padding (core adds the padding on top of any border, so a `borderWidth: 2` would inset the thumb 3 px): the thumb\'s inset is right (2 px)',
    'gap switch-thumb-dark: Shadcn\'s dark checked thumb is `primary-foreground`; the kit has `background` (a few levels in the neutral bases, a lot in the 17 colour looks, whose `primary-foreground` is a light tint). The unchecked thumb is one near-white literal (`#fffffff9`), shadcn\'s in both schemes. A `dark` layer on the thumb\'s `mark` would repaint the unchecked thumb too, because core writes `checked` before `dark` at the same weight and has no checked layer that holds a dark value. Needs core: a checked layer written after `dark` (or `darkChecked`).',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
