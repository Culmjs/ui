import type { Node } from '@culmjs/core'
import { DANGER } from '../tokens.ts'

// The one field style every form block uses. No base style: core's default control (look radius, bg, ink and a stronger edge) already follows the look, so a base `input` here would only make fields drift from buttons.
// Only paint keys, no padding or height: under centreMaxWidth those move from the label to the control, so a field would be sized differently on emptySite and on a folder site.
export const controlStyle: Node['style'] = {
  focus: { border: { width: 2, color: 'brand' } },
  invalid: { border: { width: 2, color: DANGER.bg } },
}

/** A field with the control style. `name` is the posted name (name, email, subject or message). */
export const fieldNode = (id: string, props: Record<string, unknown>): Node => ({
  id,
  kind: 'field',
  name: id[0].toUpperCase() + id.slice(1),
  slot: {},
  props: props as Node['props'],
  style: structuredClone(controlStyle),
})
