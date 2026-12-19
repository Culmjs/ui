import { fieldLayoutSuite } from './exact-style.ts'

// Rhea's field layout against packages/base/gate/reference/shadcn-rhea/field-layout.html and field-layout-orientations.html: exact in every cell, no pins. The responsive Field turns on its FieldGroup's width (shadcn's `@md/field-group`, 448 px) with core's `queryWidth` on the group and `atWidth` on the Field and its button, so the `responsive` look carries its own FieldGroup.
fieldLayoutSuite('rhea', { todos: [] })
