import type { BlockDef, Node } from '@culmjs/core'
import type { Decl } from './style.ts'
import { chooseOf, merged, paths } from './style.ts'
import { postsSetting } from './control.ts'
import { controlLayers, disabledLayers, invalidLayers, restOf, toggle, userInvalid } from './text-control.ts'

// shadcn.native-select: shadcn v4 (new-york) native-select.tsx at c666d3cf. h-9 px-3 py-2 pr-9 is 36 px, 12 px left, 36 px right (room for the chevron), 8 px top and bottom; data-[size=sm]:h-8 py-1 is 32 px and 4 px.
const SIZES: Record<'default' | 'sm', Decl> = { default: { minHeight: { n: 36, unit: 'px' }, padding: [8, 36, 8, 12] }, sm: { minHeight: { n: 32, unit: 'px' }, padding: [4, 36, 4, 12] } }
const layers = controlLayers({ minHeight: 36, padding: [8, 36, 8, 12] })
const style = (): NonNullable<Node['style']> => ({ ...structuredClone(merged(layers)), invalid: structuredClone(userInvalid) })

const options = ['one', 'two', 'three'].map((value) => ({ value, label: `Option ${value}` }))

export const nativeSelectBlock: BlockDef = {
  id: 'shadcn.native-select',
  version: 1,
  name: 'Select',
  category: 'forms',
  guide:
    'A drop-down list as shadcn draws it, at least 36 px tall (size sm: 32). Its options are one flat list: no optgroup. It goes inside a shadcn.form. Tier: site-only, a surface refuses it (surface.control). Its choices are not a setting: edit props.options on the node ({ value, label }, 1 to 50). Text fields left as named may share its name; a tick box or a Posts as choice may not. It posts as subject by default; contact uses name, email and message. It draws the browser arrow, not shadcn\'s chevron.',
  looks: [
    {
      id: 'default',
      name: 'Default',
      tree: { id: 'root', kind: 'field', name: 'Select', slot: {}, props: { name: 'subject', input: 'select', label: 'Topic', placeholder: 'Choose one', options }, style: style() },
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
