import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// rhea's popover against packages/base/gate/reference/shadcn-rhea/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
popupSuite('rhea', {
  block: 'shadcn.popover',
  // pinned: the open trigger's fill in dark (gap popup-expanded-dark: the kit's `when` layer paints `muted`, shadcn's `dark:` rule wins there), whose lower edge the content's clip holds too
  gap: popupPins({ 'open trigger': { light: 0, dark: 3147 }, 'open content': { light: 0, dark: 105 } }),
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(2)`, click: [`${nth(2)} button`] },
  ],
})
