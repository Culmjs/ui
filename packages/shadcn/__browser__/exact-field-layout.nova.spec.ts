import { fieldLayoutSuite } from './exact-style.ts'

// Nova's field layout against packages/base/gate/reference/shadcn-nova/field-layout.html and field-layout-orientations.html. Every parts cell and orientations 1 to 3 are exact. PINNED (the pixels over measured when the gap was recorded; CULM_PINS=1 prints them):
//   orientation 4 at 1280 and 834 px: shadcn's responsive Field turns on its FieldGroup's width (`@md/field-group`), core's only conditional layer is the viewport (gap container-query, as new-york's exact-field-parts.spec.ts)
fieldLayoutSuite('nova', {
  gap: (name, c) => (name === 'orientation 4' && c.width !== 390 ? 39140 : undefined),
  todos: [
    'gap container-query (nova field-layout): a responsive Field in a FieldGroup under 448 px wide is a column in shadcn at every page width and a row here above a phone; pinned above, not dropped',
    'gap field-text-style (nova field-layout): shadcn.field-text and shadcn.field-separator are new-york\'s pieces in every style until the field-parts lane converts them: a FieldTitle is 19.25 px tall against Nova\'s text-sm 20 px; field-layout\'s own titles carry the 20 px line',
  ],
})
