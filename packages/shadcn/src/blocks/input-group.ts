import type { BlockDef, Node } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { styleOf } from './button.ts'
import { postsSetting } from './control.ts'
import { toggle } from './text-control.ts'

// shadcn.input-group: InputGroup with an InputGroupAddon text and an InputGroupInput, or the input and an InputGroupButton, shadcn v4 (new-york) input-group.tsx at c666d3cf.
// The group is a row: h-9 (36), rounded-md border border-input shadow-xs, dark:bg-input/30. The input is inside it with no border, radius, shadow or ring (rounded-none border-0 shadow-none focus-visible:ring-0).
// Core cannot do `has-[:focus-visible]` (the ring and the ring border of the group when its input has focus): SOURCE.md, Gaps.
const px = (n: number) => ({ n, unit: 'px' as const })
const LINE_20 = 20 / 14

// a group is h-9 with one line of controls: a minimum of 36 (a fixed height would let core's 44 px control spill out of the row without centreMaxWidth), with a 34 px control inside it under centreMaxWidth; has-[>[data-align=block-*]]:h-auto:flex-col and has-[>textarea]:h-auto make it as tall as its content
const group = (fit?: 'column' | 'textarea'): Node['style'] => ({
  base: {
    width: 'fill',
    ...(fit ? {} : { minHeight: px(36) }),
    ...(fit === 'column' ? { align: 'stretch' as const } : { align: 'center' as const }),
    gap: 0,
    border: { width: 1, color: c('input') },
    radius: 8,
    shadow: { style: 'shadcn-shadow-xs' },
  },
  dark: { bg: c('input-30') },
})

// text-sm font-medium text-muted-foreground, py-1.5 and pl-3 (inline-start) or pr-3 (inline-end)
// block-start: px-3 and pt-2.5 (an input is in the group) over the base py-1.5, so 10 above and 6 below; block-end: pb-2.5, 6 above and 10 below
const addon = (text = 'https://', padding: [number, number, number, number] = [6, 0, 6, 12]): Node => ({
  id: 'addon',
  kind: 'text',
  name: 'Addon',
  slot: {},
  props: { level: 'p', runs: [{ text }] },
  style: { base: { size: 14, lineHeight: LINE_20, weight: 500, color: c('muted-foreground'), padding } },
})

// an addon holding an icon: [&>svg:not([class*='size-'])]:size-4, muted-foreground, pl-3 and py-1.5 like the text one
const iconAddon = (): Node => ({
  id: 'iconaddon',
  kind: 'row',
  name: 'Icon addon',
  slot: {},
  style: { base: { align: 'center', justify: 'center', padding: [6, 0, 6, 12] } },
  children: [{ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'search' }, style: { base: { size: 16, width: px(16), minWidth: px(16), color: c('muted-foreground') } } }],
})

// h-9 w-full min-w-0 px-3 py-1 text-base, border-0 rounded-none bg-transparent shadow-none; has-[>[data-align=inline-start]]:[&>input]:pl-2 and inline-end pr-2
// in a column group the input is a flex item of the group's auto height and is as tall as its content and padding, not h-9's 36: 34 px at its 16 px text (shadcn's is 33 from 768 px, where md:text-sm makes the text 14 px: SOURCE.md, Gaps: field-font-floor)
const input = (padding: [number, number, number, number], placeholder: string, column = false): Node => ({
  id: 'input',
  kind: 'field',
  name: 'Input',
  slot: { grow: 1 },
  props: { name: 'name', placeholder },
  style: { base: { minHeight: px(34), ...(column ? { lineHeight: 1 } : {}), padding, border: { width: 0, color: c('input') }, radius: 0, bg: TRANSPARENT } },
})

// InputGroupTextarea: the textarea's string with flex-1 resize-none rounded-none border-0 bg-transparent py-3 shadow-none: min-h-16, px-3 py-3, no border or radius; core's textarea has three rows (SOURCE.md, Gaps: textarea-rows)
const textarea = (): Node => ({
  id: 'input',
  kind: 'field',
  name: 'Textarea',
  slot: { grow: 1 },
  props: { name: 'message', placeholder: 'Message' },
  style: { base: { minHeight: px(64), lineHeight: 24 / 16, padding: [12, 12, 12, 12], border: { width: 0, color: c('input') }, radius: 0, bg: TRANSPARENT } },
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
    // a button in a form submits, and core's `form button[type=submit]` rule gives it a 44 px minimum, a currentColor border and a tinted fill: minHeight 0 and borderWidth 0 cancel the first two (as the form's submit does), and the fill is cleared (the ghost has none). The ghost takes its colour from the addon: text-muted-foreground.
    style: { ...s, base: { ...s.base, color: c('muted-foreground'), bg: TRANSPARENT, size: 14, lineHeight: LINE_20, radius: 5, padding: [8, 8, 8, 8], margin: [0, 4.8, 0, 0], minHeight: px(0), borderWidth: 0 } },
  }
}

const row = (children: Node[], fit?: 'column' | 'textarea'): Node => ({ id: 'root', kind: fit === 'column' ? 'column' : 'row', name: 'Input group', slot: {}, style: group(fit), children })

const DISABLED = { base: { opacity: 0.5 } }

export const inputGroupBlock: BlockDef = {
  id: 'shadcn.input-group',
  version: 1,
  name: 'Input group',
  category: 'forms',
  guide:
    'An input with an addon, as shadcn draws them, in a form. Looks: start (text then input), end (input then button), icon, block-start and block-end (text over or under the input), textarea. Settings: placeholder, required, posts, addon text, button label, disabled, invalid (they draw the look only). No focus ring on the group (core cannot style a parent by its child) and a click on the addon does not focus the input. The button submits the form. Sized on a site with centreMaxWidth.',
  looks: [
    { id: 'start', name: 'Text at the start', tree: row([addon(), input([4, 12, 4, 8], 'example.com')]) },
    { id: 'end', name: 'Button at the end', tree: row([input([4, 8, 4, 12], 'Search...'), action()]) },
    { id: 'icon', name: 'Icon at the start', tree: row([iconAddon(), input([4, 12, 4, 8], 'Search...')]) },
    // has-[>[data-align=block-start]]:[&>input]:pb-3, and block-end pt-3: the input leaves 12 px on the side the addon is on
    { id: 'block-start', name: 'Text above', tree: row([addon('Full name', [10, 12, 6, 12]), input([4, 12, 12, 12], 'John Doe', true)], 'column') },
    { id: 'block-end', name: 'Text below', tree: row([input([12, 12, 4, 12], 'Enter your message', true), addon('120 characters left', [6, 12, 10, 12])], 'column') },
    { id: 'textarea', name: 'Textarea', tree: row([textarea()], 'textarea') },
  ],
  settings: [
    { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: 'input.props.placeholder' }] },
    { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: 'input.props.required' }] },
    { ...postsSetting, actions: [{ do: 'set', path: 'input.props.name' }] },
    { key: 'addon', label: 'Addon text', type: 'text', actions: [{ do: 'set', path: 'addon.props.runs' }] },
    { key: 'action', label: 'Button label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
    toggle('disabled', 'Disabled', DISABLED, {}, ['addon', 'iconaddon', 'input', 'action']),
    toggle('invalid', 'Invalid', { base: { border: { width: 1, color: c('destructive') } } }, { base: { border: { width: 1, color: c('input') } } }),
  ],
}
