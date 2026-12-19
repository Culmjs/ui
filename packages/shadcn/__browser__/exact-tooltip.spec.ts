import { card, nth, popupPins, popupSuite } from './exact-anchored.ts'

// New York's tooltip against packages/base/gate/reference/shadcn/tooltip.html: 1 the closed trigger, 2 the open tooltip on top (the trigger under it is not a cell: its hover fill is the button's own, gap in exact-button) (the docs' demo, with the arrow). The other sides are not written in New York's page (gap tooltip-sides-new-york).
// pinned (gap tooltip-aa): the open tooltip is core's top-layer popover with `transform: translate(0, 0) scale(1)` as its resting look; Chrome draws the text and the edges of such a box with other antialiasing than shadcn's untransformed content (the same page with the transform set to `none` after opening: 243 px become 75, the left and right edges, which are then snapped where shadcn's are fractional). The arrow and the box are in place (the geometry is the same to 0.01 px).
popupSuite('new-york', {
  block: 'shadcn.tooltip',
  gap: popupPins({ 'open tooltip, top': { light: 101, dark: 484 } }),
  page: 'tooltip',
  align: 'center',
  margin: 40,
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open tooltip, top', selector: card(2), click: [`${nth(2)} button`], states: ['hover'], hover: `${nth(2)} button` },
  ],
})
