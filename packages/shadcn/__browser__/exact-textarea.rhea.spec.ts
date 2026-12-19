import { textareaSuite, pinsOf } from './exact-style.ts'

// Rhea's textarea against packages/base/gate/reference/shadcn-rhea/textarea.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
textareaSuite('rhea', {
  gap: pinsOf({
    rest: { rest: { light: 16, dark: 18 }, hover: { light: 16, dark: 18 }, 'focus-visible': { light: 18, dark: 18 } },
    disabled: { rest: { light: 16, dark: 18 } },
    invalid: { rest: { light: 19, dark: 18 }, hover: { light: 19, dark: 18 }, 'focus-visible': { light: 19, dark: 18 } },
    placeholder: { rest: { light: 626, dark: 640 }, hover: { light: 626, dark: 640 }, 'focus-visible': { light: 628, dark: 640 } },
  }),
  todos: [
    "gap field-font-floor: the control is at least 16 px; shadcn is text-base md:text-sm, 14 px from 768 px: the placeholder text differs at 1280 and 834 px",
    "gap placeholder-colour: a node has no ::placeholder decl; the browser draws its own placeholder colour",
    "gap textarea-rows: shadcn sizes an empty textarea by field-sizing-content (min-h-16, 64 px) and grows it with its text; core writes rows=3 and has no field-sizing decl, so the control is 90 px tall at a 24 px line and scrolls past that (the exact cells pin the height at 64 px)",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
    "gap textarea-resize: rhea's textarea says resize-none; a node has no resize decl, so the browser's resize grip shows in the bottom-right corner (16 to 19 px over in every cell)",
  ],
})
