import { card, nth, popupPins, popupSuite } from './exact-anchored.ts'

// rhea's tooltip against packages/base/gate/reference/shadcn-rhea/tooltip.html: 1 the closed trigger, 2 to 5 the trigger with the tooltip open on top, bottom, left and right (the docs' demo and its sides). The open ones are reached by a real click on their trigger, and held open by the pointer on it (a manual layer closes when the pointer leaves).
// pinned (gap tooltip-aa): the open tooltip is core's top-layer popover with `transform: translate(0, 0) scale(1)` as its resting look; Chrome draws the text and the edges of such a box with other antialiasing than shadcn's untransformed content (the same page with the transform set to `none` after opening: 243 px become 75, the left and right edges, which are then snapped where shadcn's are fractional). The arrow and the box are in place (the geometry is the same to 0.01 px).
popupSuite('rhea', {
  block: 'shadcn.tooltip',
  gap: popupPins({ 'open tooltip, top': { light: 125, dark: 124 }, 'open tooltip, bottom': { light: 123, dark: 123 }, 'open tooltip, left': { light: 21, dark: 22 } }),
  page: 'tooltip',
  align: 'center',
  margin: 40,
  blocks: [{ look: 'default' }, { look: 'default' }, { look: 'bottom' }, { look: 'left' }, { look: 'right' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    ...['top', 'bottom', 'left', 'right'].map((side, i) => ({ name: `open tooltip, ${side}`, selector: card(i + 2), click: [`${nth(i + 2)} button`], states: ['hover' as const], hover: `${nth(i + 2)} button` })),
  ],
})
