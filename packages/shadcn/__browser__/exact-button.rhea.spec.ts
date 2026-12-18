import { buttonSuite } from './exact-style.ts'

// Rhea's button against packages/base/gate/reference/shadcn-rhea/button.html (the numbers are the style's css, SOURCE.md: the live site is read for nova only).
// Built the way Nova's is (an inset fill, the border beside it), so it has Nova's gap (SOURCE.md, gap bg-clip-padding), with a bigger corner (18 px) and so more pixels over.
// Measured at 1280/834/390 alike: focus-visible, light and dark: default 35/45, secondary 43/52, outline 38/151, ghost 146/151, destructive 161/107, link 146/151.
// The outline variant's border at rest and on hover: light 104/91, dark 96/12.
buttonSuite('rhea', {
  defaultHeight: 32,
  wrap: true,
  keepOutline: true,
  gap: (variant, c) => c.state === 'focus-visible' || variant === 'outline',
  todos: ['gap bg-clip-padding (rhea): the corners of the 1 px border (every variant on focus; the outline variant at rest and on hover) differ from shadcn by a few levels in 12 to 161 pixels, over the limit of 10'],
})
