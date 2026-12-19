import { nth, popupSuite } from './exact-anchored.ts'
import { pinsOf } from './exact-style.ts'

// rhea's dropdown menu against packages/base/gate/reference/shadcn-rhea/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
// pinned, dark hover of the open trigger (gap popup-open-hover-dark): the open state clears the button, which also removes its dark hover, so under the pointer the fill is level 20 where shadcn's is 26; the next core pack's button layer for an open popup closes it. Rest is exact.
popupSuite('rhea', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  gap: pinsOf({ 'open trigger': { rest: { light: 0, dark: 0 }, hover: { light: 0, dark: 1527 } } }),
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`], states: ['rest', 'hover'] },
    { name: 'open menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
popupSuite('rhea', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu-sets',
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(n+2):not(button)`, click: [`${nth(1)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
