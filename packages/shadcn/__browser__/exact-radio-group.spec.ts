import { pinTable, radioSuite } from './exact-tick.ts'

// The dot: shadcn draws an svg circle (CircleIcon, 7.33 px, anti-aliased disc of about 7.2 px). Chrome paints a css box's background at a pixel-snapped size, so the kit's dot is about 8 px, with edges anti-aliased by its border-radius (a disc of about 8.1 px):
// the dot's ring is the only part that differs. The pin is the floor: sizes 8, 7.5 and 7.33 all read 34 (7 reads 35), the same in every run and at every width. The dark focus-visible cells of the invalid radios are the dark-after-state gap.
radioSuite('new-york', {
  gap: pinTable({
    'checked': { 'rest': { light: 34, dark: 36 }, 'hover': { light: 34, dark: 36 }, 'focus-visible': { light: 34, dark: 36 } },
    'aria-invalid': { 'focus-visible': { dark: 232 } },
    'checked and aria-invalid': { 'rest': { light: 34, dark: 37 }, 'hover': { light: 34, dark: 37 }, 'focus-visible': { light: 34, dark: 268 } },
    'the group': { 'rest': { light: 34, dark: 36 } },
  }),
  todos: [
    'gap radio-dot-snap: shadcn\'s dot is an svg circle of 7.33 px, anti-aliased; core draws it as a css box whose size Chrome snaps to whole pixels (about 8 px, anti-aliased by its radius, against the svg disc\'s 7.2): the ring of the dot differs (34 to 37 px over)',
    'gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
