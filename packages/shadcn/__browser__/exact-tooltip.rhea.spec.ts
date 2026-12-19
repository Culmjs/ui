import { nth, popupSuite } from './exact-anchored.ts'

// rhea's tooltip against packages/base/gate/reference/shadcn-rhea/tooltip.html: 1 the closed trigger, 2 to 5 the trigger with the tooltip open on top, bottom, left and right (the docs' demo and its sides). The open ones are reached by `At first: open`; the click on the first trigger moves the pointer, after which the gate waits for the opening to settle.
const open = (look: string) => ({ look, set: { state: 'on' } })
popupSuite('rhea', {
  block: 'shadcn.tooltip',
  page: 'tooltip',
  align: 'center',
  margin: 40,
  blocks: [{ look: 'default' }, open('default'), open('bottom'), open('left'), open('right')],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    ...['top', 'bottom', 'left', 'right'].map((side, i) => ({ name: `open tooltip, ${side}`, selector: `${nth(i + 2)} > :nth-child(2)`, click: [`${nth(1)} button`] })),
  ],
})
