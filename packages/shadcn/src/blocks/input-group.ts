import type { BlockDef, Color, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, TRANSPARENT, RING_ELSEWHERE } from '../palette.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { postsSetting } from './control.ts'
import { chooseOf, paths, type Layers } from './style.ts'
import { toggle } from './text-control.ts'

// shadcn.input-group: InputGroup with an InputGroupAddon text and an InputGroupInput, or the input and an InputGroupButton, shadcn v4 (new-york) input-group.tsx at c666d3cf; nova and rhea are bases/base/ui/input-group.tsx with their style css. The numbers are the style's table (styles/input-group.ts).
// The group is a row: h-9 (36), rounded-md border border-input shadow-xs, dark:bg-input/30. The input is inside it with no border, radius, shadow or ring (rounded-none border-0 shadow-none focus-visible:ring-0).
// New York cannot do `has-[:focus-visible]` (the ring and the ring border of the group when its input has focus: SOURCE.md, Gaps, group-focus). Nova and Rhea draw it with core's `focusWithin` layer (the group, while anything inside has focus).
const px = (n: number) => ({ n, unit: 'px' as const })
const LINE_20 = 20 / 14
const ring = (color: Color) => ({ x: 0, y: 0, blur: 0, spread: 3, color })

export function inputGroupKit(style: StyleName): BlockDef {
  const v = inputGroupValues[style]
  const { styleOf } = buttonKit(style)

  // a group is h-9 with one line of controls: a minimum of 36 (a fixed height would let core's 44 px control spill out of the row without centreMaxWidth), with a 34 px control inside it under centreMaxWidth; has-[>[data-align=block-*]]:h-auto:flex-col and has-[>textarea]:h-auto make it as tall as its content
  const rest = (fit?: 'column' | 'textarea'): Layers => ({
    base: {
      width: 'fill',
      ...(fit ? {} : { minHeight: px(v.height) }),
      ...(fit === 'column' ? { align: 'stretch' as const } : { align: 'center' as const }),
      gap: 0,
      border: { width: 1, color: v.border },
      radius: v.radius,
      ...(v.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}),
      ...(v.fill.light ? { bg: v.fill.light } : {}),
      ...(v.focus ? { transition: { what: v.focus.transition.what, ms: v.focus.transition.ms, ease: 'smooth' as const } } : {}),
    },
    ...(v.fill.dark ? { dark: { bg: v.fill.dark } } : {}),
    // has-[[data-slot=input-group-control]:focus-visible]:border-ring ring-3 ring-ring/50: while anything in the group has focus (the button too, where shadcn's ring is for the input only)
    ...(v.focus ? { focusWithin: { borderColor: c('ring'), shadow: [ring(v.focus.ring)] } } : {}),
  })
  const group = (fit?: 'column' | 'textarea'): Node['style'] => rest(fit) as Node['style']

  // text-sm font-medium text-muted-foreground, py-1.5 and pl-3 (inline-start) or pr-3 (inline-end)
  // block-start: px-3 and pt-2.5 (an input is in the group) over the base py-1.5, so 10 above and 6 below; block-end: pb-2.5, 6 above and 10 below
  // nova and rhea (a 32 px group): shadcn's input and addon are the group's whole 32 px, over its 1 px border (items-center in a 30 px inner box), so each takes a margin of -1 above and below in a row group
  const tight = v.height < 36
  const lap = { margin: [-1, 0, -1, 0] as [number, number, number, number] }
  const addon = (text = 'https://', padding: [number, number, number, number] = [v.addon.py, 0, v.addon.py, v.addon.inline], over = tight): Node => ({
    id: 'addon',
    kind: 'text',
    name: 'Addon',
    slot: {},
    props: { level: 'p', runs: [{ text }] },
    style: { base: { size: 14, lineHeight: LINE_20, weight: 500, color: c('muted-foreground'), padding, ...(over ? lap : {}) } },
  })

  // an addon holding an icon: [&>svg:not([class*='size-'])]:size-4, muted-foreground, pl-3 and py-1.5 like the text one
  const iconAddon = (): Node => ({
    id: 'iconaddon',
    kind: 'row',
    name: 'Icon addon',
    slot: {},
    style: { base: { align: 'center', justify: 'center', padding: [v.addon.py, 0, v.addon.py, v.addon.inline], ...(tight ? lap : {}) } },
    children: [{ id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'search' }, style: { base: { size: 16, width: px(16), minWidth: px(16), color: c('muted-foreground') } } }],
  })

  // h-9 w-full min-w-0 px-3 py-1 text-base, border-0 rounded-none bg-transparent shadow-none; has-[>[data-align=inline-start]]:[&>input]:pl-2 and inline-end pr-2
  // nova and rhea (a 32 px group): at the 16 px text a line of the input and its padding is taller than the 30 px inside the group, so the line is 1 (the text is centred in the control either way)
  // in a column group the input is a flex item of the group's auto height and is as tall as its content and padding, not h-9's 36: 34 px at its 16 px text (shadcn's is 33 from 768 px, where md:text-sm makes the text 14 px: SOURCE.md, Gaps: field-font-floor)
  const input = (padding: [number, number, number, number], placeholder: string, column = false): Node => ({
    id: 'input',
    kind: 'field',
    name: 'Input',
    slot: { grow: 1 },
    props: { name: 'name', placeholder },
    // `text-base md:text-sm` (14 px from 768 px up, the md layer is 16) and `placeholder:text-muted-foreground`
    // shortcut: a ring nothing shows, so core lets the outline go while an ancestor draws the real one (gap focus-mark-on-ancestor); drop it when core counts an ancestor's focusWithin ring
    style: { base: { minHeight: px(tight && !column ? v.height : v.height - 2), ...(tight && !column ? lap : {}), ...(column || tight ? { lineHeight: 1 } : {}), input: { size: 14 }, placeholder: c('muted-foreground'), padding, border: { width: 0, color: c('input') }, radius: 0, bg: TRANSPARENT }, md: { input: { size: 16 } }, ...(v.focus ? { focus: RING_ELSEWHERE } : {}) },
  })

  // InputGroupTextarea: the textarea's string with flex-1 resize-none rounded-none border-0 bg-transparent py-3 shadow-none: min-h-16, px-3 py-3, no border or radius; core's textarea has three rows (SOURCE.md, Gaps: textarea-rows)
  const textarea = (): Node => ({
    id: 'input',
    kind: 'field',
    name: 'Textarea',
    slot: { grow: 1 },
    props: { name: 'message', placeholder: 'Message' },
    style: { base: { minHeight: px(64), lineHeight: 24 / 16, input: { size: 14 }, placeholder: c('muted-foreground'), padding: [v.textarea.py, v.textarea.px, v.textarea.py, v.textarea.px], border: { width: 0, color: c('input') }, radius: 0, bg: TRANSPARENT }, md: { input: { size: 16 } }, ...(v.focus ? { focus: RING_ELSEWHERE } : {}) },
  })

  // InputGroupButton: variant ghost, h-6 gap-1 px-2 rounded-[calc(var(--radius)-5px)] text-sm, and the default size's py-2 (new-york; nova and rhea have none); the addon's pr-3 and has-[>button]:mr-[-0.45rem] leave it 4.8 px from the edge (nova and rhea: pr-2 and -0.3rem, 3.2 px)
  const action = (): Node => {
    const s = styleOf('ghost', 'xs')
    return {
      id: 'action',
      kind: 'button',
      name: 'Action',
      slot: {},
      props: { label: 'Search' },
      // a button in a form submits, and core's `form button[type=submit]` rule gives it a 44 px minimum, a currentColor border and a tinted fill: minHeight 0 and borderWidth 0 cancel the first two (as the form's submit does; nova and rhea keep their own 1 px transparent border), and the fill is cleared (the ghost has none). The ghost takes its colour from the addon: text-muted-foreground.
      style: {
        ...s,
        base: { ...s.base, color: c('muted-foreground'), bg: TRANSPARENT, size: 14, lineHeight: LINE_20, radius: v.button.radius, padding: [v.button.py, v.button.px, v.button.py, v.button.px], margin: [0, v.buttonEdge, 0, 0], minHeight: px(0), ...(style === 'new-york' ? { borderWidth: 0 } : {}) },
      },
    }
  }

  const row = (children: Node[], fit?: 'column' | 'textarea'): Node => ({ id: 'root', kind: fit === 'column' ? 'column' : 'row', name: 'Input group', slot: {}, style: fit === 'column' ? group(fit) : { ...group(fit), phone: { direction: 'row' } }, children })

  const { px: ipx, near, py: ipy, blockGap } = v.input
  const A = v.addon
  const DISABLED = { base: { opacity: 0.5 } }
  // nova: the group itself goes to input/50 (dark /80) at half opacity too, and its own fill is what `off` puts back
  const df = v.disabledFill
  const groupDisabled: Layers = df ? { base: { opacity: 0.5, bg: df.light }, dark: { bg: df.dark } } : {}
  const groupDisabledOff: Layers = df ? { base: { bg: v.fill.light ?? TRANSPARENT }, ...(v.fill.dark ? { dark: { bg: v.fill.dark } } : {}) } : {}
  // aria-invalid on the control: border-destructive, and (nova, rhea) ring-3 ring-destructive/20 (dark /40) at rest and while focused
  const invalidOn: Layers = {
    base: { border: { width: 1, color: c('destructive') }, ...(v.invalidRing ? { shadow: [ring(DESTRUCTIVE_TINT[20].light)] } : {}) },
    ...(v.invalidRing ? { dark: { shadow: [ring(DESTRUCTIVE_TINT[40].dark)] } } : {}),
    ...(v.focus ? { focusWithin: { borderColor: c('destructive'), shadow: [ring(DESTRUCTIVE_TINT[20].light)] } } : {}),
  }
  const invalidOff: Layers = {
    base: { border: { width: 1, color: v.border } },
    ...(v.focus ? { focusWithin: { borderColor: c('ring'), shadow: [ring(v.focus.ring)] } } : {}),
  }
  // the group's ring at rest (nova, rhea) does not change on focus, as in shadcn: the input of an invalid group keeps the browser's line, in the ring's colour
  const groupInvalid = toggle('invalid', 'Invalid', invalidOn, invalidOff)
  const lineOf = (outline: unknown) => (v.focus && v.invalidRing ? paths({ focus: { outline } } as Layers, 'input') : {})
  const invalid: typeof groupInvalid = { ...groupInvalid, actions: [{ do: 'choose', options: chooseOf({ true: { ...paths(invalidOn, '$root'), ...lineOf({ color: c('ring') }) }, false: { ...paths(invalidOff, '$root'), ...lineOf('none') } }), default: 'false' }] }
  // the old layers were `{ base: { border: { width: 1, color: c('input') } } }` in new-york: v.border is c('input') there

  const kids = toggle('disabled', 'Disabled', DISABLED, {}, ['addon', 'iconaddon', 'input', 'action'])
  // the group's own fill rides on the input's action (every look has an input), so the setting has the same four actions as New York's
  const disabled: typeof kids = df
    ? {
        ...kids,
        actions: ['addon', 'iconaddon', 'input', 'action'].map((node) => ({
          do: 'choose' as const,
          options: chooseOf({
            true: { ...paths(DISABLED, node), ...(node === 'input' ? paths(groupDisabled, '$root') : {}) },
            false: node === 'input' ? paths(groupDisabledOff, '$root') : {},
          }),
          default: 'false',
        })),
      }
    : kids

  return {
    id: 'shadcn.input-group',
    version: 2,
    name: 'Input group',
    category: 'forms',
    guide:
      `An input with an addon, as shadcn draws them, in a form. Looks: start (text then input), end (input then button), icon, block-start and block-end (text over or under the input), textarea. Settings: placeholder, required, posts, addon text, button label, disabled, invalid (they draw the look only). ${v.focus ? 'The group takes its ring while anything in it has focus' : 'No focus ring on the group (core cannot style a parent by its child)'} and a click on the addon does not focus the input. The button submits the form.`,
    looks: [
      { id: 'start', name: 'Text at the start', tree: row([addon(), input([ipy, ipx, ipy, near], 'example.com')]) },
      { id: 'end', name: 'Button at the end', tree: row([input([ipy, near, ipy, ipx], 'Search...'), action()]) },
      { id: 'icon', name: 'Icon at the start', tree: row([iconAddon(), input([ipy, ipx, ipy, near], 'Search...')]) },
      // has-[>[data-align=block-start]]:[&>input]:pb-3, and block-end pt-3: the input leaves 12 px on the side the addon is on
      { id: 'block-start', name: 'Text above', tree: row([addon('Full name', [A.blockStart, A.blockX, A.py, A.blockX], false), input([ipy, ipx, blockGap, ipx], 'John Doe', true)], 'column') },
      { id: 'block-end', name: 'Text below', tree: row([input([blockGap, ipx, ipy, ipx], 'Enter your message', true), addon('120 characters left', [A.py, A.blockX, A.blockEnd, A.blockX], false)], 'column') },
      { id: 'textarea', name: 'Textarea', tree: row([textarea()], 'textarea') },
    ],
    settings: [
      { key: 'placeholder', label: 'Placeholder', type: 'text', actions: [{ do: 'set', path: 'input.props.placeholder' }] },
      { key: 'required', label: 'Required', type: 'switch', actions: [{ do: 'set', path: 'input.props.required' }] },
      postsSetting('input.props.post'),
      { key: 'addon', label: 'Addon text', type: 'text', actions: [{ do: 'set', path: 'addon.props.runs' }] },
      { key: 'action', label: 'Button label', type: 'text', actions: [{ do: 'set', path: 'action.props.label' }] },
      disabled,
      invalid,
    ],
  }
}

export const inputGroupBlock: BlockDef = inputGroupKit('new-york')
