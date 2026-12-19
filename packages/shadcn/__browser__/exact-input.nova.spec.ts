import { inputSuite, pinsOf } from './exact-style.ts'

// Nova's input against packages/base/gate/reference/shadcn-nova/input.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
inputSuite('nova', {
  gap: pinsOf({
    number: { hover: { light: 44, dark: 270 }, 'focus-visible': { light: 44, dark: 270 } },
    placeholder: { rest: { light: 298, dark: 308 }, hover: { light: 298, dark: 308 }, 'focus-visible': { light: 298, dark: 307 } },
    date: { rest: { light: 900, dark: 910 }, hover: { light: 900, dark: 910 }, 'focus-visible': { light: 949, dark: 1119 } },
  }),
  todos: [
    "gap field-font-floor: the control is at least 16 px (font-size:max(16px,1em)); shadcn is text-base md:text-sm, 14 px from 768 px: placeholder text and the number spin buttons differ at 1280 and 834 px",
    "gap placeholder-colour: a node has no ::placeholder decl; the browser draws its own placeholder colour and the empty date text in the control colour (the placeholder and date cells)",
    "gap color-scheme: `.s-scheme-dark` sets color-scheme: dark, so UA parts (the number spin buttons) are drawn dark where shadcn keeps them light",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
  ],
})
