import { formSuite } from './exact-style.ts'

// Nova's form: the submit against packages/base/gate/reference/shadcn-nova/button.html and a failed field with its FieldError against form.html. The failed field is exact in every cell. PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them): the submit, Nova's default button, whose fill is 2 px smaller than shadcn's `border border-transparent bg-clip-padding` (gap bg-clip-padding, g1's bgClip closes it).
formSuite('nova', {
  errorGap: 8,
  keepOutline: true,
  gap: (name) => (name === 'submit' ? 3476 : undefined),
  todos: ['gap bg-clip-padding (nova form): the submit is the Nova button, inset by its transparent border; its clip is 2 px smaller than shadcn\'s, pinned above, and closes with the button\'s bgClip'],
})
