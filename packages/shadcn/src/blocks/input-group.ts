import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import { styleOf } from './button.ts'
import { postsSetting } from './control.ts'
import { toggle } from './text-control.ts'

// shadcn.input-group: InputGroup with an InputGroupAddon text and an InputGroupInput, or the input and an InputGroupButton, shadcn v4 (new-york) input-group.tsx at c666d3cf.
// The group is a row: h-9 (36), rounded-md border border-input shadow-xs, dark:bg-input/30. The input is inside it with no border, radius, shadow or ring (rounded-none border-0 shadow-none focus-visible:ring-0).
// Core cannot do `has-[:focus-visible]` (the ring and the ring border of the group when its input has focus) and has no transparent colour (the input keeps the page's own fill): SOURCE.md, Gaps.
const px = (n: number) => ({ n, unit: 'px' as const })
const LINE_20 = 20 / 14

// dark:bg-input/30 is on the group in shadcn. The input's fill here is opaque (a node has no transparent colour), so it would hide the group's: in dark each child carries the fill itself and the group none (SOURCE.md, Gaps: transparent-fill).
const group = (): Node['style'] => ({
  base: { width: 'fill', height: px(36), gap: 0, align: 'center', overflow: 'clip', border: { width: 1, color: c('input') }, radius: 8, shadow: { style: 'shadcn-shadow-xs' } },
})
const dark = { dark: { bg: c('input-30') } }

// text-sm font-medium text-muted-foreground, py-1.5 and pl-3 (inline-start) or pr-3 (inline-end)
const addon = (): Node => ({
  id: 'addon',
  kind: 'text',
  name: 'Addon',
  slot: {},
  props: { level: 'p', runs: [{ text: 'https://' }] },
  style: { base: { size: 14, lineHeight: LINE_20, weight: 500, color: c('muted-foreground'), padding: [6, 0, 6, 12] }, ...dark },
})

// h-9 w-full min-w-0 px-3 py-1 text-base, border-0 rounded-none bg-transparent shadow-none; 34 px here, not 36: shadcn's input overflows the group's 34 px content box by a pixel at the top and bottom, which an opaque fill would paint over the group's border; has-[>[data-align=inline-start]]:[&>input]:pl-2 and inline-end pr-2
const input = (padding: [number, number, number, number], placeholder: string): Node => ({
  id: 'input',
  kind: 'field',
  name: 'Input',
  slot: { grow: 1 },
  props: { name: 'name', placeholder },
  style: { base: { height: px(34), padding, border: { width: 0, color: c('input') }, radius: 0, bg: c('background') }, ...dark },
})

// InputGroupButton: variant ghost, h-6 gap-1 px-2 rounded-[calc(var(--radius)-5px)] text-sm, and the default size's py-2; the addon's pr-3 and has-[>button]:mr-[-0.45rem] leave it 4.8 px from the edge
const action = (): Node => {
  const s = styleOf('ghost', 'xs')
  return {
    id: 'action',
    kind: 'button',
    name: 'Action',
    slot: {},
    props: { label: 'Search' },
    // a button in a form submits, and core's `form button[type=submit]` rule gives it a 44 px minimum, a currentColor border and a tinted fill: minHeight 0 and borderWidth 0 cancel the first two (as the form's submit does), and the fill is the page's own (a node has no transparent colour; the ghost has none). The ghost takes its colour from the addon: text-muted-foreground.
    style: { ...s, base: { ...s.base, color: c('muted-foreground'), bg: c('background'), size: 14, lineHeight: LINE_20, radius: 5, padding: [8, 8, 8, 8], margin: [0, 4.8, 0, 0], minHeight: px(0), borderWidth: 0 }, dark: { bg: c('input-30') } },
  }
}

const row = (children: Node[]): Node => ({ id: 'root', kind: 'row', name: 'Input group', slot: {}, style: group(), children })

const DISABLED = { base: { opacity: 0.5 } }

export const inputGroupBlock: BlockDef = {
  id: 'shadcn.input-group',
  version: 1,
  name: 'Input group',
  category: 'forms',
  guide:
    'An input with an addon, as shadcn draws them: a 36 px row holding text and an input (look start), or an input and a button (look end). It goes inside a shadcn.form. Settings: placeholder, required, posts, addon text (start), button label (end), disabled and invalid (they draw the look only). The group does not ring on focus: core cannot style a parent by its child\'s focus. The button submits the form. Needs centreMaxWidth.',
  looks: [
    { id: 'start', name: 'Text at the start', tree: row([addon(), input([4, 12, 4, 8], 'example.com')]) },
    { id: 'end', name: 'Button at the end', tree: row([input([4, 8, 4, 12], 'Search...'), action()]) },
  ],
  settings: [
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: 'input.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: 'input.props.required' }] },
    { ...postsSetting, actions: [{ do: 'set', path: 'input.props.name' }] },
    { key: 'addon', label: 'Addon text', type: 'text', actions: [{ do: 'set', path: 'addon.props.runs' }] },
    { key: 'action', label: 'Button label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
    toggle('disabled', 'Disabled', DISABLED, {}, ['addon', 'input', 'action']),
    toggle('invalid', 'Invalid', { base: { border: { width: 1, color: c('destructive') } } }, { base: { border: { width: 1, color: c('input') } } }),
  ],
}
