import { nth, popupSuite } from './exact-anchored.ts'
import { pinsOf } from './exact-style.ts'

// rhea's popover against packages/base/gate/reference/shadcn-rhea/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
// pinned, dark hover of the open trigger (gap popup-open-hover-dark): the open state clears the button, which also removes its dark hover, so under the pointer the fill is level 20 where shadcn's is 26; the next core pack's button layer for an open popup closes it. Rest is exact.
popupSuite('rhea', {
  block: 'shadcn.popover',
  page: 'popover',
  gap: pinsOf({ 'open trigger': { rest: { light: 0, dark: 0 }, hover: { light: 0, dark: 3043 } } }),
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`], states: ['rest', 'hover'] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
