import { nth, popupSuite } from './exact-anchored.ts'
import { pinsOf } from './exact-style.ts'

// nova's popover against packages/base/gate/reference/shadcn-nova/popover.html: 1 the closed trigger, 2 the open trigger and the content (the docs' Basic: a header, align start).
// pinned, dark only (gap popup-expanded-dark): Nova's open fill is a node behind the trigger and the button's own fill goes clear, so Chrome draws the half-clear rounded dark border with slightly different corners: the 59 px (and the 16 to 17 on the clips that hold the trigger's lower edge) are all at the four corners (with the fill on the button itself the trigger is 4 px over). Rhea is exact.
// pinned, dark hover of the open trigger (gap popup-open-hover-dark): the open state clears the button, which also removes its dark hover, so under the pointer the fill is level 20 where shadcn's is 28 (Nova) and 26 (Rhea); the next core pack's button layer for an open popup closes it.
popupSuite('nova', {
  block: 'shadcn.popover',
  gap: pinsOf({ 'open trigger': { rest: { light: 0, dark: 59 }, hover: { light: 0, dark: 2973 } }, 'open content': { rest: { light: 0, dark: 17 } } }),
  page: 'popover',
  blocks: [{ look: 'default' }, { look: 'default' }],
  cells: [
    { name: 'closed trigger', selector: nth(1) },
    { name: 'open trigger', selector: nth(2), click: [`${nth(2)} button`], states: ['rest', 'hover'] },
    { name: 'open content', selector: `[data-slot=popover-content], ${nth(2)} > :nth-child(n+2):not(button)`, click: [`${nth(2)} button`] },
  ],
})
