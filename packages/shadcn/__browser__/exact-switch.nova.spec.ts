import { pinTable, switchSuite } from './exact-tick.ts'

// As new-york's (the focus edge and the dark thumb), plus the invalid cell's ring (which draws the 1 px border) and the Nova track.
switchSuite('nova', {
  gap: pinTable({
    'unchecked': { 'focus-visible': { light: 120, dark: 514 }, 'rest': { dark: 503 }, 'hover': { dark: 503 } },
    'checked': { 'focus-visible': { light: 129, dark: 328 }, 'rest': { dark: 218 }, 'hover': { dark: 218 } },
    'disabled': { 'rest': { dark: 479 } },
    'aria-invalid': { 'rest': { light: 73, dark: 504 }, 'hover': { light: 73, dark: 504 }, 'focus-visible': { light: 73, dark: 504 } },
    'size sm': { 'focus-visible': { light: 92, dark: 295 }, 'rest': { dark: 294 }, 'hover': { dark: 294 } },
    'size sm checked': { 'focus-visible': { light: 99, dark: 203 }, 'rest': { dark: 120 }, 'hover': { dark: 120 } },
  }),
  todos: [
    'gap switch-label-size: the exact cells blank the label, so they cannot see it: the row is 16 px (core\'s 1.15em track is 18.4 px only at a 16 px row, and a field takes no fractional height) where shadcn\'s Label is text-sm, 14 px',
    'gap switch-focus-edge: shadcn\'s focus-visible track has its 1 px `border-ring` edge (border-transparent turns ring-coloured); the kit draws no border (`borderWidth: 0`, so core\'s 1 px padding is shadcn\'s transparent 1 px border and the thumb sits where shadcn\'s does), so the edge is left out: a border drawn on focus only would move the thumb 1 px as focus arrives. The invalid cell draws its destructive 1 px border (shadcn\'s aria-invalid:border-destructive), and core\'s padding comes on top of it, so the thumb sits 2 px in there (73 px over) where shadcn\'s sits 1 px',
    'gap switch-thumb-dark: shadcn\'s dark unchecked thumb is `foreground` (dark:data-[state=unchecked]:bg-foreground) and its checked thumb `primary-foreground`; the kit has `background` for both (the checked thumb differs by a few levels in the neutral bases and by a lot in the 17 colour looks, whose primary-foreground is a light tint); a dark layer would also repaint the checked thumb (dark-after-state) and the palette is at its 32 cap, so no slot can carry the unchecked thumb\'s own pair',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
