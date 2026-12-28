import type { StyleName } from '../src/styles/index.ts'
import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// shadcn.select against packages/base/gate/reference/shadcn[-<style>]/select.html: (rest, disabled, invalid, small with a choice) and select-open.html (the list over the trigger, and under it).
export function selectSuite(style: StyleName) {
  /** the trigger: the reference's button, the kit's row (the block's second child, after its label) */
  const trigger = (n: number) => `${nth(n)} > [data-slot=select-trigger], ${nth(n)} > :nth-child(2):not([data-slot])`
  const list = (n: number) => `${nth(n)} [data-slot=select-content], ${nth(n)} > [popover] > *`
  const open = (n: number) => [`${nth(n)} [commandfor]`]
  popupSuite(style, {
    block: 'shadcn.select',
    page: 'select',
    blocks: [{ look: 'default' }, { look: 'default', set: { disabled: true as never } }, { look: 'default', set: { invalid: true as never } }, { look: 'default', set: { size: 'sm', value: 'banana' } }],
    cells: [
      { name: 'rest', selector: trigger(1), states: ['rest', 'hover'] },
      { name: 'disabled', selector: trigger(2) },
      { name: 'invalid', selector: trigger(3) },
      { name: 'small', selector: trigger(4) },
    ],
  })
  popupSuite(style, {
    block: 'shadcn.select',
    page: 'select-open',
    margin: [120, 90],
    // nova, light: 29 px of 3 to 7 levels, the ring's antialiasing at the panel's lower corners and where the trigger's edge shows through it (measured from the gate's own shots; the panel unclipped read 36)
    ...(style === 'nova' ? { gap: popupPins({ 'open over the trigger': { light: 29, dark: 0 } }) } : {}),
    blocks: [{ look: 'default', set: { value: 'banana' } }, { look: 'popper', set: { value: 'banana' } }],
    cells: [
      { name: 'open over the trigger', selector: list(1), click: open(1) },
      { name: 'open under the trigger', selector: list(2), click: open(2) },
    ],
  })
}
