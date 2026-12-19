import { card, nth, popupSuite } from './exact-anchored.ts'

// New York's hover card against packages/base/gate/reference/shadcn/hover-card.html: 1 the closed link trigger, 2 the trigger and the open card (the docs' demo, without its avatar). The open card is reached by a real click on its trigger (a click keeps the hover card open while the pointer is away).
popupSuite('new-york', {
  block: 'shadcn.hover-card',
  page: 'hover-card',
  align: 'center',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card', selector: card(2), click: [`${nth(2)} button`] },
  ],
})
