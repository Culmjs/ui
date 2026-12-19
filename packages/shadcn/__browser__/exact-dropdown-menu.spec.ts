import { nth, popupSuite } from './exact-anchored.ts'

// New York's dropdown menu against packages/base/gate/reference/shadcn/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
popupSuite('new-york', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open menu', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(2)} button`] },
  ],
})
popupSuite('new-york', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu-sets',
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
  ],
})
