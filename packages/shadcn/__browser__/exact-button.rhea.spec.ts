import { buttonSuite } from './exact-style.ts'

// Rhea's button against packages/base/gate/reference/shadcn-rhea/button.html (the numbers are the style's css, SOURCE.md: the live site is read for nova only).
// Built the way Nova's is (`border border-transparent bg-clip-padding`, drawn by core's `border` and `bgClip`), with a bigger corner (18 px).
buttonSuite('rhea', {
  defaultHeight: 32,
  keepOutline: true,
  todos: ['gap has-[>svg] (rhea): a button holding an icon and a label has pl-2.5 and pr-2.5 (has-data-[icon=inline-start] and has-data-[icon=inline-end]) and a 16 px icon with its own margin: not drawn or measured (New York records the same gap)', 'gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site\'s'],
})
