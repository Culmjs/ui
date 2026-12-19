import { pinTable, radioSuite } from './exact-tick.ts'

// The dot: shadcn draws an svg circle (CircleIcon, 7.33 px, anti-aliased); a css box is snapped to whole pixels, so the dot's ring is the only part that differs (a probe of the checked cell at 1280 px light: the reference dot's edge pixels are 192/59 grey
// where the kit's are solid, 8 px wide) and the pin does not move with the dot's size (7.33 and 8 both read 34). The dark focus-visible cells of the invalid radios are the dark-after-state gap.
radioSuite('new-york', {
  gap: pinTable({
    'checked': { 'rest': { light: 34, dark: 36 }, 'hover': { light: 34, dark: 36 }, 'focus-visible': { light: 34, dark: 36 } },
    'aria-invalid': { 'focus-visible': { dark: 232 } },
    'checked and aria-invalid': { 'rest': { light: 34, dark: 37 }, 'hover': { light: 34, dark: 37 }, 'focus-visible': { light: 34, dark: 268 } },
    'the group': { 'rest': { light: 34, dark: 36 } },
  }),
  todos: [
    'gap radio-dot-snap: shadcn\'s dot is an svg circle of 7.33 px, anti-aliased; core draws it as a css box, which Chrome snaps to whole pixels: the ring of the dot differs (34 to 37 px over)',
    'gap dark-after-state: dark:aria-invalid:ring-destructive/40 is the focus ring in dark; core writes the dark layer after the focus layer, so it would show at rest',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
