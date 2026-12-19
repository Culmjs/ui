import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's popover against packages/base/gate/reference/shadcn-nova/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
// pinned, dark only (gap popup-expanded-dark): Nova's open fill is a box behind the trigger (a state layer has no scheme); in dark it is 59 px over on the trigger and 16 to 17 on the content clips that hold its lower edge, the cause not found (Rhea is exact)
popupSuite('nova', {
  block: 'shadcn.popover',
  gap: popupPins({ 'open trigger': { light: 0, dark: 59 }, 'open content': { light: 0, dark: 17 } }),
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
