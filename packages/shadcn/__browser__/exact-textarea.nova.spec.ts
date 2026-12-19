import { textareaSuite, pinsOf } from './exact-style.ts'

// Nova's textarea against packages/base/gate/reference/shadcn-nova/textarea.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
textareaSuite('nova', {
  gap: pinsOf({
    placeholder: { rest: { light: 611, dark: 623 }, hover: { light: 611, dark: 623 }, 'focus-visible': { light: 611, dark: 622 } },
  }),
  todos: [
    "gap field-font-floor: the control is at least 16 px; shadcn is text-base md:text-sm, 14 px from 768 px: the placeholder text differs at 1280 and 834 px",
    "gap placeholder-colour: a node has no ::placeholder decl; the browser draws its own placeholder colour",
    "gap textarea-rows: shadcn sizes an empty textarea by field-sizing-content (min-h-16, 64 px) and grows it with its text; core writes rows=3 and has no field-sizing decl, so the control is 90 px tall at a 24 px line and scrolls past that (the exact cells pin the height at 64 px)",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
  ],
})
