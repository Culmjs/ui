import { nativeSelectSuite, pinsOf } from './exact-style.ts'

// Rhea's native-select against packages/base/gate/reference/shadcn-rhea/native-select.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
nativeSelectSuite('rhea', {
  gap: pinsOf({
    // the chevron: core places the select icon 14 px from the end where this style's is 10 (gap select-chevron-inset); 52 px of its edge in every cell
    rest: { rest: { light: 52, dark: 52 }, hover: { light: 52, dark: 52 }, 'focus-visible': { light: 52, dark: 52 } },
    small: { rest: { light: 52, dark: 52 }, hover: { light: 52, dark: 52 }, 'focus-visible': { light: 52, dark: 52 } },
    disabled: { rest: { light: 52, dark: 52 } },
    invalid: { rest: { light: 52, dark: 53 }, hover: { light: 52, dark: 53 }, 'focus-visible': { light: 52, dark: 53 } },
    // the same and the selected text's weight (gap field-control-weight)
    'choose-one': { rest: { light: 761, dark: 753 }, hover: { light: 761, dark: 753 }, 'focus-visible': { light: 761, dark: 753 } },
  }),
  todos: [
    "gap select-chevron-inset: core draws a select's icon 14 px from the end of the control (`inset-inline-end: 14px`, fixed); this style's is `right-2.5`, 10 px, so the chevron is 4 px too far in: 52 px of its edge in every cell",
    "gap select-optgroup: shadcn's NativeSelectOptGroup is an <optgroup label>; core's select options are a flat props.options list and its compiler writes no <optgroup>",
    "gap field-control-weight (native-select): the select takes its label's type (14 px, weight 500, leading-snug), so the selected text is weight 500 for 400 where shadcn's is 400: the choose-one cell is over the gate in every cell",
    "gap field-font-floor (native-select, 390 px): shadcn's select is text-sm at every width, 14 px; core's phone floor keeps a control at 16 px, so the selected text is 16 at 390 px",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
  ],
})
