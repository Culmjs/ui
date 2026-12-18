import { buttonSuite } from './exact-style.ts'

// Nova's button against packages/base/gate/reference/shadcn-nova/button.html (the live site's numbers, SOURCE.md).
// Every Nova button has `border border-transparent bg-clip-padding`: the fill stops inside a 1 px border. Core cannot clip a fill, so the block insets the box and draws the border beside it (src/styles/button.ts).
// That is exact on straight edges. On the rounded corners the antialiased pixels differ by 2 to 20 levels, in 42 to 108 pixels per cell where the limit is 10 (SOURCE.md, gap bg-clip-padding).
// Measured at 1280/834/390 alike: focus-visible, light and dark: default 42/48, secondary 44/49, outline 43/87, ghost 106/108, destructive 81/83, link 106/108.
// The outline variant's border at rest and on hover: light 48/49, dark 18/11.
buttonSuite('nova', {
  defaultHeight: 32,
  wrap: true,
  keepOutline: true,
  gap: (variant, c) => c.state === 'focus-visible' || variant === 'outline',
  todos: ['gap bg-clip-padding: the corners of the 1 px border (every variant on focus; the outline variant at rest and on hover) differ from shadcn by a few levels in 11 to 108 pixels, over the limit of 10'],
})
