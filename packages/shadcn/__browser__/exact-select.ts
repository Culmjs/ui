import type { StyleName } from '../src/styles/index.ts'
import { runIsland } from './run-island.ts'
import { nth, popupPins, popupSuite } from './exact-anchored.ts'

// shadcn.select against packages/base/gate/reference/shadcn[-<style>]/select.html: (rest, disabled, invalid, small with a choice) and select-open.html (the list over the trigger, and under it).
// pinned: focus-visible only; rest and hover are exact
const FOCUS = { 'new-york': { light: 58, dark: 70 }, nova: { light: 84, dark: 99 }, rhea: { light: 42, dark: 54 } }

export function selectSuite(style: StyleName) {
  /** the trigger: the reference's button, the kit's row (the block's second child, after its label) */
  const trigger = (n: number) => `${nth(n)} > [data-slot=select-trigger], ${nth(n)} > :first-child > :nth-child(2):not([data-slot])`
  const list = (n: number) => `${nth(n)} [data-slot=select-content], ${nth(n)} > [popover] > :first-child`
  const open = (n: number) => [`${nth(n)} button`]
  popupSuite(style, {
    block: 'shadcn.select',
    page: 'select',
    blocks: [{ look: 'default' }, { look: 'default', set: { disabled: true as never } }, { look: 'default', set: { invalid: true as never } }, { look: 'default', set: { size: 'sm', value: 'banana' } }],
    // focus-visible: the ring is drawn by the button that lies over the trigger, so the four corner arcs are antialiased twice (the pixels over are on those arcs alone)
    gap: (name, c) => (name === 'rest' && c.state === 'focus-visible' ? FOCUS[style][c.scheme] : undefined),
    cells: [
      { name: 'rest', selector: trigger(1), states: ['rest', 'hover', 'focus-visible'], focus: `${nth(1)} > [data-slot=select-trigger], ${nth(1)} button` },
      { name: 'disabled', selector: trigger(2) },
      { name: 'invalid', selector: trigger(3) },
      { name: 'small', selector: trigger(4) },
    ],
  })
  popupSuite(style, {
    block: 'shadcn.select',
    finish: (html) => runIsland(html, 'select'),
    page: 'select-open',
    margin: [120, 90],
    // nova: antialiasing alone, at the panel's lower corners, where the trigger's edge shows beside it and on the check's stroke (looked at in the gate's own shots, amplified)
    ...(style === 'nova' ? { gap: popupPins({ 'open over the trigger': { light: 34, dark: 11 } }) } : {}),
    blocks: [{ look: 'default', set: { value: 'banana' } }, { look: 'popper', set: { value: 'banana' } }],
    cells: [
      { name: 'open over the trigger', selector: list(1), click: open(1) },
      { name: 'open under the trigger', selector: list(2), click: open(2) },
    ],
  })
  popupSuite(style, {
    block: 'shadcn.select',
    finish: (html) => runIsland(html, 'select'),
    page: 'select-lists',
    margin: [120, 220],
    // nova: as 'open over the trigger' above, antialiasing on the check's stroke and the panel's corners (no pixel is off by more than a few levels but one of the check's)
    ...(style === 'nova' ? { gap: popupPins({ 'open with nothing chosen': { light: 18, dark: 0 } }) } : {}),
    blocks: [{ look: 'groups', set: { position: 'popper' } }, ...(style === 'new-york' ? [] : [{ look: 'default' }])],
    cells: [
      { name: 'open with groups', selector: list(1), click: open(1) },
      ...(style === 'new-york' ? [] : [{ name: 'open with nothing chosen', selector: list(2), click: open(2) }]),
    ],
  })
}
