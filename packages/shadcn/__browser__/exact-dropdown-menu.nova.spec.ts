import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// nova's dropdown menu against packages/base/gate/reference/shadcn-nova/dropdown-menu.html (1 the closed trigger, 2 the trigger and the demo menu, submenu closed) and dropdown-menu-sets.html (1 the checkboxes menu, 2 the radio group menu).
// The open menus are reached by a real click on their triggers. A submenu is not compared (gap dropdown-menu-sub-place).
// pinned: the shortcut glyphs (⇧⌘ fall back to another font on the site's stack, 6 px narrower than the reference page's system-ui: about 1300 px) and the translucent fill over the page (`bg-popover/70` with a 40 px blur, no saturate: gap menu-backdrop-saturate); the closed trigger and the item text are exact
popupSuite('nova', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu',
  gap: popupPins({ 'open trigger': { light: 0, dark: 1486 }, 'open menu': { light: 2000, dark: 2053 } }),
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`] },
    { name: 'open menu', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(2)} button`] },
  ],
})
popupSuite('nova', {
  block: 'shadcn.dropdown-menu',
  page: 'dropdown-menu-sets',
  gap: popupPins({ 'checkboxes menu': { light: 230, dark: 277 }, 'radio group menu': { light: 230, dark: 277 } }),
  margin: [0, 160],
  blocks: [{ look: 'checkboxes' }, { look: 'radio' }],
  cells: [
    { name: 'checkboxes menu', selector: `${nth(1)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
    { name: 'radio group menu', selector: `${nth(2)} > :nth-child(2)`, click: [`${nth(1)} button`, `${nth(2)} button`] },
  ],
})
