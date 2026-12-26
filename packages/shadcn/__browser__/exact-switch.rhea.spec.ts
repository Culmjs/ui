import { pinTable, switchSuite } from './exact-tick.ts'

// As nova's, plus rhea's border-2 and the thumb's shadow-sm.
switchSuite('rhea', {
  gap: pinTable({
    'unchecked': { 'rest': { light: 103, dark: 246 }, 'hover': { light: 103, dark: 246 }, 'focus-visible': { light: 195, dark: 358 } },
    'checked': { 'rest': { light: 91, dark: 332 }, 'hover': { light: 91, dark: 332 }, 'focus-visible': { light: 93, dark: 332 } },
    'disabled': { 'rest': { light: 56, dark: 221 } },
    'aria-invalid': { 'rest': { light: 202, dark: 338 }, 'hover': { light: 202, dark: 338 }, 'focus-visible': { light: 202, dark: 350 } },
    'size sm': { 'rest': { light: 75, dark: 144 }, 'hover': { light: 75, dark: 144 }, 'focus-visible': { light: 142, dark: 237 } },
    'size sm checked': { 'rest': { light: 65, dark: 211 }, 'hover': { light: 65, dark: 211 }, 'focus-visible': { light: 62, dark: 210 } },
  }),
  todos: [
    'gap switch-label-size: the exact cells blank the label, so they cannot see it: the row is 16 px (core\'s 1.15em track is 18.4 px only at a 16 px row, and a field takes no fractional height) where shadcn\'s Label is text-sm, 14 px',
    'gap switch-border: rhea\'s thumb has `shadow-sm`, which a mark cannot take; and the track\'s `border-2` is core\'s 1 px border plus its 1 px padding (core adds the padding on top of any border, so a `borderWidth: 2` would inset the thumb 3 px): the thumb\'s inset is right (2 px)',
    'gap switch-thumb-dark: shadcn\'s dark unchecked thumb is `foreground` (dark:data-[state=unchecked]:bg-foreground) and its checked thumb `primary-foreground`; the kit has `background` for both (the checked thumb differs by a few levels in the neutral bases and by a lot in the 17 colour looks, whose primary-foreground is a light tint); the palette has the slot now, but a dark layer on the thumb also repaints the checked one, because core writes `checked` before `dark` and has no checked layer that holds a dark value',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
