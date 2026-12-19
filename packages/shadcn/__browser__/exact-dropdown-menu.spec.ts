import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// New York's dropdown menu against packages/base/gate/reference/shadcn/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
popupSuite('new-york', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
popupSuite('new-york', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu-sets',
  // the radio dot: shadcn's is a lucide circle of radius 10 with a 2 px stroke at 8 px (7.33 px across), the kit draws an 8 px box; same centre, 34 px of edge (gap menu-radio-dot)
  gap: popupPins({ 'radio group menu': { light: 34, dark: 34 } }),
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(n+2):not(button)`, click: [`${nth(1)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
