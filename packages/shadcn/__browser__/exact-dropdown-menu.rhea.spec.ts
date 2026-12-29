import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// rhea's dropdown menu against packages/base/gate/reference/shadcn-rhea/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
popupSuite('rhea', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  blocks: [{ look: 'default' }, { look: 'default' }],
  // the sub trigger's chevron is a filled outline inside the button (dropdown-menu.ts `litTrigger`): 11 px of its edge, light scheme
  gap: popupPins({ 'open menu': { light: 11, dark: 0 } }),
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
