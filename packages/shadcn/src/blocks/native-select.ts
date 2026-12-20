import type { BlockDef, Node } from '@culmjs/core'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { Layers } from './style.ts'
import { label, noLine } from './field.ts'
import { chooseOf, merged, paths } from './style.ts'
import { postsSetting } from './control.ts'
import type { StyleName } from '../styles/index.ts'
import { c } from '../palette.ts'
import { controlKit, toggle, userInvalid } from './text-control.ts'

// shadcn.native-select: shadcn v4 (new-york) native-select.tsx at c666d3cf. h-9 px-3 py-2 pr-9 is 36 px, 12 px left, 36 px right (room for the chevron), 8 px top and bottom; data-[size=sm]:h-8 py-1 is 32 px and 4 px.
// Nova: h-8 py-1 pr-8 pl-2.5, sm h-7 py-0.5 with rounded-[min(var(--radius-md),10px)], dark:hover:bg-input/50. Rhea: rounded-2xl, sm h-7. See styles/text-control.ts.
const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

export function nativeSelectKit(style: StyleName): BlockDef {
  const { values: v, controlLayers, invalidLayers, restOf, disabledLayers } = controlKit(style)
  const s = v.select
  // a style whose small select has its own corner writes it in both sizes, so choosing back to default restores the corner
  // The control inherits its label's leading-snug (14 px: 19.25 px, and 22 px at the phone's 16 px floor), and a select grows to its line and padding where shadcn's fixed `h-9` and `h-8` clip it: the padding gives way so that the box is the minimum height (36 and 32 in New York) at both
  const py = (min: number, want: number, line: number) => Math.min(want, (min - 2 - line) / 2)
  const sized = (min: number, want: number, radius: number | undefined): Layers => ({
    base: { minHeight: { n: min, unit: 'px' }, padding: [py(min, want, 19.25), s.pr, py(min, want, 19.25), s.pl], ...(radius ? { radius } : {}) },
    phone: { padding: [py(min, want, 22), s.pr, py(min, want, 22), s.pl] },
  })
  const SIZES: Record<'default' | 'sm', Layers> = {
    default: sized(s.minHeight, s.py, s.sm.radius ? v.radius : undefined),
    sm: sized(s.sm.minHeight, s.sm.py, s.sm.radius),
  }
  // shadcn's select is `text-sm` at every width (no md: step); the phone floor of 16 is core's (gap field-font-floor)
  const { md: _md, ...rest } = noLine(controlLayers({ minHeight: s.minHeight, padding: [s.py, s.pr, s.py, s.pl] }))
  rest.base!.padding = SIZES.default.base!.padding
  // a select has no `::placeholder` (core refuses the decl on it)
  const { placeholder: _ph, ...base } = rest.base!
  // the chevron is core's select icon (`props.icon`, a holder beside the control that lets clicks through): the browser's arrow goes, and the icon draws at 16 px in the muted colour; New York's is `opacity-50` (the same pixels with the alpha in the colour, gap select-chevron-alpha), Nova's and Rhea's whole. Core places it 14 px from the end where Nova's and Rhea's `right-2.5` is 10 (gap select-chevron-inset)
  base.appearance = 'none'
  base.mark = { color: style === 'new-york' ? { style: 'shadcn-muted-foreground', alpha: 0.5 } : c('muted-foreground'), size: 16 }
  const layers: Layers = { ...rest, base, phone: SIZES.default.phone }
  if (v.selectDarkHover) layers.darkHover = { bg: v.selectDarkHover }
  const nodeStyle = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(label, layers, { base: { gap: fieldLayoutValues[style].field } })), invalid: structuredClone(userInvalid) })
  return {
    id: 'shadcn.native-select',
    version: 2,
    name: 'Select',
    category: 'forms',
    guide:
      `A drop-down list as shadcn draws it, at least ${s.minHeight} px tall (size sm: ${s.sm.minHeight}). Its options are one flat list: no optgroup. It goes inside a shadcn.form. Tier: site-only, a surface refuses it (surface.control). Its choices are not a setting: edit props.options on the node ({ value, label }, 1 to 50). Text fields left as named may share its name; a tick box or a Posts as choice may not. It posts as subject by default; contact uses name, email and message. It draws the browser arrow, not shadcn's chevron.`,
    looks: [
      {
        id: 'default',
        name: 'Default',
        tree: { id: 'root', kind: 'field', name: 'Select', slot: {}, props: { name: 'subject', input: 'select', icon: 'chevron-down', label: 'Topic', placeholder: 'Choose one', options }, style: nodeStyle() },
      },
    ],
    settings: [
      { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: '$root.props.label' }] },
      { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: '$root.props.placeholder' }] },
      { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: '$root.props.required' }] },
      postsSetting(),
      {
        key: 'size',
        label: 'Size',
        type: 'select',
        options: [{ label: 'Default', value: 'default' }, { label: 'Small', value: 'sm' }],
        actions: [{ do: 'choose', options: chooseOf({ default: paths(SIZES.default), sm: paths(SIZES.sm) }), default: 'default' }],
      },
      toggle('disabled', 'Disabled', disabledLayers),
      toggle('invalid', 'Invalid', invalidLayers, restOf(layers)),
    ],
  }
}

export const nativeSelectBlock: BlockDef = nativeSelectKit('new-york')
