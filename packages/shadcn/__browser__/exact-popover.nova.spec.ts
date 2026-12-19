import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's popover against packages/base/gate/reference/shadcn-nova/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
popupSuite('nova', {
  block: 'shadcn.popover',
  // pinned, light only (gap popup-trigger-open-fill): shadcn's open trigger is `aria-expanded:bg-muted`; a popover layer's trigger has no open layer in core and the browser writes no aria-expanded, so the kit's trigger stays unfilled while open (dark matches now: the old gap popup-expanded-dark is closed). The content's clip holds the trigger's lower edge too
  gap: popupPins({ 'open trigger': { light: 3089, dark: 0 }, 'open content': { light: 101, dark: 0 } }),
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(2)`, click: [`${nth(2)} button`] },
  ],
})
