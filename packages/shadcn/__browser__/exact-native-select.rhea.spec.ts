import { nativeSelectSuite, pinsOf } from './exact-style.ts'

// Rhea's native-select against packages/base/gate/reference/shadcn-rhea/native-select.html. Pins: the pixels over measured when the gap was recorded (STYLES.md).
nativeSelectSuite('rhea', {
  gap: pinsOf({
    'choose-one': { rest: { light: 701, dark: 696 }, hover: { light: 701, dark: 696 }, 'focus-visible': { light: 701, dark: 696 } },
  }),
  todos: [
    "gap select-chevron: a node has no appearance decl and a field draws no icon, so the control keeps the browser arrow where shadcn draws a 16 px lucide chevron-down (the exact cells hide both)",
    "gap select-optgroup: shadcn's NativeSelectOptGroup is an <optgroup label>; core's select options are a flat props.options list and its compiler writes no <optgroup>",
    "gap field-font-floor: the control is at least 16 px; shadcn is text-sm, 14 px at every width: the selected text differs in every cell (the choose-one cell)",
    "gap disabled-attribute: core has no disabled prop on a field; the disabled setting draws the 50% opacity and the control stays editable and focusable",
    "gap outline-none: the browser draws its focus outline over the ring (a node has no outline decl)",
  ],
})
