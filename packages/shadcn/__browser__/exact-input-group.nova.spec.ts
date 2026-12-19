import { inputGroupSuite } from './exact-style.ts'

// Nova's input group against packages/base/gate/reference/shadcn-nova/input-group.html and input-group-blocks.html.
// The start, end, disabled, invalid and icon groups and the group's focus ring are exact in every cell. The rest are PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them; STYLES.md):
//   button: shadcn's InputGroupButton is `border border-transparent bg-clip-padding` and the kit's is the 2 px smaller fill (the Nova button's gap bg-clip-padding, g1's bgClip closes it): the whole 60 x 24 clip differs, 2,628 px
//   block-start, block-end: from 768 px the input is 33 px tall at md:text-sm and Culm's 34 at its 16 px floor (gap field-font-floor, input.size closes it): the group is a pixel shorter, so the clip differs; exact at 390 px
//   textarea: the dark corner of the 64 px textarea against shadcn's, 29 px (18 at 390)
inputGroupSuite('nova', {
  gap: (name, c) => {
    if (name === 'button') return 2628
    if (name === 'block-start' || name === 'block-end') return c.width === 1280 ? 102008 : c.width === 834 ? 65436 : undefined
    if (name === 'textarea') return c.scheme === 'dark' ? (c.width === 390 ? 18 : 29) : undefined
    return undefined
  },
  todos: [
    'gap field-font-floor (nova input-group): the block-start and block-end inputs are 34 px at the 16 px floor of a core field where shadcn\'s md:text-sm input is 33 px: the group is a pixel taller from 768 px; the cells are pinned above, not dropped',
    'gap bg-clip-padding (nova input-group): the InputGroupButton is inset by its transparent border like the Nova button; its clip is 2 px smaller than shadcn\'s, pinned above, and closes with the button\'s bgClip',
    'deliberate difference group-focus (nova): the group takes its ring from core\'s focusWithin while anything in it has focus, where shadcn\'s `has-[[data-slot=input-group-control]:focus-visible]` is the input only: a focused InputGroupButton also rings the group',
  ],
})
