import { fieldSeparatorSuite } from './exact-style.ts'

// Rhea's field-separator against packages/base/gate/reference/shadcn-rhea/field-separator.html. The group around the titles is Rhea's FieldGroup gap (gap-6, 24 px): field-layout is still New York's (28 px), so the page makes its own column.
fieldSeparatorSuite('rhea', {
  groupGap: 24,
  todos: [
    "gap style-font: rhea names Inter, and the gate draws both pages in the system stack, so the text widths are not the live site's",
  ],
})
