import type { Node } from '@culmjs/core'
import { DANGER } from '../tokens.ts'

// The one field style every form block uses. Only paint keys and the `input` object, no padding or height: under centreMaxWidth those move from the label to the control, so a field would be sized differently on emptySite and on a folder site.
// `input.border` is a colour only (core draws it 1 px), so focus and invalid lay a full border on the control.
export const controlStyle: Node['style'] = {
  base: { input: { bg: 'bg', color: 'ink', border: 'line', radius: 10 } },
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
