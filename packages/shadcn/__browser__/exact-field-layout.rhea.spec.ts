import { fieldLayoutSuite } from './exact-style.ts'

// Rhea's field layout against packages/base/gate/reference/shadcn-rhea/field-layout.html and field-layout-orientations.html. Every parts cell and orientations 1 and 2 are exact. PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them):
//   orientation 3 and 4 at 390 px: the full-width Save button of the phone column is the Rhea button, whose fill is 2 px smaller than shadcn's `border border-transparent bg-clip-padding` (gap bg-clip-padding, g1's bgClip closes it)
//   orientation 4 at 1280 and 834 px: shadcn's responsive Field turns on its FieldGroup's width (`@md/field-group`), core's only conditional layer is the viewport (gap container-query, as new-york's exact-field-parts.spec.ts)
fieldLayoutSuite('rhea', {
  gap: (name, c) => {
    if (name === 'orientation 3' && c.width === 390) return c.scheme === 'light' ? 346 : 353
    if (name === 'orientation 4') return c.width === 390 ? (c.scheme === 'light' ? 345 : 352) : 41612
    return undefined
  },
  todos: [
    'gap container-query (rhea field-layout): a responsive Field in a FieldGroup under 448 px wide is a column in shadcn at every page width and a row here above a phone; pinned above, not dropped',
    'gap bg-clip-padding (rhea field-layout): the Save button of a phone column is the Rhea button, inset by its transparent border; pinned above, closes with the button\'s bgClip',
    'gap field-text-style (rhea field-layout): shadcn.field-text and shadcn.field-separator are new-york\'s pieces in every style until the field-parts lane converts them: a FieldTitle is 19.25 px tall against Rhea\'s text-sm 20 px; field-layout\'s own titles carry the 20 px line',
  ],
})
