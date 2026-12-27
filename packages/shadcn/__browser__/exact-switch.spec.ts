import { pinTable, switchSuite } from './exact-tick.ts'

// The rest cells are exact in light; what remains is the focus-visible edge, drawn as an outline (switch-focus-edge) and, in dark, the checked thumb's colour (switch-thumb-dark, dark-after-state). The pins are the largest over the widths and runs; the numbers do not move with the width.
// The aria-invalid light cells are 1 px over what they were with a `background` thumb (new-york focus 54, nova 73 and 149): the near-white literal `#fffffff9` of the unchecked thumb (switch-thumb-dark).
switchSuite('new-york', {
  gap: pinTable({
    'unchecked': { 'focus-visible': { light: 57, dark: 295 }, 'rest': { dark: 313 }, 'hover': { dark: 313 } },
    'checked': { 'focus-visible': { light: 91, dark: 290 }, 'rest': { dark: 218 }, 'hover': { dark: 218 } },
    'disabled': { 'rest': { dark: 271 } },
    'aria-invalid': { 'focus-visible': { light: 55, dark: 329 }, 'rest': { dark: 334 }, 'hover': { dark: 334 } },
    'size sm': { 'focus-visible': { light: 46, dark: 181 }, 'rest': { dark: 187 }, 'hover': { dark: 187 } },
    'size sm checked': { 'focus-visible': { light: 72, dark: 174 }, 'rest': { dark: 120 }, 'hover': { dark: 120 } },
  }),
  todos: [
    'gap switch-label-size: the exact cells blank the label, so they cannot see it: the row is 16 px (core\'s 1.15em track is 18.4 px only at a 16 px row, and a field takes no fractional height) where shadcn\'s Label is text-sm, 14 px',
    'gap switch-focus-edge: shadcn\'s focus-visible track has a 1 px `border-ring` edge in the border\'s place (border-transparent turns ring-coloured). A border drawn on focus would move the thumb (core\'s 1 px padding comes on top of it), so the kit draws the edge as an inset outline (`focus.outline` 1 px, offset -1): it lands one pixel inside the border-box edge, where shadcn\'s edge is on it, so the focus cells stay about 46 to 91 px over in light (New York 57 unchecked, 91 checked, 54 invalid, 46 sm, 72 sm checked) and the thumb does not move. Nova\'s invalid focus keeps its destructive 1 px border, and core refuses to take the ring outline off ("none", a transparent colour and a width of 0 are all refused: a focus layer needs a mark), so the outline turns destructive there and draws one pixel inside the border where shadcn draws none: 149 px over; its invalid cell at rest also has the thumb 2 px in (73 px over: the destructive border is drawn and core\'s padding comes on top)',
    'gap switch-thumb-dark: Shadcn\'s dark checked thumb is `primary-foreground`; the kit has `background` (a few levels in the neutral bases, a lot in the 17 colour looks, whose `primary-foreground` is a light tint). The unchecked thumb is one near-white literal (`#fffffff9`), shadcn\'s in both schemes. A `dark` layer on the thumb\'s `mark` would repaint the unchecked thumb too, because core writes `checked` before `dark` at the same weight and has no checked layer that holds a dark value. Needs core: a checked layer written after `dark` (or `darkChecked`).',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
