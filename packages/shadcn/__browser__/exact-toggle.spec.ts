import { toggleSuite, pinsOf } from './exact-n1.ts'

// shadcn.toggle in new-york against its reference page (packages/base/gate/reference/shadcn/toggle.html). Pins: the pixels over measured when a gap was recorded, the largest of 3 runs (STYLES.md).
toggleSuite('new-york', {
  gap: pinsOf({ 'outline sm filled bookmark on': { rest: { light: 12, dark: 14 }, hover: { light: 12, dark: 14 }, 'focus-visible': { light: 12, dark: 14 } } }),
  todos: [
    'gap toggle-pressed: Culm writes aria-expanded on a toggle, shadcn aria-pressed (data-state on Radix)',
    'gap disabled-attribute: a disabled toggle is half opaque and has no trigger; it has no disabled attribute',
    'gap shape-stroke-caps (toggle): the pressed blue bookmark is the icon\'s path filled and stroked (a shape\'s stroke has butt caps and miter joins, lucide\'s round), so its edge pixels differ by a few from the svg\'s (12 px light, 14 dark, at rest, hover and focus)',
    'gap toggle-transition-property: new-york\'s toggle is `transition-[color,box-shadow]` (its fill changes at once), Culm draws `transition: all`, so the fill eases over 150 ms there (nova and rhea ease the fill too)',
  ],
})
