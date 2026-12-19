import { inputGroupSuite } from './exact-style.ts'

// Nova's input group against packages/base/gate/reference/shadcn-nova/input-group.html and input-group-blocks.html.
// The start, end, disabled, invalid and icon groups and the group's focus ring are exact in every cell. The rest are PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them; STYLES.md):
//   button (focus-visible only; exact at rest and hover): the InputGroupButton's focus ring, a few hundred px (gap input-group-button-focus)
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
    'gap input-group-button-focus (nova input-group): the InputGroupButton is exact at rest and hover; on focus-visible it is 551 px over, pinned above (its focus ring is the button\'s; g1\'s follow-up `outline: none` should close it)',
    'deliberate difference group-focus (nova): the group takes its ring from core\'s focusWithin while anything in it has focus, where shadcn\'s `has-[[data-slot=input-group-control]:focus-visible]` is the input only: a focused InputGroupButton also rings the group',
  ],
})
