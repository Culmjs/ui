import { nth, popupPins, popupSuite } from './exact-anchored.ts'
import { pinsOf } from './exact-style.ts'

// nova's dropdown menu against packages/base/gate/reference/shadcn-nova/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).

// pinned, dark only (gap popup-expanded-dark): Nova's open fill is a node behind the trigger and the button's own fill goes clear, so Chrome draws the half-clear rounded dark border with slightly different corners: the 59 px (and the 16 to 17 on the clips that hold the trigger's lower edge) are all at the four corners (with the fill on the button itself the trigger is 4 px over). Rhea is exact.
// pinned, dark hover of the open trigger (gap popup-open-hover-dark): the open state clears the button, which also removes its dark hover, so under the pointer the fill is level 20 where shadcn's is 28 (Nova) and 26 (Rhea); the next core pack's button layer for an open popup closes it.
popupSuite('nova', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  gap: pinsOf({ 'open trigger': { rest: { light: 0, dark: 59 }, hover: { light: 0, dark: 1491 } }, 'open menu': { rest: { light: 0, dark: 16 } } }),
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`], states: ['rest', 'hover'] },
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
