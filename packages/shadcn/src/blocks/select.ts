import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { alpha, c, DESTRUCTIVE_TINT, ringOf, TRANSPARENT } from '../palette.ts'
import { DESTRUCTIVE_50_DARK } from '../styles/text-control.ts'
import { selectValues } from '../styles/select.ts'
import type { StyleName } from '../styles/index.ts'
import { px, text } from './chart-parts.ts'
import { mirrored } from './mirror.ts'
import { menuItemParts } from './menu-item.ts'
import { checkIcon, optionRow } from './select-parts.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'
import { chooseOf, paths } from './style.ts'

// shadcn.select (ui/select.tsx): a trigger row that shows the chosen item's words, a button over it that opens a popover of item buttons, and card states that hold the choice.
// The list opens with the chosen item over the trigger, as shadcn's `alignItemWithTrigger` does: the popover is anchored under the trigger and moved up by where that item sits in it (`when`, one layer for each item).
// Named gaps (select-no-post needs a script, planned): select-no-typeahead, select-open-keys, select-scroll-arrows, select-align-long, select-align-top.

export type Item = { value: string; label: string; disabled?: boolean }
export type Group = { label?: string; items: Item[] }
type Spec = { groups: Group[]; placeholder: string; width: number; value?: string; /** base and rhea's demos list the placeholder as an item of value none */ nullItem?: boolean; error?: string; /** drawn mirrored */ rtl?: boolean }

/** A state holds 16 values and a node 16 `when` layers: above this the list only opens under the trigger. */
export const ALIGN_MAX = 16
/** `min-w-36` of the list */
const MIN_WIDTH = 144
const SEPARATOR = 9
const LONG = 384

const stateOf = (g: number) => `g${g + 1}`
const valuesOf = (s: Spec) => s.groups.flatMap((g) => g.items.map((i) => i.value))

/** Nodes shown only while every state of `states` is none: a `when` layer takes one state, so they are nested. */
const whileNone = (id: string, states: string[], child: Node): Node =>
  states.reduceRight<Node>(
    (kid, state, i) => ({ id: `${id}${i}`, kind: 'column', name: 'While none chosen', slot: {}, style: { base: { hidden: true }, when: [{ state, is: 'none', decl: { hidden: false } }] }, children: [kid] }) as Node,
    child,
  )

/** The words of one value in the trigger: shown while `state` is `value`. */
const shown = (n: Node, state: string, value: string): Node => ({ ...n, style: { ...n.style, base: { ...(n.style!.base as object), hidden: true }, when: [{ state, is: value, decl: { hidden: false } }] } }) as Node

function tree(style: StyleName, spec: Spec): Node {
  const v = selectValues[style]
  const t = v.trigger
  const states = spec.groups.map((_, g) => stateOf(g))
  const chosen = spec.value ?? 'none'
  const body = { size: 14, lineHeight: 20 / 14 }
  const menu = menuItemParts({ gap: v.item.gap, px: v.item.left, py: v.item.py, radius: v.item.radius }, v.item.h, body, { bg: c('accent'), fg: c('accent-foreground') })
  const words = (id: string, s: string, color?: ReturnType<typeof c>) => text(id, 'p', s, { size: 14, lineHeight: 20 / 14, margin: 0, nowrap: true, ...(color ? { color } : {}) })
  const muted = c('muted-foreground')
  // shadcn's value is `line-clamp-1`: a long one is cut inside the trigger, on a centred site too
  const clamped = (n: Node): Node => ({ ...n, style: { ...n.style, base: { ...(n.style!.base as object), nowrap: false, clampLines: 1, minWidth: px(0) } } }) as Node
  // the list opens with the chosen row under the resting pointer, which base-ui lights: a `hover` fill beside the menu's focus fill (the menus leave it out; here a keyboard move after a mouse open can light two rows)
  const itemRow: typeof menu.itemRow = (...a) => { const r = menu.itemRow(...a); return a[2] ? r : ({ ...r, style: { ...r.style, hover: { bg: c('accent'), color: c('accent-foreground') } } } as Node) }

  // the choice: the words of every item (hidden but the chosen), and the placeholder while no group has a choice
  const value: Node = {
    id: 'val',
    kind: 'column',
    name: 'Value',
    slot: {},
    style: { base: { overflow: 'clip', minWidth: px(0) } },
    children: [
      whileNone('none', states, clamped(words('ph', spec.placeholder, muted))),
      ...spec.groups.flatMap((g, gi) => g.items.map((it, i) => shown(clamped(words(`v${gi}x${i}`, it.label)), stateOf(gi), it.value))),
    ],
  }
  const ringAt = (color: ReturnType<typeof alpha> | string) => [{ x: 0, y: 0, blur: 0, spread: 3, color }]
  const trigger: Node = {
    id: 'trigger',
    kind: 'row',
    name: 'Trigger',
    slot: {},
    style: {
      phone: { direction: 'row' },
      base: {
        direction: 'row', position: 'relative', align: 'center', justify: 'start', width: 'fill', height: px(t.h), radius: t.radius, padding: [0, t.right + 16 + t.gap, 0, t.left],
        border: { width: 1, color: t.filled ? TRANSPARENT : c('input') },
        transition: { ...t.transition, ease: 'smooth' },
        ...(t.filled ? { bg: c('input-50') } : {}),
        ...(t.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}),
      },
      ...(t.filled ? {} : { dark: { bg: c('input-30') } }),
      ...(t.darkHover ? { darkHover: { bg: c('input-50') } } : {}),
    } as never,
    children: [
      value,
      // the button is the whole trigger (1 px out, over its border) and draws the chevron and the focus ring; the list is anchored to it
      {
        id: 'btn',
        kind: 'button',
        name: 'Open',
        slot: {},
        props: { label: spec.placeholder, command: 'toggle-popover', opens: 'list', icon: 'chevron-down', iconOnly: true },
        style: {
          base: {
            position: 'absolute', inset: { left: px(-1), top: px(-1), right: px(-1), bottom: px(-1) }, radius: t.radius, bg: TRANSPARENT, justify: 'end', padding: [0, t.right, 0, 0], iconSize: 16,
            color: style === 'new-york' ? alpha('muted-foreground', 0.5) : muted, border: { width: 1, color: TRANSPARENT }, transition: { ...t.transition, ease: 'smooth' },
          },
          focus: { borderColor: c('ring'), outline: 'none', shadow: ringAt(c(t.ring)) },
        } as never,
      },
    ],
  }

  const parts = { ...menu, itemRow }
  const top = (v.item.h - 16) / 2
  // new-york's rule for an svg with no colour of its own reaches the check too
  const tickColor = style === 'new-york' ? muted : undefined
  // new-york centres the 16 px check on a 14 px holder at `right-2`
  const tickEnd = style === 'new-york' ? 7 : 8
  const row = (it: Item, gi: number, i: number): Node => {
    const id = `i${gi}x${i}`
    return optionRow(parts, { id, hitId: `${id}b`, label: it.label, popover: 'list', left: v.item.left, disabled: it.disabled, set: states.map((state, k) => ({ set: state, to: k === gi ? it.value : 'none' })), marks: [checkIcon(`${id}c`, top, { state: stateOf(gi), is: it.value }, tickColor, tickEnd)] })
  }
  const nullRow = (): Node => optionRow(parts, { id: 'n', hitId: 'nb', label: spec.placeholder, popover: 'list', left: v.item.left, set: states.map((state) => ({ set: state, to: 'none' })), marks: [whileNone('ncw', states, checkIcon('nc', top, undefined, tickColor, tickEnd))] })
  const list: Node[] = spec.groups.flatMap((g, gi): Node[] => [
    ...(gi ? [{ id: `sep${gi}`, kind: 'box', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, 0, 4, 0], bg: c('border') } } } as Node] : []),
    {
      id: `group${gi}`,
      kind: 'column',
      name: 'Group',
      slot: {},
      style: { base: { padding: v.list.groupPad } },
      children: [
        ...(g.label ? [text(`group${gi}l`, 'p', g.label, { size: 12, lineHeight: 16 / 12, margin: 0, nowrap: true, color: muted, padding: [v.label.py, v.label.px, v.label.py, v.label.px] })] : []),
        ...(gi === 0 && spec.nullItem ? [nullRow()] : []),
        ...g.items.map((it, i) => row(it, gi, i)),
      ],
    } as Node,
  ])
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring').light }
  // the popover is only the box core places (and flips); the panel in it draws the list, so it can stand higher than its box
  const panel: Node = {
    id: 'panel',
    kind: 'column',
    name: 'Panel',
    slot: {},
    style: {
      base: {
        padding: v.list.pad, radius: v.list.radius, bg: c('popover'), color: c('popover-foreground'), overflow: 'clip',
        ...(v.list.border ? { border: { width: 1, color: c('border') }, shadow: shadowOf(v.list.shadow) } : { shadow: [ring, ...shadowOf(v.list.shadow)] }),
      } as Decl,
      ...(style === 'new-york' ? {} : { dark: { shadow: [{ ...ring, color: alpha('foreground', 0.1) }, ...shadowOf(v.list.shadow)] } }),
    } as never,
    children: list,
  }
  const pop: Node = { id: 'list', kind: 'column', name: 'Content', slot: {}, props: { layer: 'popover-auto', keys: 'arrows' }, style: { base: { padding: 0, overflow: 'visible' } }, children: [panel] }
  const root = {
    id: 'root',
    kind: 'column',
    name: 'Select',
    slot: {},
    state: states.map((name, g) => ({ name, values: ['none', ...spec.groups[g]!.items.map((i) => i.value)], initial: spec.groups[g]!.items.some((i) => i.value === chosen) ? chosen : 'none' })),
    style: { base: { gap: 8, width: px(spec.width) } },
    children: [
      { ...words('lb', ' '), style: { base: { hidden: true, size: 14, lineHeight: 1.375, weight: 500, margin: 0 } } } as Node,
      trigger,
      { ...words('err', spec.error ?? 'Please choose an item.', c('destructive')), style: { base: { hidden: true, size: 14, lineHeight: 20 / 14, margin: 0, color: c('destructive') } } } as Node,
      pop,
    ],
  } as Node
  return place(style, spec.rtl ? mirrored(root) : root, 'aligned')
}
/** the mirrored look, told by its label's alignment */
const isRtl = (root: Node) => base(find(root, 'lb')!).textAlign === 'end'

const find = (n: Node, id: string): Node | undefined => (n.id === id || n.id.endsWith(`.${id}`) ? n : n.children?.reduce<Node | undefined>((out, k) => out ?? find(k, id), undefined))
const base = (n: Node) => n.style!.base as Record<string, any>

/** Where each item's row starts in the panel, from its top, the value the row sets (none: the placeholder's own row), and the panel's height. */
function measure(style: StyleName, panel: Node): { rows: { state?: string; value: string; top: number }[]; height: number } {
  const v = selectValues[style]
  const rows: { state?: string; value: string; top: number }[] = []
  let y = v.list.border + v.list.pad
  for (const part of panel.children ?? []) {
    if (part.name === 'Separator') { y += SEPARATOR; continue }
    y += v.list.groupPad
    for (const k of part.children ?? []) {
      if (k.kind === 'text') { y += v.label.h; continue }
      const set = k.children!.at(-1)!.on!.find((a) => (a.do as { to: string }).to !== 'none')?.do as { set: string; to: string } | undefined
      rows.push({ ...(set ? { state: set.set, value: set.to } : { value: 'none' }), top: y })
      y += v.item.h
    }
    y += v.list.groupPad
  }
  return { rows, height: y + v.list.pad + v.list.border }
}

/**
 * Writes the list's place from the tree: over the trigger (`aligned`), or under it as shadcn's `alignItemWithTrigger={false}`.
 * Aligned: the panel is moved up by where the chosen item sits in it, and the popover's box is as tall as what of the list hangs under the trigger (4 px more). So the browser flips the box exactly when that part does not fit, and the flipped list stands 4 px over the trigger.
 */
function place(style: StyleName, root: Node, mode: 'aligned' | 'popper'): Node {
  const v = selectValues[style]
  const pop = find(root, 'list')!
  const panel = find(root, 'panel')!
  const { rows, height } = measure(style, panel)
  const h = base(find(root, 'trigger')!).height.n as number
  const narrow = (base(root).width.n as number) < MIN_WIDTH
  const long = rows.filter((i) => i.value !== 'none').length > ALIGN_MAX
  const width = narrow ? { width: px(MIN_WIDTH) } : {}
  const fit = narrow ? {} : { width: 'button' as const }
  // the mirrored list: a narrow one grows past the trigger's left, and the nudge goes the other way
  const rtl = isRtl(root)
  const align = rtl && narrow ? 'end' as const : 'start' as const
  const nudge = rtl ? -v.nudge : v.nudge
  const { maxHeight: _h, move: _m, ...looks } = base(panel)
  const bare = { padding: 0, overflow: 'visible' as const }
  pop.style = { ...pop.style }
  panel.style = { ...panel.style }
  delete pop.style.when
  delete panel.style.when
  delete pop.style.open
  if (mode === 'popper' || long) {
    const p = anchoredPlace('bottom', 'center', 4)
    panel.style.base = { ...looks, ...(long ? { maxHeight: px(LONG), overflow: 'scroll-y', scrollbar: 'thin' } : { overflow: 'clip' }) } as Decl
    pop.style.base = { ...bare, ...width, ...p.base, anchor: { ...p.base.anchor!, ...fit }, transition: { what: 'all', ms: style === 'new-york' ? 150 : 100, ease: 'ease', opening: true } } as Decl
    pop.style.open = p.open
    return root
  }
  const at = (top: number) => {
    const up = h / 2 + v.item.h / 2 + top
    return { box: px(Math.max(0, height - up + 4)), move: { x: px(nudge), y: px(-up) } }
  }
  const first = at(rows[0]!.top)
  panel.style.base = { ...looks, overflow: 'clip', move: first.move } as Decl
  pop.style.base = { ...bare, ...width, anchor: { side: 'bottom', align, ...fit }, height: first.box } as Decl
  const chosen = rows.filter((i) => i.state)
  pop.style.when = chosen.map((i) => ({ state: i.state!, is: i.value, decl: { height: at(i.top).box } }))
  panel.style.when = chosen.map((i) => ({ state: i.state!, is: i.value, decl: { move: at(i.top).move } }))
  return root
}
const modeOf = (root: Node) => (base(find(root, 'list')!).anchor.align === 'center' ? 'popper' : 'aligned')

const fruits = (...names: string[]): Item[] => names.map((label) => ({ value: label.toLowerCase().replace(/ /g, '-'), label }))
const zones = (label: string, names: [string, string][]): Group => ({ label, items: names.map(([value, l]) => ({ value, label: l })) })
const SCROLLABLE: Group[] = [
  zones('North America', [['est', 'Eastern Standard Time'], ['cst', 'Central Standard Time'], ['mst', 'Mountain Standard Time'], ['pst', 'Pacific Standard Time'], ['akst', 'Alaska Standard Time'], ['hst', 'Hawaii Standard Time']]),
  zones('Europe & Africa', [['gmt', 'Greenwich Mean Time'], ['cet', 'Central European Time'], ['eet', 'Eastern European Time'], ['west', 'Western European Summer Time'], ['cat', 'Central Africa Time'], ['eat', 'East Africa Time']]),
  zones('Asia', [['msk', 'Moscow Time'], ['ist', 'India Standard Time'], ['cst-china', 'China Standard Time'], ['jst', 'Japan Standard Time'], ['kst', 'Korea Standard Time'], ['ist-indonesia', 'Indonesia Central Standard Time']]),
  zones('Australia & Pacific', [['awst', 'Australian Western Standard Time'], ['acst', 'Australian Central Standard Time'], ['aest', 'Australian Eastern Standard Time'], ['nzst', 'New Zealand Standard Time'], ['fjt', 'Fiji Time']]),
  zones('South America', [['art', 'Argentina Time'], ['bot', 'Bolivia Time'], ['brt', 'Brasilia Time'], ['clt', 'Chile Standard Time']]),
]
/** new-york's docs write each zone's letters after its name */
const withLetters = (groups: Group[]): Group[] => groups.map((g) => ({ ...g, items: g.items.map((i) => ({ value: i.value, label: `${i.label} (${i.value.split('-')[0]!.toUpperCase()})` })) }))

function looks(style: StyleName): Record<'default' | 'popper' | 'rtl' | 'groups' | 'scrollable', { name: string; spec: Spec }> {
  const ny = style === 'new-york'
  // select-rtl's words (examples/base/select-rtl.tsx); the values are the other looks'
  const ar = (pairs: [string, string][]): Item[] => pairs.map(([value, label]) => ({ value, label }))
  const demo: Spec = { error: 'Please select a fruit.', placeholder: 'Select a fruit', width: ny ? 180 : 192, nullItem: !ny, groups: [{ label: 'Fruits', items: fruits('Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple') }] }
  return {
    default: { name: 'Default', spec: demo },
    popper: { name: 'Under the trigger', spec: demo },
    rtl: { name: 'Right to left', spec: { rtl: true, placeholder: 'اختر فاكهة', error: '\u200fيرجى اختيار فاكهة.', width: 128, groups: [{ label: 'الفواكه', items: ar([['apple', 'تفاح'], ['banana', 'موز'], ['blueberry', 'توت أزرق'], ['grapes', 'عنب'], ['pineapple', 'أناناس']]) }, { label: 'الخضروات', items: ar([['carrot', 'جزر'], ['broccoli', 'بروكلي'], ['spinach', 'سبانخ']]) }] } },
    groups: { name: 'Groups', spec: { placeholder: 'Select a fruit', width: ny ? 180 : 192, groups: [{ label: 'Fruits', items: fruits('Apple', 'Banana', 'Blueberry') }, { label: 'Vegetables', items: fruits('Carrot', 'Broccoli', 'Spinach') }] } },
    scrollable: { name: 'Scrollable', spec: { placeholder: 'Select a timezone', width: ny ? 280 : 256, groups: ny ? withLetters(SCROLLABLE) : SCROLLABLE } },
  }
}

const set = (root: Node, f: (next: Node) => void): Node => {
  const next = structuredClone(root)
  f(next)
  return next
}
const valueNodes = (root: Node) => ({ root, states: root.state!, values: root.state!.flatMap((s) => (s.values as string[]).filter((x) => x !== 'none')) })

function fns(style: StyleName): Record<string, SettingFn> {
  const v = selectValues[style]
  const runs = (n: Node) => ((n.props as { runs?: { text: string }[] }).runs?.[0]?.text ?? '')
  return {
    'shadcn.select.label': {
      read: (root) => runs(find(root, 'lb')!).trim(),
      apply: (root, value) => set(root, (next) => {
        const n = find(next, 'lb')!
        const s = String(value).trim()
        ;(n.props as { runs: unknown }).runs = [{ text: s || ' ' }]
        base(n).hidden = !s
      }),
    },
    'shadcn.select.placeholder': {
      read: (root) => runs(find(root, 'ph')!),
      apply: (root, value) => set(root, (next) => {
        const s = String(value)
        ;(find(next, 'ph')!.props as { runs: unknown }).runs = [{ text: s }]
        ;(find(next, 'btn')!.props as { label: string }).label = s
        const row = find(next, 'n')
        if (row) { row.name = s; (find(next, 'nb')!.props as { label: string }).label = s }
      }),
    },
    'shadcn.select.value': {
      read: (root) => root.state!.map((s) => s.initial).find((x) => x !== 'none') ?? 'none',
      apply: (root, value) => set(root, (next) => {
        const { states } = valueNodes(next)
        for (const s of states) s.initial = (s.values as string[]).includes(String(value)) ? String(value) : 'none'
      }),
    },
    'shadcn.select.size': {
      read: (root) => (base(find(root, 'trigger')!).height.n === v.trigger.sm ? 'sm' : 'default'),
      apply: (root, value) => place(style, set(root, (next) => {
        const sm = value === 'sm'
        const r = sm ? v.trigger.smRadius : v.trigger.radius
        Object.assign(base(find(next, 'trigger')!), { height: px(sm ? v.trigger.sm : v.trigger.h), radius: r })
        base(find(next, 'btn')!).radius = r
      }), modeOf(root)),
    },
    'shadcn.select.position': {
      read: modeOf,
      apply: (root, value) => place(style, structuredClone(root), value === 'popper' ? 'popper' : 'aligned'),
    },
    'shadcn.select.width': {
      read: (root) => base(root).width.n,
      apply: (root, value) => place(style, set(root, (next) => { base(next).width = px(Number(value)) }), modeOf(root)),
    },
  }
}
export const selectSettingFns = fns

export function selectKit(style: StyleName): BlockDef {
  const all = looks(style)
  const t = selectValues[style].trigger
  const values = [...new Set(Object.values(all).flatMap((l) => valuesOf(l.spec)))]
  const ring = (color: string | ReturnType<typeof alpha>) => [{ x: 0, y: 0, blur: 0, spread: 3, color }]
  const bad = {
    trigger: { base: { border: { width: 1, color: c('destructive') }, ...(style === 'new-york' ? { shadow: { style: 'shadcn-shadow-xs' } } : { shadow: ring(DESTRUCTIVE_TINT[20].light) }) }, ...(style === 'new-york' ? {} : { dark: { borderColor: DESTRUCTIVE_50_DARK, shadow: ring(DESTRUCTIVE_TINT[40].dark) } }) },
    btn: { focus: { borderColor: c('destructive'), shadow: ring(DESTRUCTIVE_TINT[20].light) } },
  }
  const good = {
    trigger: { base: { border: { width: 1, color: t.filled ? TRANSPARENT : c('input') }, ...(t.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}) } },
    btn: { focus: { borderColor: c('ring'), shadow: ring(c(t.ring)) } },
  }
  const invalid = (on: boolean) => ({
    ...paths((on ? bad : good).trigger as never, 'trigger'),
    ...paths((on ? bad : good).btn as never, 'btn'),
    'err.style.base.hidden': !on,
    ...(on ? { 'lb.style.base.color': c('destructive') } : {}),
  })
  const disabled = (on: boolean) => ({ 'trigger.style.base.opacity': on ? 0.5 : 1, 'btn.props.disabled': on })
  const select = (key: string, label: string, options: [string, string][]): Setting => ({ key, label, type: 'select', options: options.map(([value, l]) => ({ value, label: l })), fn: `shadcn.select.${key}` })
  return {
    id: 'shadcn.select',
    version: 1,
    name: 'Select box',
    category: 'forms',
    guide: `shadcn's Select, ${t.h} px (sm ${t.sm}): the list opens with the chosen item over the trigger, or under it (position popper). Needs script (states). It does not post: in a form use shadcn.native-select. Items are nodes: words v<group>x<n> and a list row. The rtl look is drawn mirrored (for a left-to-right page). Over ${ALIGN_MAX} items it opens under. Settings: label, placeholder, value, size, position, width, invalid, disabled.`,
    looks: Object.entries(all).map(([id, l]) => ({ id, name: l.name, tree: id === 'popper' ? place(style, tree(style, l.spec), 'popper') : tree(style, l.spec) })),
    settings: [
      { key: 'label', label: 'Label', type: 'text', fn: 'shadcn.select.label' },
      { key: 'placeholder', label: 'Placeholder', type: 'text', fn: 'shadcn.select.placeholder' },
      select('value', 'Chosen', [['none', 'Nothing'], ...values.map((x): [string, string] => [x, x])]),
      select('size', 'Size', [['default', 'Default'], ['sm', 'Small']]),
      select('position', 'Position', [['aligned', 'Chosen item over the trigger'], ['popper', 'Under the trigger']]),
      { key: 'width', label: 'Width', type: 'number', min: 96, max: 480, fn: 'shadcn.select.width' } as Setting,
      { key: 'invalid', label: 'Invalid', type: 'switch', actions: [{ do: 'choose', options: chooseOf({ true: invalid(true), false: invalid(false) }), default: 'false' }] },
      { key: 'disabled', label: 'Disabled', type: 'switch', actions: [{ do: 'choose', options: chooseOf({ true: disabled(true), false: disabled(false) }), default: 'false' }] },
    ],
  }
}
export const selectBlock: BlockDef = selectKit('new-york')
