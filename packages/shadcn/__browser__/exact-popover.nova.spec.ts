import { nth, popupSuite } from './exact-anchored.ts'

// nova's popover against packages/base/gate/reference/shadcn-nova/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
popupSuite('nova', {
  block: 'shadcn.popover',
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`], states: ['rest', 'hover'] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
