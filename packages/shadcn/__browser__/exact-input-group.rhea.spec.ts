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
    'gap input-group-button-focus (rhea input-group): the InputGroupButton is exact at rest and hover; on focus-visible it is 570 px over, pinned above (its focus ring is the button\'s; g1\'s follow-up `outline: none` should close it)',
    'deliberate difference group-focus (rhea): the group takes its ring from core\'s focusWithin while anything in it has focus, where shadcn\'s `has-[[data-slot=input-group-control]:focus-visible]` is the input only: a focused InputGroupButton also rings the group',
  ],
})
