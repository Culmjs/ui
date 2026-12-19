import { toggleSuite, pinsOf } from './exact-n1.ts'

// shadcn.toggle in new-york against its reference page (packages/base/gate/reference/shadcn/toggle.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
toggleSuite('new-york', {
  gap: pinsOf({}),
  todos: [
    'gap toggle-pressed: Culm writes aria-expanded on a toggle, shadcn aria-pressed (data-state on Radix)',
    'gap disabled-attribute: a disabled toggle is half opaque and has no trigger; it has no disabled attribute',
    'gap toggle-icon-fill: a pressed toggle cannot fill its icon (a shape cannot read the button\'s state for its fill)',
  ],
})
