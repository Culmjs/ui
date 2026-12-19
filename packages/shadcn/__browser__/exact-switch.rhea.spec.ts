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
    'gap switch-thumb-inset: core\'s tick track has `padding: 1px` and a 1 px border, so the thumb sits 2 px from the track\'s edge where shadcn\'s sits 1 px (rhea\'s `border-2` leaves it 2 px as well, but the track is 1 px wider each side)',
    'gap switch-border: rhea\'s track has `border-2` and its thumb `shadow-sm`; core draws a 1 px border (a width is not a number the kit can set) and a mark has no shadow',
    'gap dark-after-state: rhea\'s dark thumb colours (dark:data-unchecked:bg-foreground, dark:data-checked:bg-primary-foreground) are dark layers that core writes after the checked layer: the dark thumb is background in both states',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
