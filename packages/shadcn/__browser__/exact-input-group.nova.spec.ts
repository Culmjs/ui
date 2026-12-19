import { inputGroupSuite } from './exact-style.ts'

// Nova's input group against packages/base/gate/reference/shadcn-nova/input-group.html and input-group-blocks.html.
// The start, end, disabled, invalid and icon groups and the group's focus ring are exact in every cell. The rest are PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them; STYLES.md):
//   button (focus-visible only; exact at rest and hover): the group's `focusWithin` ring and border drawn while the InputGroupButton has focus, where shadcn's `has-[[data-slot=input-group-control]:focus-visible]` rings the group for the input only (core gap input-group-focus-scope; with the group's ring and border suppressed on the Culm page the cell is 0 to 1 px over)
//   block-start, block-end: from 768 px the input is 33 px tall at md:text-sm and Culm's 34 at its 16 px floor (gap field-font-floor, input.size closes it): the group is a pixel shorter, so the clip differs; exact at 390 px
//   textarea: the dark corner of the 64 px textarea against shadcn's, 29 px (18 at 390)
inputGroupSuite('nova', {
  gap: (name, c) => {
    if (name === 'button') return c.state === 'focus-visible' ? (c.scheme === 'light' ? 551 : 555) : undefined
    if (name === 'block-start' || name === 'block-end') return c.width === 1280 ? 102008 : c.width === 834 ? 65436 : undefined
    if (name === 'textarea') return c.scheme === 'dark' ? (c.width === 390 ? 18 : 29) : undefined
    return undefined
  },
  todos: [
    'gap field-font-floor (nova input-group): the block-start and block-end inputs are 34 px at the 16 px floor of a core field where shadcn\'s md:text-sm input is 33 px: the group is a pixel taller from 768 px; the cells are pinned above, not dropped',
    'gap input-group-focus-scope (nova input-group): core has no layer that scopes the group\'s focus ring to the input: `focusWithin` rings the group while anything in it has focus, so a click on Search flashes the group ring where shadcn\'s `has-[[data-slot=input-group-control]:focus-visible]` does not (the InputGroupButton focus-visible cells are pinned above); New York keeps its older group-focus gap',
    'gap input-group-textarea-corner (nova input-group): the 64 px textarea group is 29 (18 at 390 px) over in the dark corner pixels; the cause is not isolated; pinned above',
  ],
})
