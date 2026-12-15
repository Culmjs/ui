import type { BlockDef, Color, Node } from '@culmjs/core'
import { DESTRUCTIVE_TINT } from '../palette.ts'

// A 2px ring drawn as a spread-only shadow: unlike a border it takes no room, so a focused or invalid control does not shift the layout.
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 2, color })

// The one field style every form block uses. No base style: core's default control (look radius, bg, ink and a stronger edge) already follows the look, so a base `input` here would only make fields drift from buttons.
// Only paint keys, no padding or height: under centreMaxWidth those move from the label to the control, so a field would be sized differently on emptySite and on a folder site.
export const controlStyle: Node['style'] = {
  focus: { shadow: ring('brand') },
  invalid: { shadow: ring(DESTRUCTIVE_TINT[40].light) },
}

/** The "Posts as" setting every inserted field block shares. */
export const postsSetting: NonNullable<BlockDef['settings']>[number] = {
  key: 'posts',
  label: 'Posts as',
  type: 'select',
  options: ['name', 'email', 'subject', 'message'].map((value) => ({ label: value[0].toUpperCase() + value.slice(1), value })),
  actions: [{ do: 'set', path: '$root.props.name' }],
}

/** A field with the control style. `name` is the posted name (name, email, subject or message); `label` is the node's name, by default the id capitalised. */
export const fieldNode = (id: string, props: Record<string, unknown>, label = id[0].toUpperCase() + id.slice(1)): Node => ({
  id,
  kind: 'field',
  name: label,
  slot: {},
  props: props as Node['props'],
  style: structuredClone(controlStyle),
})
