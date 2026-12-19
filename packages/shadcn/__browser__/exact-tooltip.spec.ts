import { nth, popupSuite } from './exact-anchored.ts'

// New York's tooltip against packages/base/gate/reference/shadcn/tooltip.html: 1 the closed trigger, 2 the trigger and the open tooltip on top (the docs' demo, with the arrow). The other sides are not written in New York's page (gap tooltip-sides-new-york).
popupSuite('new-york', {
  block: 'shadcn.tooltip',
  page: 'tooltip',
  align: 'center',
  margin: 40,
  blocks: [{ look: 'default' }, { look: 'default', set: { state: 'on' } }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(1)} button`] },
    { name: 'open tooltip, top', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(1)} button`] },
  ],
})
