import { pinTable, sliderSuite } from './exact-tick.ts'

// The track's filled part is a hard-stop gradient bound to the Value setting (primary up to the value); what is left is the thumb: core's thumb has a fixed 2 px brand ring where shadcn's has a 1 px border, a shadow and a ring on hover and focus (`slider-thumb`).
// The focus-visible cell of the first slider is not measured: shadcn's track is not focusable. The fill does not follow a drag and is right for min 0 and max 100 only (`slider-live-fill`).
sliderSuite('new-york', {
  gap: pinTable({
    'value 50': { 'rest': { light: 170, dark: 133 }, 'hover': { light: 303, dark: 303 } },
    'value 25': { 'rest': { light: 171, dark: 133 } },
    'value 100': { 'rest': { light: 172, dark: 128 } },
    'disabled': { 'rest': { light: 145, dark: 113 } },
  }),
  todos: [
    'gap slider-live-fill: the fill is a gradient the Value setting moves: it does not follow a drag, and it is right only for min 0 and max 100 (the stops are percentages of the track); core would need a css-only fill on a drawn range (a `fill` colour, written as ::-moz-range-progress and a thumb box-shadow)',
    'gap slider-thumb: core\'s thumb has a fixed 2 px brand ring where shadcn\'s has a 1 px border, a shadow and a ring on hover and focus; a range input has no vertical form and one thumb (gap range-input)',
    'gap outline-none: the focus layer writes no outline decl (the decl exists: gap outline-none, corrected); the browser outline is removed from both pages in the spec',
  ],
})
