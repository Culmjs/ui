import { toggleSuite, pinsOf } from './exact-n1.ts'

// shadcn.toggle in rhea against its reference page (packages/base/gate/reference/shadcn-rhea/toggle.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
toggleSuite('rhea', {
  gap: pinsOf({ 'outline sm filled bookmark on': { rest: { light: 12, dark: 12 }, hover: { light: 12, dark: 12 }, 'focus-visible': { light: 12, dark: 12 } } }),
  todos: [
    'gap toggle-pressed: Culm writes aria-expanded on a toggle, shadcn aria-pressed (data-state on Radix)',
    'gap disabled-attribute: a disabled toggle is half opaque and has no trigger; it has no disabled attribute',
    'gap shape-stroke-caps (toggle): the pressed bookmark is the icon\'s path filled and stroked (a shape\'s stroke has butt caps and miter joins, lucide\'s round), so its edge pixels differ by a few from the svg\'s (12 px at rest, hover and focus in rhea; 0 in nova)',
  ],
})
