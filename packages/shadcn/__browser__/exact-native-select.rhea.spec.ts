import { nativeSelectSuite, pinsOf } from './exact-style.ts'

// Rhea's native-select against packages/base/gate/reference/shadcn-rhea/native-select.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
nativeSelectSuite('rhea', {
  gap: pinsOf({
    'choose-one': { rest: { light: 701, dark: 696 }, hover: { light: 701, dark: 696 }, 'focus-visible': { light: 701, dark: 696 } },
  }),
  todos: [
    "gap select-chevron: a node has no appearance decl and a field draws no icon, so the control keeps the browser arrow where shadcn draws a 16 px lucide chevron-down (the exact cells hide both)",
    "gap select-optgroup: shadcn's NativeSelectOptGroup is an <optgroup label>; core's select options are a flat props.options list and its compiler writes no <optgroup>",
    "gap field-control-weight (native-select): the select takes its label's type (14 px, weight 500, leading-snug), so the selected text is weight 500 for 400 where shadcn's is 400: the choose-one cell is over the gate in every cell",
    "gap field-font-floor (native-select, 390 px): shadcn's select is text-sm at every width, 14 px; core's phone floor keeps a control at 16 px, so the selected text is 16 at 390 px",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (the focus layer writes no outline decl (the decl exists: gap outline-none, corrected))",
  ],
})
