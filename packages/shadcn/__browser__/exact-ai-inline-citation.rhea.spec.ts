import { card, nth, popupSuite } from './exact-anchored.ts'

// shadcn.ai.inline-citation against packages/base/gate/reference/shadcn-rhea/ai-inline-citation.html: 1 the chip alone, 2 the chip with its card open below it, centred.
popupSuite('rhea', {
  block: 'shadcn.ai.inline-citation',
  page: 'ai-inline-citation',
  align: 'center',
  blocks: [{ look: 'citation' }, { look: 'citation' }],
  // the open chip's shot takes in the first rows of the card under it (the shot is the chip's wrapper plus 6 px): the card's edge there is 37 px (light) and 73 px (dark) over at 1280 and 834 px, 11 at 390 px (dark); the card's own cell is 0 px over
  gap: (name) => (name === 'open chip' ? 73 : undefined),
  cells: [
    { name: 'closed chip', selector: nth(1) },
    { name: 'open chip', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open card', selector: card(2), click: [`${nth(2)} button`] },
  ],
})
