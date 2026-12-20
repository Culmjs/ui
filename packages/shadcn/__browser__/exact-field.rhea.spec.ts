import { fieldSuite } from './exact-style.ts'

// Rhea's field against packages/base/gate/reference/shadcn-rhea/field.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
fieldSuite('rhea', {
  todos: [
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
  ],
})
