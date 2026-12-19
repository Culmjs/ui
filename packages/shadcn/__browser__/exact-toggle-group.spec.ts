import { toggleGroupSuite, pinsOf } from './exact-n1.ts'

// shadcn.toggle-group in new-york against its reference page (packages/base/gate/reference/shadcn/toggle-group.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
toggleGroupSuite('new-york', {
  gap: pinsOf({ 'outline joined': { rest: { light: 18, dark: 20 }, hover: { light: 18, dark: 18 }, 'focus-visible': { light: 24, dark: 26 } }, 'outline sm spaced': { 'focus-visible': { light: 12, dark: 0 } } }),
  todos: [
    'gap icon-caps (toggle-group): the italic and underline icons are filled outlines of round-capped strokes; their antialiased edges differ by a few pixels from the stroked svg',
    'gap toggle-group-deselect: type single lets a pressed item be pressed again to turn it off; the kit\'s single look keeps the choice',
    'gap toggle-group-vertical: orientation vertical is not a look of the kit\'s group',
    'gap toggle-group-item-label: an item holds an icon or a label, not both',
    'gap toggle-group-font-weight-selector: shadcn\'s toggle-group-font-weight-selector demo is a group of three text items with a font-weight style each; the kit\'s items have the one weight',
  ],
})
