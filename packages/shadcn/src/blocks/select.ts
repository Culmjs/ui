import type { BlockDef, Node, Setting, SettingFn } from '@culmjs/core'
import { alpha, c, DESTRUCTIVE_TINT, ringOf, TRANSPARENT } from '../palette.ts'
import { DESTRUCTIVE_50_DARK } from '../styles/text-control.ts'
import { selectValues } from '../styles/select.ts'
import type { StyleName } from '../styles/index.ts'
import { px, text } from './chart-parts.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'
import { checkIcon } from './select-parts.ts'
import { postName } from './control.ts'

// shadcn.select (ui/select.tsx) inside the island `shadcn-select` (islands/select.ts): the tree draws the closed trigger and the whole list, the module places the list and works it.
// The island's settings are the block's state: every setting rewrites them and redraws the tree. With a `name` the trigger is a real native select (it posts, and it is the control without script): core takes a field in a form alone.

export type SelectSettings = {
  /** one item a line; `# Words` starts a group; `value = Words` names the posted value */
  items: string
  placeholder: string
  width: number
  label?: string
  error?: string
  value?: string
  size?: 'default' | 'sm'
  position?: 'aligned' | 'popper'
  /** the placeholder is an item of the list too (base's and rhea's demos) */
  blank?: boolean
  invalid?: boolean
  disabled?: boolean
  name?: string
  required?: boolean
  /** drawn right to left whatever the page is: words read from the right and the chevron and check are at the left */
  rtl?: boolean
  /** written by the tree for the module: the chosen row */
  at?: number
  /** written by the tree for the module: the rows of struck items, spaces between */
  off?: string
  /** written by the tree for the module: new-york's list (as wide as its words, any height, fading in over the trigger) */
  ny?: boolean
}

type Row = { value: string; label: string; group?: string; rule?: boolean; off?: boolean }

export function itemsOf(source: string): Row[] {
  let group: string | undefined
  let rule = false
  const taken = new Set<string>()
  const rows: Row[] = []
  for (let line of source.split('\n').map((l) => l.trim()).filter(Boolean)) {
    // struck out whole, as in Markdown: shadcn's disabled item
    const struck = /^~~((?:(?!~~).)+)~~$/.exec(line)
    if (struck) line = struck[1]!.trim()
    if (line.startsWith('#')) { group = line.slice(1).trim() || undefined; continue }
    // shadcn's SelectSeparator: drawn only where the items say so, as on its page (its long list has none)
    if (line === '---') { rule = true; continue }
    const cut = line.indexOf(' = ')
    const label = cut < 0 ? line : line.slice(cut + 3).trim()
    let value = (cut < 0 ? line.toLowerCase().replace(/[^a-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, '') : line.slice(0, cut).trim()).replace(/[^\w .-]/g, '').slice(0, 60)
    if (!value || taken.has(value)) {
      const stem = value || 'item'
      for (let n = rows.length + 1; !value || taken.has(value); n++) value = `${stem}-${n}`
    }
    taken.add(value)
    rows.push({ value, label, ...(group ? { group } : {}), ...(rule && rows.length ? { rule } : {}), ...(struck ? { off: true } : {}) })
    rule = false
  }
  return rows
}

const ringAt = (color: ReturnType<typeof alpha> | string) => [{ x: 0, y: 0, blur: 0, spread: 3, color }]
const clamped = (n: Node): Node => ({ ...n, style: { ...n.style, base: { ...(n.style!.base as object), nowrap: false, clampLines: 1, minWidth: px(0) } } }) as Node

export function selectTree(style: StyleName, s: SelectSettings): Node {
  const v = selectValues[style]
  const t = v.trigger
  const rows = itemsOf(s.items)
  // the chosen item by its value, or by its words as the list shows them
  const byValue = rows.findIndex((r) => !r.off && r.value === s.value)
  const chosen = byValue < 0 ? rows.findIndex((r) => !r.off && r.label === s.value) : byValue
  // nothing chosen is the placeholder's row, where the list has one
  const at = chosen + (s.blank ? 1 : 0)
  const sm = s.size === 'sm'
  const h = sm ? t.sm : t.h
  const radius = sm ? t.smRadius : t.radius
  const muted = c('muted-foreground')
  const chevronColor = style === 'new-york' ? alpha('muted-foreground', 0.5) : muted
  // core mirrors paddings on a right-to-left page but not insets, and a text's `dir` holds on both: so the mirrored look reads the same on either page
  const words = (id: string, w: string, extra: Record<string, unknown> = {}): Node => {
    const n = text(id, 'p', w, { size: 14, lineHeight: 20 / 14, margin: 0, nowrap: true, ...extra })
    return s.rtl ? ({ ...n, props: { ...n.props, dir: 'rtl' }, style: { ...n.style, base: { ...(n.style!.base as object), width: 'fill' } } } as Node) : n
  }
  const hidden = (n: Node, on: boolean): Node => (on ? ({ ...n, style: { ...n.style, base: { ...(n.style!.base as object), hidden: true } } } as Node) : n)

  const bad = !!s.invalid
  const control = { // the ring and edge of whichever element takes the focus
    base: { radius, border: { width: 1, color: TRANSPARENT }, transition: { ...t.transition, ease: 'smooth' } },
    focus: bad ? { borderColor: c('destructive'), outline: 'none', shadow: ringAt(DESTRUCTIVE_TINT[20].light) } : { borderColor: c('ring'), outline: 'none', shadow: ringAt(c(t.ring)) },
  }
  const cover = { position: 'absolute', inset: { left: px(-1), top: px(-1), right: px(-1), bottom: px(-1) } }
  const off = s.disabled ? { cursor: 'not-allowed' as const } : {}
  // the box's one edge: the trigger's, or with a `name` the select's own, which fills the trigger (laid over it, a select stops 2 px short and drew a second right edge)
  const edge = bad ? c('destructive') : t.filled ? TRANSPARENT : c('input')
  const darkEdge = bad && style !== 'new-york' ? { borderColor: DESTRUCTIVE_50_DARK } : {}
  let inside: Node[]
  if (s.name) {
    // core holds a field's words to 80 characters (the guide says so); the block itself does not cut
    const options = rows.filter((r) => !r.off).map((r) => ({ value: r.value, label: r.label.slice(0, 80), ...(r.group ? { group: r.group } : {}) }))
    inside = [
      {
        id: 'field',
        kind: 'field',
        name: 'Native select',
        slot: {},
        props: { name: 'subject', post: postName(s.name), input: 'select', icon: 'chevron-down', placeholder: s.placeholder || 'Choose one', options, ...(chosen < 0 ? {} : { value: rows[chosen]!.value }), ...(s.required ? { required: true } : {}), ...(s.disabled ? { disabled: true } : {}) },
        style: {
          base: { ...control.base, border: { width: 1, color: edge }, ...off, appearance: 'none', width: 'fill', height: px(h), minHeight: px(h), size: 14, lineHeight: 20 / 14, bg: TRANSPARENT, color: c('foreground'),
            // 14 px as shadcn's words; core keeps 16 on a phone (gap field-font-floor)
            input: { size: 14, color: c('foreground') },
            // right to left the module turns the trigger and swaps these
            padding: [0, t.right + 16 + t.gap, 0, t.left],
            // core's own chevron beside the select (14 px from the end, gap select-chevron-inset); a shape of the kit's would overlap the field for culm check
            mark: { color: style === 'new-york' ? { style: 'shadcn-muted-foreground', alpha: 0.5 } : muted, size: 16 } },
          // the placeholder's grey while the empty choice stands; the module says when (core has no selector for it)
          when: [{ state: 'x-none', is: 'true', decl: { input: { color: muted } } }],
          focus: control.focus,
          ...('borderColor' in darkEdge ? { dark: darkEdge } : {}),
        } as never,
      } as Node,
    ]
  } else {
    inside = [
      { id: 'val', kind: 'column', name: 'Value', slot: {}, style: { base: { overflow: 'clip', minWidth: px(0), ...(s.rtl ? { width: 'fill' } : {}) } }, children: [
        hidden(clamped(words('ph', s.placeholder || ' ', { color: muted })), chosen >= 0),
        hidden(clamped(words('chosen', rows[chosen]?.label ?? ' ')), chosen < 0),
      ] } as Node,
      ...(s.rtl ? [{ id: 'chevron', kind: 'icon', name: 'Chevron', slot: {}, props: { name: 'chevron-down' }, style: { base: { position: 'absolute', inset: { left: px(t.right), top: px((h - 2 - 16) / 2) }, size: 16, width: px(16), color: chevronColor } } } as Node] : []),
      // the button is the whole trigger (1 px out, over its border) and draws the chevron and the focus ring
      {
        id: 'btn',
        kind: 'button',
        name: 'Open',
        slot: {},
        props: { label: s.label || s.placeholder || 'Choose one', icon: 'chevron-down', iconOnly: true, type: 'button', ...(s.disabled ? { disabled: true } : {}) },
        style: {
          // right to left the chevron is the node above, at the left on either page: this one is as small as core takes and unseen (the module takes it out, for forced colours)
          base: { ...control.base, ...cover, cursor: 'default', ...off, bg: TRANSPARENT, justify: 'end', padding: [0, t.right, 0, 0], color: s.rtl ? TRANSPARENT : chevronColor, iconSize: s.rtl ? 4 : 16 },
          focus: control.focus,
        } as never,
      } as Node,
    ]
  }
  const trigger: Node = {
    id: 'trigger',
    kind: 'row',
    name: 'Trigger',
    slot: {},
    style: {
      phone: { direction: 'row' },
      base: {
        direction: 'row', position: 'relative', align: 'center', justify: 'start', width: 'fill', height: px(h), radius, ...off,
        ...(s.name ? { padding: 0 } : { padding: s.rtl ? [0, t.left, 0, t.left] : [0, t.right + 16 + t.gap, 0, t.left], border: { width: 1, color: edge } }),
        transition: { ...t.transition, ease: 'smooth' },
        ...(t.filled ? { bg: c('input-50') } : {}),
        ...(bad && style !== 'new-york' ? { shadow: ringAt(DESTRUCTIVE_TINT[20].light) } : t.xs ? { shadow: { style: 'shadcn-shadow-xs' } } : {}),
        ...(s.disabled ? { opacity: 0.5 } : {}),
      },
      ...(t.filled && !(bad && style !== 'new-york') ? {} : { dark: { ...(t.filled ? {} : { bg: c('input-30') }), ...(bad && style !== 'new-york' ? { ...(s.name ? {} : darkEdge), shadow: ringAt(DESTRUCTIVE_TINT[40].dark) } : {}) } }),
      ...(t.darkHover ? { darkHover: { bg: c('input-50') } } : {}),
    } as never,
    children: inside,
  }

  const itemRow = (i: number, label: string, struck?: boolean): Node => ({
    id: `r${i}`,
    kind: 'row',
    name: 'Item',
    slot: {},
    style: {
      phone: { direction: 'row' },
      base: { direction: 'row', position: 'relative', align: 'center', gap: v.item.gap, minHeight: px(v.item.h), padding: [v.item.py, 32, v.item.py, v.item.left], radius: v.item.radius, cursor: 'default', ...(struck ? { opacity: 0.5 } : {}) },
      when: [{ state: 'x-lit', is: 'on', decl: { bg: c('accent'), color: c('accent-foreground') } }],
    } as never,
    // every row is drawn alike: the module shows the chosen one's check
    children: [words(`r${i}t`, label), { ...checkIcon(`r${i}c`, (v.item.h - 16) / 2, undefined, style === 'new-york' ? muted : undefined, style === 'new-york' ? 7 : 8) } as Node],
  }) as Node

  const all = [...(s.blank ? [{ value: '', label: s.placeholder, group: rows[0]?.group } as Row] : []), ...rows]
  const list: Node[] = []
  let g = 0
  for (let i = 0; i < all.length; g++) {
    const group = all[i]!.group, from = i
    const kids: Node[] = group && group !== all[i - 1]?.group ? [words(`g${g}l`, group, { size: 12, lineHeight: 16 / 12, color: muted, padding: [v.label.py, v.label.px, v.label.py, v.label.px] })] : []
    for (; i < all.length && all[i]!.group === group && (i === from || !all[i]!.rule); i++) kids.push(itemRow(i, all[i]!.label || ' ', all[i]!.off))
    if (all[from]!.rule) list.push({ id: `sep${g}`, kind: 'box', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, -v.list.pad || 0, 4, -v.list.pad || 0], bg: c('border') } } } as Node)
    list.push({ id: `g${g}`, kind: 'column', name: 'Group', slot: {}, style: { base: { padding: v.list.groupPad } }, children: kids } as Node)
  }
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring').light }
  const arrow = (id: 'up' | 'down'): Node => ({
    id, kind: 'row', name: id === 'up' ? 'Scroll up' : 'Scroll down', slot: {},
    style: { phone: { direction: 'row' }, base: { direction: 'row', hidden: true, position: 'absolute', inset: { left: px(v.list.border), right: px(v.list.border), [id === 'up' ? 'top' : 'bottom']: px(v.list.border) }, z: 3, justify: 'center', align: 'center', height: px(24), bg: c('popover'), cursor: 'default', radius: id === 'up' ? [v.list.radius - v.list.border, v.list.radius - v.list.border, 0, 0] : [0, 0, v.list.radius - v.list.border, v.list.radius - v.list.border] } } as never,
    children: [{ id: `${id}i`, kind: 'icon', name: 'Chevron', slot: {}, props: { name: id === 'up' ? 'chevron-up' : 'chevron-down' }, style: { base: { size: 16, width: px(16) } } } as Node],
  }) as Node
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
  // under the trigger the list fades in as shadcn's popper does; over it, it is there at once
  const fade = anchoredPlace('bottom', 'center', 4)
  const { anchor: _a, ...faded } = fade.base
  const pop: Node = { id: 'list', kind: 'column', name: 'Content', slot: {}, props: { layer: 'popover-auto' }, style: { base: { padding: 0, overflow: 'visible', ...(s.position === 'popper' ? { ...faded, transition: { what: 'all', ms: style === 'new-york' ? 150 : 100, ease: 'ease', opening: true } } : {}) } as Decl, ...(s.position === 'popper' ? { open: fade.open } : {}) }, children: [panel, arrow('up'), arrow('down')] }

  const struck = all.flatMap((r, i) => (r.off ? [i] : [])).join(' ')
  const { off: _off, ...kept } = s
  return {
    id: 'root',
    kind: 'island',
    name: 'Select',
    slot: {},
    props: { island: 'shadcn-select', settings: { ...kept, at, ...(struck ? { off: struck } : {}), ...(style === 'new-york' ? { ny: true } : {}) } },
    // grey while the empty choice stands, also before the module
    state: [{ name: 'x-lit', values: ['off', 'on'], initial: 'off' }, { name: 'x-none', values: ['false', 'true'], initial: chosen < 0 ? 'true' : 'false' }],
    style: { base: { width: px(s.width) } },
    children: [
      { id: 'col', kind: 'column', name: 'Parts', slot: {}, style: { base: { gap: 8 } }, children: [
        hidden(words('lb', s.label || ' ', { weight: 500, lineHeight: 1.375, nowrap: false, ...(bad ? { color: c('destructive') } : {}) }), !s.label),
        trigger,
        hidden(words('err', s.error || 'Please choose an item.', { nowrap: false, color: c('destructive') }), !bad),
      ] } as Node,
      pop,
    ],
  } as Node
}

const fruits = (...names: string[]) => names.join('\n')
const SCROLLABLE: [string, [string, string][]][] = [
  ['North America', [['est', 'Eastern Standard Time'], ['cst', 'Central Standard Time'], ['mst', 'Mountain Standard Time'], ['pst', 'Pacific Standard Time'], ['akst', 'Alaska Standard Time'], ['hst', 'Hawaii Standard Time']]],
  ['Europe & Africa', [['gmt', 'Greenwich Mean Time'], ['cet', 'Central European Time'], ['eet', 'Eastern European Time'], ['west', 'Western European Summer Time'], ['cat', 'Central Africa Time'], ['eat', 'East Africa Time']]],
  ['Asia', [['msk', 'Moscow Time'], ['ist', 'India Standard Time'], ['cst-china', 'China Standard Time'], ['jst', 'Japan Standard Time'], ['kst', 'Korea Standard Time'], ['ist-indonesia', 'Indonesia Central Standard Time']]],
  ['Australia & Pacific', [['awst', 'Australian Western Standard Time'], ['acst', 'Australian Central Standard Time'], ['aest', 'Australian Eastern Standard Time'], ['nzst', 'New Zealand Standard Time'], ['fjt', 'Fiji Time']]],
  ['South America', [['art', 'Argentina Time'], ['bot', 'Bolivia Time'], ['brt', 'Brasilia Time'], ['clt', 'Chile Standard Time']]],
]
/** new-york's docs write each zone's letters after its name */
const zones = (letters: boolean) => SCROLLABLE.map(([group, items]) => `# ${group}\n${items.map(([value, label]) => `${value} = ${label}${letters ? ` (${value.split('-')[0]!.toUpperCase()})` : ''}`).join('\n')}`).join('\n')

function looks(style: StyleName): [string, string, SelectSettings][] {
  const ny = style === 'new-york'
  const demo: SelectSettings = { placeholder: 'Select a fruit', error: 'Please select a fruit.', width: ny ? 180 : 192, ...(ny ? {} : { blank: true }), items: `# Fruits\n${fruits('Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple')}` }
  return [
    ['default', 'Default', demo],
    ['popper', 'Under the trigger', { ...demo, position: 'popper' }],
    ['groups', 'Groups', { placeholder: 'Select a fruit', width: ny ? 180 : 192, items: `# Fruits\n${fruits('Apple', 'Banana', 'Blueberry')}\n---\n# Vegetables\n${fruits('Carrot', 'Broccoli', 'Spinach')}` }],
    // shadcn's own words for its right-to-left demo (select-rtl.tsx, `w-32`)
    ['rtl', 'Right to left', { rtl: true, placeholder: 'اختر فاكهة', width: 128, items: '# الفواكه\napple = تفاح\nbanana = موز\nblueberry = توت أزرق\ngrapes = عنب\npineapple = أناناس\n---\n# الخضروات\ncarrot = جزر\nbroccoli = بروكلي\nspinach = سبانخ' }],
    ['scrollable', 'Scrollable', { placeholder: 'Select a timezone', width: ny ? 280 : 256, items: zones(ny) }],
  ]
}

const YES = ['blank', 'invalid', 'disabled', 'required', 'rtl']
const NUM = ['width']
const KEYS = ['label', 'placeholder', 'items', 'value', 'size', 'position', 'width', 'invalid', 'disabled', 'name', 'required', 'blank', 'error', 'rtl'] as const

function fns(style: StyleName): Record<string, SettingFn> {
  return Object.fromEntries(KEYS.map((key) => [`shadcn.select.${key}`, {
    read: (root) => (root.props?.settings as Record<string, unknown>)?.[key] ?? (YES.includes(key) ? false : key === 'size' ? 'default' : key === 'position' ? 'aligned' : ''),
    apply: (root, raw) => {
      // core hands a textarea's words as runs, a `br` between lines
      const value = Array.isArray(raw) ? raw.map((r) => (r as { text?: string }).text ?? '\n').join('') : raw
      const settings = { ...(root.props!.settings as Record<string, unknown>), [key]: NUM.includes(key) ? Number(value) : value }
      // `default` and `aligned` are how two settings say "as drawn"; in any other they are an owner's words
      if (value === '' || value === false || (key === 'size' && value === 'default') || (key === 'position' && value === 'aligned')) delete settings[key]
      // inside a placed block the ids carry the block's own
      const pre = root.id === 'root' || root.id.includes('.') ? '' : `${root.id}.`
      const named = (n: Node): Node => ({ ...n, id: `${pre}${n.id}`, ...(n.children && { children: n.children.map(named) }) })
      const next = selectTree(style, { placeholder: '', items: '', ...(settings as object) } as SelectSettings)
      return { ...root, props: next.props, state: next.state, style: next.style, children: next.children!.map(named) }
    },
  } satisfies SettingFn]))
}
export const selectSettingFns = fns

export function selectKit(style: StyleName): BlockDef {
  const t = selectValues[style].trigger
  const field = (key: (typeof KEYS)[number], label: string, type: 'text' | 'textarea' | 'switch' = 'text'): Setting => ({ key, label, type, fn: `shadcn.select.${key}` }) as Setting
  const select = (key: (typeof KEYS)[number], label: string, options: [string, string][]): Setting => ({ key, label, type: 'select', options: options.map(([value, l]) => ({ value, label: l })), fn: `shadcn.select.${key}` })
  return {
    id: 'shadcn.select',
    version: 1,
    name: 'Select box',
    category: 'forms',
    guide: `shadcn's Select, ${t.h} px; island shadcn-select (the kit in plugins). Items: a line each; "# Words" a group, "---" a line, "value = Words" the posted value, "~~Words~~" disabled, else made from the words: a-z 0-9 _ . and -, up to 60; empty or repeated: item-<row>; none posts empty. Chosen: value or words. To post: set name (letters and digits kept), inside a form (a real select: 50 items, words cut at 80). position popper: under the trigger. navigation swap: limits.appScripts 13500.`,
    looks: looks(style).map(([id, name, s]) => ({ id, name, tree: selectTree(style, s) })),
    settings: [
      field('label', 'Label'),
      field('placeholder', 'Placeholder'),
      field('items', 'Items', 'textarea'),
      field('value', 'Chosen (its value)'),
      select('size', 'Size', [['default', 'Default'], ['sm', 'Small']]),
      select('position', 'Position', [['aligned', 'Chosen item over the trigger'], ['popper', 'Under the trigger']]),
      { key: 'width', label: 'Width', type: 'number', min: 96, max: 480, fn: 'shadcn.select.width' } as Setting,
      field('blank', 'Placeholder is an item', 'switch'),
      field('invalid', 'Invalid', 'switch'),
      field('error', 'Error text'),
      field('disabled', 'Disabled', 'switch'),
      field('name', 'Form field name (inside a form)'),
      field('required', 'Required', 'switch'),
      field('rtl', 'Right to left', 'switch'),
    ],
  }
}
export const selectBlock: BlockDef = selectKit('new-york')
