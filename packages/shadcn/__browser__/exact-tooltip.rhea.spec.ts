import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// rhea's tooltip against packages/base/gate/reference/shadcn-rhea/tooltip.html: 1 the closed trigger, 2 to 5 the trigger with the tooltip open on top, bottom, left and right (the docs' demo and its sides). The open ones are reached by `At first: open`; the click on the first trigger moves the pointer, after which the gate waits for the opening to settle.
const open = (look: string) => ({ look, set: { state: 'on' } })
popupSuite('rhea', {
  block: 'shadcn.tooltip',
  page: 'tooltip',
  align: 'center',
  margin: 40,
  // the left and right tooltips: the 45 degree arrow of Rhea's rounded bubble anti-aliases on another pixel grid than Base's rotated square (25 to 32 px; the top and bottom ones are exact)
  gap: popupPins({ 'open tooltip, left': { light: 30, dark: 26 }, 'open tooltip, right': { light: 32, dark: 25 } }),
  blocks: [{ look: 'default' }, open('default'), open('bottom'), open('left'), open('right')],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    ...['top', 'bottom', 'left', 'right'].map((side, i) => ({ name: `open tooltip, ${side}`, selector: `${nth(i + 2)} > :nth-child(2)`, click: [`${nth(1)} button`] })),
  ],
})
