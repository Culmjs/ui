import { buttonSuite, pinsOf } from './exact-style.ts'

// Nova's button against packages/base/gate/reference/shadcn-nova/button.html (the live site's numbers, SOURCE.md).
// Every Nova button has `border border-transparent bg-clip-padding`: the fill stops inside a 1 px border. Core cannot clip a fill, so the block insets the box and draws the border beside it (src/styles/button.ts).
// That is exact on straight edges. On the rounded corners the antialiased pixels differ by 2 to 20 levels, in 11 to 108 pixels per cell where the limit is 10 (SOURCE.md, gap bg-clip-padding).
// The cells of that gap are PINNED, not dropped: each is measured against the count below (pixels over the limit, the same at 1280, 834 and 390 but for the outline hover in light: 49, 53 at 834), and fails above max(10, pin + 10).
// A regression in a gap cell fails; a cell that gets better than its pin is not noticed, so lower a pin when the gap narrows. `CULM_PINS=1` prints the measured counts.
buttonSuite('nova', {
  defaultHeight: 32,
  wrap: true,
  keepOutline: true,
  gap: pinsOf({
    default: { 'focus-visible': { light: 42, dark: 48 } },
    secondary: { 'focus-visible': { light: 44, dark: 49 } },
    outline: { rest: { light: 48, dark: 18 }, hover: { light: 53, dark: 11 }, 'focus-visible': { light: 43, dark: 87 } },
    ghost: { 'focus-visible': { light: 106, dark: 108 } },
    destructive: { 'focus-visible': { light: 81, dark: 83 } },
    link: { 'focus-visible': { light: 106, dark: 108 } },
  }),
  todos: ['gap bg-clip-padding: the corners of the 1 px border (every variant on focus; the outline variant at rest and on hover) differ from shadcn by a few levels in 11 to 108 pixels, over the limit of 10; the cells are pinned above, not dropped', 'gap has-[>svg] (nova): a button holding an icon and a label has pl-2 and pr-2 (has-data-[icon=inline-start] and has-data-[icon=inline-end]) and a 16 px icon with its own margin: not drawn or measured (New York records the same gap)', 'gap style-font: nova names Geist, and the gate draws both pages in the system stack, so the text widths are not the live site\'s'],
})
