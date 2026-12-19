import { nth, popupSuite } from './exact-anchored.ts'

// New York's hover card against packages/base/gate/reference/shadcn/hover-card.html: 1 the closed link trigger, 2 the trigger and the open card (the docs' demo, without its avatar). The open card is reached by the block's `At first: open`; the click on the first trigger moves the pointer (the gate waits for the opening to settle after a click).
popupSuite('new-york', {
  block: 'shadcn.hover-card',
  page: 'hover-card',
  align: 'center',
  blocks: [{ look: 'default' }, { look: 'default', set: { state: 'on' } }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(1)} button`] },
    { name: 'open card', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(1)} button`] },
  ],
})
