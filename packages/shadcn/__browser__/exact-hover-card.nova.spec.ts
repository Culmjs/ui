import { card, nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's hover card against packages/base/gate/reference/shadcn-nova/hover-card.html: 1 the closed link trigger, 2 the trigger and the open card (the docs' demo, without its avatar). The open card is reached by a real click on its trigger (a click keeps the hover card open while the pointer is away).
// pinned (gap tooltip-aa, which holds for every popup's resting transform): the open card in dark, 1280 px, is 15 px over (light text on the dark card: Chrome antialiases text in a box with `transform: translate(0, 0) scale(1)` differently); 834 and 390 px are inside the gate.
popupSuite('nova', {
  block: 'shadcn.hover-card',
  gap: popupPins({ 'open card': { light: 0, dark: 15 } }),
  page: 'hover-card',
  align: 'center',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card', selector: card(2), click: [`${nth(2)} button`] },
  ],
})
