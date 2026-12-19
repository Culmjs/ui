import { fieldSeparatorSuite } from './exact-style.ts'

// New York's field-separator against packages/base/gate/reference/shadcn/field-separator.html: FieldGroup's gap-7, 28 px.
fieldSeparatorSuite('new-york', { groupGap: 28 })
