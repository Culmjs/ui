import { tabsSuite, pinsOf } from './exact-n1.ts'

// shadcn.tabs in new-york against its reference page (packages/base/gate/reference/shadcn/tabs.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
tabsSuite('new-york', {
  gap: pinsOf({ icons: { rest: { light: 22, dark: 20 } } }),
  todos: [
    'gap icon-caps (tabs): a stroked lucide icon (app-window, code, ...) has butt caps and miter joins in Culm (a shape has no cap setting), shadcn\'s round caps and joins: a few antialiased pixels differ',
    'gap tabs-inactive-ring: only the first tab\'s focus ring is checked; the arrow keys that move focus between tabs are task 1.35, not in this pack',
    'gap tabs-demo-card-panels: shadcn\'s tabs-demo panels are Cards holding a form; the kit\'s panel is a text',
    'gap tabs-attribute-names: Radix writes data-state, Base UI data-active; Culm writes aria-selected and a roving tabindex for both',
  ],
})
