import { textareaSuite, pinsOf } from './exact-style.ts'

// Rhea's textarea against packages/base/gate/reference/shadcn-rhea/textarea.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
textareaSuite('rhea', {
  gap: pinsOf({
    rest: { rest: { light: 16, dark: 18 }, hover: { light: 16, dark: 18 }, 'focus-visible': { light: 18, dark: 18 } },
    disabled: { rest: { light: 16, dark: 18 } },
    invalid: { rest: { light: 19, dark: 18 }, hover: { light: 19, dark: 18 }, 'focus-visible': { light: 19, dark: 18 } },
    placeholder: { rest: { light: 593, dark: 597 }, hover: { light: 593, dark: 597 }, 'focus-visible': { light: 595, dark: 597 } },
  }),
  todos: [
    "gap field-control-weight (textarea): the control takes its label's type (14 px, weight 500, leading-snug 19.25 px; 22 px below 768 px), so the placeholder and typed text are weight 500 for 400 and a line of 19.25 / 22 for 20 / 24: the placeholder cells are over the gate",
    "gap textarea-rows: shadcn sizes an empty textarea by field-sizing-content (min-h-16, 64 px) and grows it with its text; core writes rows=3 and has no field-sizing decl, so the control is 75.75 px tall at a 19.25 px line (90 at 24) and scrolls past that (the exact cells pin the height at 64 px)",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
    "gap textarea-resize: rhea's textarea says resize-none; a node has no resize decl, so the browser's resize grip shows in the bottom-right corner (16 to 19 px over in every cell)",
  ],
})
