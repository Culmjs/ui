import { textareaSuite, pinsOf } from './exact-style.ts'

// Nova's textarea against packages/base/gate/reference/shadcn-nova/textarea.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
textareaSuite('nova', {
  gap: pinsOf({
    placeholder: { rest: { light: 578, dark: 580 }, hover: { light: 578, dark: 580 }, 'focus-visible': { light: 578, dark: 580 } },
  }),
  todos: [
    "gap field-control-weight (textarea): the control takes its label's type (14 px, weight 500, leading-snug 19.25 px; 22 px below 768 px), so the placeholder and typed text are weight 500 for 400 and a line of 19.25 / 22 for 20 / 24: the placeholder cells are over the gate",
    "gap textarea-rows: shadcn sizes an empty textarea by field-sizing-content (min-h-16, 64 px) and grows it with its text; core writes rows=3 and has no field-sizing decl, so the control is 75.75 px tall at a 19.25 px line (90 at 24) and scrolls past that (the exact cells pin the height at 64 px)",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
  ],
})
