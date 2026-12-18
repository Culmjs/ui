import { buttonSuite, pinsOf } from './exact-style.ts'

// Rhea's button against packages/base/gate/reference/shadcn-rhea/button.html (the numbers are the style's css, SOURCE.md: the live site is read for nova only).
// Built the way Nova's is (an inset fill, the border beside it), so it has Nova's gap (SOURCE.md, gap bg-clip-padding), with a bigger corner (18 px) and so more pixels over.
// The cells of that gap are PINNED, not dropped (pixels over the limit, the same at 1280, 834 and 390): each fails above max(10, pin + 10). `CULM_PINS=1` prints the measured counts.
buttonSuite('rhea', {
  defaultHeight: 32,
  wrap: true,
  keepOutline: true,
  gap: pinsOf({
    default: { 'focus-visible': { light: 35, dark: 45 } },
    secondary: { 'focus-visible': { light: 43, dark: 52 } },
    outline: { rest: { light: 104, dark: 96 }, hover: { light: 91, dark: 12 }, 'focus-visible': { light: 38, dark: 151 } },
    ghost: { 'focus-visible': { light: 146, dark: 151 } },
    destructive: { 'focus-visible': { light: 161, dark: 107 } },
    link: { 'focus-visible': { light: 146, dark: 151 } },
  }),
  todos: ['gap bg-clip-padding (rhea): the corners of the 1 px border (every variant on focus; the outline variant at rest and on hover) differ from shadcn by a few levels in 12 to 161 pixels, over the limit of 10; the cells are pinned above, not dropped', 'gap has-[>svg] (rhea): a button holding an icon and a label has pl-2.5 and pr-2.5 (has-data-[icon=inline-start] and has-data-[icon=inline-end]) and a 16 px icon with its own margin: not drawn or measured (New York records the same gap)', 'gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site\'s'],
})
