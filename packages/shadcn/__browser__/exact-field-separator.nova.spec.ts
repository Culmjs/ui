import { fieldSeparatorSuite } from './exact-style.ts'

// Nova's field-separator against packages/base/gate/reference/shadcn-nova/field-separator.html. The group around the titles is Nova's FieldGroup gap (gap-5, 20 px): field-layout is still New York's (28 px), so the page makes its own column.
fieldSeparatorSuite('nova', {
  groupGap: 20,
  todos: [
    "gap style-font: nova names Geist, and the gate draws both pages in the system stack, so the text widths are not the live site's",
  ],
})
