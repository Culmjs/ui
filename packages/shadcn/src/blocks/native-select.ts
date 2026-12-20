import type { BlockDef, Node } from '@culmjs/core'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { Decl } from './style.ts'
import { chooseOf, merged, paths } from './style.ts'
import { postsSetting } from './control.ts'
import type { StyleName } from '../styles/index.ts'
import { controlKit, toggle, userInvalid } from './text-control.ts'

// shadcn.native-select: shadcn v4 (new-york) native-select.tsx at c666d3cf. h-9 px-3 py-2 pr-9 is 36 px, 12 px left, 36 px right (room for the chevron), 8 px top and bottom; data-[size=sm]:h-8 py-1 is 32 px and 4 px.
// Nova: h-8 py-1 pr-8 pl-2.5, sm h-7 py-0.5 with rounded-[min(var(--radius-md),10px)], dark:hover:bg-input/50. Rhea: rounded-2xl, sm h-7. See styles/text-control.ts.
const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

export function nativeSelectKit(style: StyleName): BlockDef {
  const { values: v, controlLayers, invalidLayers, restOf, disabledLayers } = controlKit(style)
  const s = v.select
  // a style whose small select has its own corner writes it in both sizes, so choosing back to default restores the corner
  const SIZES: Record<'default' | 'sm', Decl> = {
    default: { minHeight: { n: s.minHeight, unit: 'px' }, padding: [s.py, s.pr, s.py, s.pl], ...(s.sm.radius ? { radius: v.radius } : {}) },
    sm: { minHeight: { n: s.sm.minHeight, unit: 'px' }, padding: [s.sm.py, s.pr, s.sm.py, s.pl], ...(s.sm.radius ? { radius: s.sm.radius } : {}) },
  }
  const layers = controlLayers({ minHeight: s.minHeight, padding: [s.py, s.pr, s.py, s.pl] })
  if (v.selectDarkHover) layers.darkHover = { bg: v.selectDarkHover }
  const nodeStyle = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(layers, { base: { gap: fieldLayoutValues[style].field } })), invalid: structuredClone(userInvalid) })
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
        tree: { id: 'root', kind: 'field', name: 'Select', slot: {}, props: { name: 'subject', input: 'select', label: 'Topic', placeholder: 'Choose one', options }, style: nodeStyle() },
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
        actions: [{ do: 'choose', options: chooseOf({ default: paths({ base: SIZES.default }), sm: paths({ base: SIZES.sm }) }), default: 'default' }],
      },
      toggle('disabled', 'Disabled', disabledLayers),
      toggle('invalid', 'Invalid', invalidLayers, restOf(layers)),
    ],
  }
}

export const nativeSelectBlock: BlockDef = nativeSelectKit('new-york')
