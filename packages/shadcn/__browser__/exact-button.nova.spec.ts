import { buttonSuite } from './exact-style.ts'

// Nova's button against packages/base/gate/reference/shadcn-nova/button.html (the live site's numbers, SOURCE.md).
// Every Nova button has `border border-transparent bg-clip-padding`: core draws both (`border` and `bgClip: 'padding'`, 1.36), so every cell is exact.
buttonSuite('nova', {
  defaultHeight: 32,
  keepOutline: true,
  todos: ['gap has-[>svg] (nova): a button holding an icon and a label has pl-2 and pr-2 (has-data-[icon=inline-start] and has-data-[icon=inline-end]) and a 16 px icon with its own margin: not drawn or measured (New York records the same gap)', 'gap style-font: nova names Geist, and the gate draws both pages in the system stack, so the text widths are not the live site\'s'],
})
