import { toggleGroupSuite, pinsOf } from './exact-n1.ts'

// shadcn.toggle-group in new-york against its reference page (packages/base/gate/reference/shadcn/toggle-group.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
toggleGroupSuite('new-york', {
  gap: pinsOf({ 'outline joined': { rest: { light: 18, dark: 20 }, hover: { light: 18, dark: 18 }, 'focus-visible': { light: 24, dark: 26 } }, 'outline sm spaced': { 'focus-visible': { light: 12, dark: 0 } } }),
  todos: [
    'gap shape-stroke-caps (toggle-group): the italic and underline icons are filled outlines of round-capped strokes; their antialiased edges differ by a few pixels from the stroked svg',
    'gap toggle-group-deselect: type single lets a pressed item be pressed again to turn it off; the kit\'s single look keeps the choice',
    'gap toggle-group-font-weight-selector: the weights look has three outline, large items two apart, each with its own font weight; shadcn\'s demo draws four 64 px squares holding two lines (Aa at 24 px and the weight\'s name at 12 px), in a Field with a label and a description: a button holds one line in one size, and a group cannot sit in a Field with them. Proven by __tests__/toggle-tabs.spec.ts, not against a page',
    'gap toggle-transition-property (toggle-group): new-york\'s toggle cva is `transition-[color,box-shadow]`, so shadcn\'s group item changes its fill at once; Culm draws `transition: all`, so the fill eases over 150 ms (as the toggle\'s todo of the same name)',
  ],
})
