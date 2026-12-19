import { inputGroupSuite } from './exact-style.ts'

// Rhea's input group against packages/base/gate/reference/shadcn-rhea/input-group.html and input-group-blocks.html. As Nova's (exact-input-group.nova.spec.ts): the main cells and the group's focus ring are exact; button, block-start, block-end and the textarea's corner are PINNED.
inputGroupSuite('rhea', {
  gap: (name, c) => {
    if (name === 'button') return c.state === 'focus-visible' ? (c.scheme === 'light' ? 570 : 569) : undefined
    if (name === 'block-start' || name === 'block-end') return c.width === 1280 ? 102008 : c.width === 834 ? 65436 : undefined
    if (name === 'textarea') return c.scheme === 'dark' ? 18 : 16
    return undefined
  },
  todos: [
    'gap field-font-floor (rhea input-group): the block-start and block-end inputs are 34 px at the 16 px floor of a core field where shadcn\'s md:text-sm input is 33 px: the group is a pixel taller from 768 px; the cells are pinned above, not dropped',
    'gap input-group-focus-scope (rhea input-group): core has no layer that scopes the group\'s focus ring to the input: `focusWithin` rings the group while anything in it has focus, so a click on Search flashes the group ring where shadcn\'s `has-[[data-slot=input-group-control]:focus-visible]` does not (the InputGroupButton focus-visible cells are pinned above); New York keeps its older group-focus gap',
    'gap input-group-textarea-corner (rhea input-group): the 64 px textarea group is 16 (light) and 18 (dark) over in the dark corner pixels; the cause is not isolated; pinned above',
  ],
})
