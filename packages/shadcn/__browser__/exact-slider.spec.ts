import { pinTable, sliderSuite } from './exact-tick.ts'

// The cells are over the gate by the two gaps below, which grow with the track's width (the pins are the largest of the widths, at 1280 px): core draws no filled range, so the part of the track
// up to the thumb is the muted track where shadcn draws primary (`range-input`); and the thumb's border, shadow and ring are core's own (`slider-thumb`). The focus-visible cell of the first slider is not measured: shadcn's track is not focusable.
sliderSuite('new-york', {
  gap: pinTable({
    'value 50': { 'rest': { light: 3818, dark: 3772 }, 'hover': { light: 3926, dark: 3923 } },
    'value 25': { 'rest': { light: 1994, dark: 1948 } },
    'value 100': { 'rest': { light: 7468, dark: 7418 } },
    'disabled': { 'rest': { light: 3792, dark: 3751 } },
  }),
  todos: [
    'gap range-input: core draws a range input as a track and a thumb with no filled part, where shadcn draws a primary range from the start to the thumb',
    'gap slider-thumb: core\'s thumb has a fixed 2 px brand ring where shadcn\'s has a 1 px border, a shadow and a ring on hover and focus; a range input has no vertical form and one thumb',
    'gap outline-none: a node has no outline decl; the browser outline is removed from both pages in the spec',
  ],
})
