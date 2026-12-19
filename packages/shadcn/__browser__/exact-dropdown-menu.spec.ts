import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// New York's dropdown menu against packages/base/gate/reference/shadcn/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
// the shortcuts (⇧⌘P ...): the reference page's body font is system-ui and the site's own stack ends in Arial, so Chrome takes another fallback font for the two symbols (27.9 px wide in the kit, 34.0 in shadcn); every other pixel of the menu is exact (gap menu-shortcut-glyphs)
popupSuite('new-york', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  gap: popupPins({ 'open menu': { light: 1316, dark: 1304 } }),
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
  // 34 px in the radio group menu only (its dot or its label; cause not isolated: the checkbox menu beside it is exact)
  gap: popupPins({ 'radio group menu': { light: 34, dark: 34 } }),
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
  ],
})
