import { tabsSuite } from './exact-n1.ts'

// shadcn.tabs in new-york against its reference page (packages/base/gate/reference/shadcn/tabs.html). Every cell is within the gate's 10 px (no pins: the icons cell drew the stroked app-window and code icons 22 and 20 px over until they became filled round-capped outlines).
tabsSuite('new-york', {
  todos: [
    'gap tabs-inactive-ring: only the first tab\'s focus ring is checked; the arrow keys that move focus between tabs are task 1.35, not in this pack',
    'gap tabs-demo-card-panels: shadcn\'s tabs-demo panels are Cards holding a form; the kit\'s panel is a text',
    'gap tabs-disabled: shadcn\'s tabs-example disables one tab (`<TabsTrigger disabled>`: half opaque, no click); core\'s tabs runtime has no per-tab disabled and a tab here has no disabled attribute (gap disabled-attribute), so the kit has no disabled tab',
    'gap tabs-attribute-names: Radix writes data-state, Base UI data-active; Culm writes aria-selected and a roving tabindex for both',
  ],
})
