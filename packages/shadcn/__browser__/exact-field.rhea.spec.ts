import { fieldSuite } from './exact-style.ts'

// Rhea's field against packages/base/gate/reference/shadcn-rhea/field.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
fieldSuite('rhea', {
  todos: [
    "gap field-label-gap: core puts a fixed 4 px between a field's label and its control (no gap decl); shadcn's Field is flex-col gap-3, 12 px; the whole-field cells set the reference's gap to 4 px to compare the rest",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
  ],
})
