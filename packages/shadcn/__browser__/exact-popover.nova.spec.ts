import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's popover against packages/base/gate/reference/shadcn-nova/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
popupSuite('nova', {
  block: 'shadcn.popover',
  // pinned: the outline button's rounded border at rest (the button's own gap bg-clip-padding) and the open trigger's fill in dark (gap popup-expanded-dark), whose edge the content's clip holds too
  gap: popupPins({ 'closed trigger': { light: 48, dark: 18 }, 'open trigger': { light: 49, dark: 3030 }, 'open content': { light: 0, dark: 101 } }),
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(2)`, click: [`${nth(2)} button`] },
  ],
})
