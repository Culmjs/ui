import { inputSuite, pinsOf, type Gap } from './exact-style.ts'

// the date control at 390 px is a size mismatch in Nova and Rhea (gap date-height): every pixel of its clip counts
const pinned390 = (g: Gap): Gap => (name, c) => (name === 'date' && c.width === 390 ? 16284 : g(name, c))

// Rhea's input against packages/base/gate/reference/shadcn-rhea/input.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
inputSuite('rhea', {
  gap: pinned390(pinsOf({
    // Reference raster noise, not a difference: the reference page's own ring (Tailwind's five-layer box-shadow) draws its rounded corners 12 to 13 px differently in 3 of 24 loads of the SAME page (up to 18 levels at (7,9), (790,9) and the mirrored corners), the Culm page in 0 of 24; with caret-color and transitions removed it still happens. Pinned at 13 so the cell is not flaky.
    invalid: { 'focus-visible': { light: 0, dark: 13 } },
    number: { hover: { light: 28, dark: 330 }, 'focus-visible': { light: 28, dark: 330 } },
    placeholder: { rest: { light: 272, dark: 263 }, hover: { light: 272, dark: 263 }, 'focus-visible': { light: 272, dark: 263 } },
    date: { rest: { light: 638, dark: 725 }, hover: { light: 638, dark: 725 }, 'focus-visible': { light: 704, dark: 943 } },
  })),
  todos: [
    "gap field-control-weight (input): the control takes its label's type (14 px, weight 500, leading-snug 19.25 px; 22 px below 768 px), so the placeholder and typed text are weight 500 for 400 and a line of 19.25 / 22 for 20 / 24, and the number spin buttons scale with that line: the placeholder cells and the hover and focus cells of the number are over the gate",
    "gap placeholder-colour (date): a date's empty text is not a ::placeholder (core refuses the decl on a date), so it draws in the control colour where shadcn's is muted: the date cells are over the gate",
    "gap date-height (input, 390 px): the date control is 34 px (a 22 px line, its 2 px of inner padding, 4 + 4 of padding and the border) where shadcn's fixed `h-8` is 32 and clips it; core refuses `input.height` on a text control: every date cell at 390 px is a size mismatch (16,284 px)",
    "gap color-scheme: `.s-scheme-dark` sets color-scheme: dark, so UA parts (the number spin buttons) are drawn dark where shadcn keeps them light",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
  ],
})
