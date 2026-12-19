import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's dropdown menu against packages/base/gate/reference/shadcn-nova/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
// pinned, dark only (gap popup-expanded-dark): Nova's open fill is a box behind the trigger (a state layer has no scheme); in dark it is 59 px over on the trigger and 16 on the menu clips that hold its lower edge, the cause not found (Rhea is exact)
  // pinned, dark only (gap popup-expanded-dark): Nova's open fill is a box behind the trigger (a state layer has no scheme); in dark it is 59 px over on the trigger and 16 to 17 on the content clips that hold its lower edge, the cause not found (Rhea is exact)
popupSuite('nova', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  gap: popupPins({ 'open trigger': { light: 0, dark: 59 }, 'open menu': { light: 0, dark: 16 } }),
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
popupSuite('nova', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu-sets',
  gap: popupPins({ 'checkboxes menu': { light: 0, dark: 16 }, 'radio group menu': { light: 0, dark: 16 } }),
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(n+2):not(button)`, click: [`${nth(1)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
