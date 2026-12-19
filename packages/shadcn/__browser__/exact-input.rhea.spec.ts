import { inputSuite, pinsOf } from './exact-style.ts'

// Rhea's input against packages/base/gate/reference/shadcn-rhea/input.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
inputSuite('rhea', {
  gap: pinsOf({
    // Reference raster noise, not a difference: the reference page's own ring (Tailwind's five-layer box-shadow) draws its rounded corners 12 to 13 px differently in 3 of 24 loads of the SAME page (up to 18 levels at (7,9), (790,9) and the mirrored corners), the Culm page in 0 of 24; with caret-color and transitions removed it still happens. Pinned at 13 so the cell is not flaky.
    invalid: { 'focus-visible': { light: 0, dark: 13 } },
    number: { hover: { light: 14, dark: 270 }, 'focus-visible': { light: 14, dark: 270 } },
    placeholder: { rest: { light: 298, dark: 310 }, hover: { light: 298, dark: 310 }, 'focus-visible': { light: 298, dark: 310 } },
    date: { rest: { light: 899, dark: 909 }, hover: { light: 899, dark: 909 }, 'focus-visible': { light: 948, dark: 1118 } },
  }),
  todos: [
    "gap field-font-floor: the control is at least 16 px (font-size:max(16px,1em)); shadcn is text-base md:text-sm, 14 px from 768 px: placeholder text and the number spin buttons differ at 1280 and 834 px",
    "gap placeholder-colour: a node has no ::placeholder decl; the browser draws its own placeholder colour and the empty date text in the control colour (the placeholder and date cells)",
    "gap color-scheme: `.s-scheme-dark` sets color-scheme: dark, so UA parts (the number spin buttons) are drawn dark where shadcn keeps them light",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
  ],
})
