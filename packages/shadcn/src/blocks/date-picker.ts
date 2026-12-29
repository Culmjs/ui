// shadcn.date-picker: a button that says the chosen date and opens the calendar (calendar-block.ts) in core's anchored popover, all inside the island `shadcn-date-picker`.
// The island's settings are the block's whole state, as in shadcn.calendar. Base's examples (date-picker-*.tsx) in nova and rhea; New York's own three are new-york-v4 date-picker-demo, -with-range and -with-presets.
import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, ringOf } from '../palette.ts'
import { parseIso, parsePicked, pickedText, pickerText, type Mode } from '../islands/lib/dates.ts'
import { calendarValues } from '../styles/calendar.ts'
import { popoverValues } from '../styles/popover.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { dateField, frameOf, monthOf, redraw, unseen, WORDS, type CalendarSettings } from './calendar-block.ts'
import { anchoredPlace, expandedFill, shadowOf } from './popup.ts'
import { lucideShape } from './lucide.ts'

export type DatePickerSettings = CalendarSettings & Partial<{
  placeholder: string
  label: string
  format: '' | 'short' | 'numeric'
  ordinals: string
  close: boolean
  muted: boolean
  icon: '' | 'calendar' | 'chevron-down'
  width: number
  /** The looks with a field of the browser's: shadcn's input, natural-language and time examples. */
  kind: '' | 'input' | 'natural' | 'time'
  typed: string
  note: string
  timeLabel: string
}>

/** A field's words over its box, as shadcn's `Field`. */
const caption = (id: string, words: string): Node => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: 0, size: 14, weight: 500, lineHeight: 1.375 } } }) as Node

/** The nodes over the panel of a look with a field: the field's words drawn, which the module swaps for the browser's own input. */
function typedOf(style: StyleName, s: DatePickerSettings): Node {
  const gap = fieldLayoutValues[style].field
  const button = buttonKit(style).styleOf('ghost')
  const px = (n: number) => ({ n, unit: 'px' as const })
  const height = (buttonKit(style).styleOf('outline').base!.height as { n: number }).n
  // a box as a field: the words, and `edge` px of room at the end
  const box = (id: string, words: string, edge: number, more: Node[] = []): Node => ({
    id: `${id}box`,
    kind: 'box',
    name: 'Field',
    slot: {},
    style: { base: { position: 'relative', height: px(height), padding: [(height - 22) / 2, edge, 0, 10], border: { width: 1, color: c('input') }, radius: style === 'new-york' ? 8 : 10, size: 14, lineHeight: 1.375 } },
    children: [{ id, kind: 'text', name: 'Words', slot: {}, props: { level: 'span', runs: [{ text: words || '\u00a0' }] }, style: { base: { margin: 0, size: 14 } } } as Node, ...more],
  }) as Node
  const column = (id: string, width: number, children: Node[]): Node => ({ id, kind: 'column', name: 'Field', slot: {}, style: { base: { gap, width: px(width) } }, children }) as Node
  if (s.kind === 'time')
    return {
      id: 'typed', kind: 'row', name: 'Fields', slot: {}, style: { base: { gap: 20, align: 'end' }, phone: { direction: 'row' } },
      children: [column('datecol', s.width!, [caption('cap', s.label!), triggerOf(style, s)]), column('timecol', 115, [caption('timecap', s.timeLabel!), box('timev', s.typed!, 10)])],
    } as Node
  const day = parseIso(s.selected)
  const open: Node = {
    id: 'pick',
    kind: 'button',
    name: 'Trigger',
    slot: {},
    props: { label: 'Select date', icon: 'calendar', iconOnly: true, type: 'button', command: 'toggle-popover', opens: 'panel' },
    style: { ...button, base: { ...button.base, width: px(24), height: px(24), minHeight: px(24), padding: 0, justify: 'center', iconSize: 14, radius: 7 } },
  } as Node
  const words = s.typed || (day ? new Date(day).toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' }) : '')
  return column('typed', s.width!, [
    caption('cap', s.label!),
    box('value', words, 40, [{ id: 'open', kind: 'box', name: 'Calendar button', slot: {}, style: { base: { position: 'absolute', inset: { top: px((height - 26) / 2), right: px(7) } } }, children: [open] } as Node]),
    ...(s.note
      ? [{ id: 'note', kind: 'text', name: 'Note', slot: {}, props: { level: 'p', runs: [{ text: s.note }, { text: '\u00a0', style: { weight: 500 } }, { text: '.' }] }, style: { base: { margin: 0, padding: [0, 4, 0, 4], size: 14, lineHeight: 1.375, color: c('muted-foreground'), opacity: 0 } } } as Node]
      : []),
  ])
}

/** New York's presets: a select over the month in its own border (`PopoverContent` `p-2`, `space-y-2`). The select is the module's, clear over the drawn face; each choice presses a button nobody sees. */
function presetsOf(style: StyleName, s: DatePickerSettings): Node {
  const button = buttonKit(style).styleOf('outline')
  const days = String(s.presets ?? '').split(',')
  const face: Node = { id: 'presetface', kind: 'button', name: 'Select', slot: {}, props: { label: s.startLabel || 'Select', type: 'button', icon: 'chevron-down', iconAfter: true }, style: { ...button, base: { ...button.base, width: 'fill', weight: 400, justify: 'between', padding: [0, 12, 0, 12], iconSize: 16 } } } as Node
  // the month's own parts stand in the panel, and the border around them is a box behind: one more box around them would pass core's 12 levels
  const month = frameOf(style, { ...s, footer: undefined, frame: 'none' })
  const own = month.style!.base!
  const [top, right, bottom, left] = (own.padding ?? [12, 12, 12, 12]) as number[]
  const labels = (s.presetLabels || WORDS.presetLabels).split(',').slice(0, days.length)
  const px = (n: number) => ({ n, unit: 'px' as const })
  // 8 px around, the face 36 px tall, 8 px, then the border's 1 px
  return {
    ...month,
    id: 'panel',
    name: 'Presets',
    style: { ...month.style, base: { ...own, padding: [8 + 36 + 8 + 1 + top!, 9 + right!, 9 + bottom!, 9 + left!] } },
    children: [
      { id: 'edge', kind: 'box', name: 'Border', slot: {}, style: { base: { position: 'absolute', inset: { top: px(52), right: px(8), bottom: px(8), left: px(8) }, border: { width: 1, color: c('border') }, radius: 8 } }, children: [] } as Node,
      { id: 'preset', kind: 'row', name: 'Preset', slot: {}, style: { base: { position: 'absolute', inset: { top: px(8), right: px(8), left: px(8) }, gap: 0 }, phone: { direction: 'row' } }, children: [face] } as Node,
      // the month's arrows stand at its corners, so they move in with it
      ...month.children!.map((n): Node => {
        const at = n.style?.base
        if (at?.position !== 'absolute' || !at.inset) return n
        const by = (edge: 'top' | 'left' | 'right', more: number) => at.inset![edge] && { [edge]: px((at.inset![edge] as { n: number }).n + more) }
        return { ...n, style: { ...n.style, base: { ...at, inset: { ...at.inset, ...by('top', 53), ...by('left', 9), ...by('right', 9) } } } }
      }),
      { id: 'pres', kind: 'column', name: 'Preset days', slot: {}, style: { base: { hidden: true } }, children: labels.map((label, i): Node => ({ id: `pre${i}`, kind: 'button', name: label.trim(), slot: {}, props: { label: label.trim(), type: 'button' } }) as Node) } as Node,
    ],
  }
}

/** The panel: the calendar's frame as core's anchored popover, shadcn's `PopoverContent w-auto p-0`. */
function panelOf(style: StyleName, s: DatePickerSettings): Node {
  const v = popoverValues[style]
  const at = anchoredPlace('bottom', s.kind === 'input' || s.kind === 'natural' ? 'end' : 'start', s.kind === 'input' || s.kind === 'natural' ? 10 : 4)
  const rg = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')
  const ring = { x: 0, y: 0, blur: 0, spread: 1, color: rg.light }
  const shadow = shadowOf(v.shadow)
  const frame = s.footer === 'presets' ? presetsOf(style, s) : frameOf(style, { ...s, frame: 'none' })
  // a month only the visitor's clock names: the panel opens empty without script, rather than on another month (the module shows its parts)
  if (!monthOf(s)) {
    unseen(frame)
    for (const n of frame.children!) n.style = { ...n.style, base: { ...n.style!.base, opacity: 0 } }
  }
  const { position: _, inset: __, opacity: ___, ...own } = frame.style!.base!
  return {
    ...frame,
    id: 'panel',
    name: 'Calendar',
    props: { ...frame.props, layer: 'popover-auto' },
    style: {
      ...frame.style,
      base: {
        ...own,
        ...at.base,
        width: 'fit',
        // two months stand one over the other on a phone, taller than the room over or under the button: 46vh fits one side wherever the button is, and the panel scrolls
        ...(s.months === '2' && { maxHeight: { n: 46, unit: 'vh' as const }, overflow: 'scroll-y' as const }),
        radius: v.radius,
        bg: c('popover'),
        color: c('popover-foreground'),
        ...(v.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow: [ring, ...shadow] }),
        transition: { what: 'all', ms: v.ms, ease: 'ease', opening: true },
      },
      ...(v.edge === 'ring' && rg.dark ? { dark: { shadow: [{ ...ring, color: rg.dark }, ...shadow] } } : {}),
      open: at.open,
    },
  }
}

function triggerOf(style: StyleName, s: DatePickerSettings): Node {
  const button = buttonKit(style).styleOf('outline')
  const mirrored = s.rtl === 'mirror'
  // `px-3` beside an icon in New York; Nova's `px-2.5` with `pr-2` beside the chevron, Rhea's `px-3` with `pr-2.5`; the calendar icon of these examples has no `data-icon`, so it takes none off
  const px = style === 'rhea' ? 12 : 10
  const [start, end] = style === 'new-york' ? (s.icon ? [12, 12] : [16, 16]) : [px, px - (s.icon === 'chevron-down' ? 2 : 0)]
  // a fixed date is drawn; one of the visitor's own only the script knows
  const words = pickerText(pickedText((s.mode || 'single') as Mode, parsePicked((s.mode || 'single') as Mode, s.selected)), { calendar: s.calendar || 'gregory', locale: s.locale || 'en-US', weekStart: 0 }, s.format, endsOf(s))
  const after = s.icon === 'chevron-down' && !mirrored
  // shadcn's calendar glyph is not core's `calendar` icon, so it is a shape in the padding before the words (the button's gap from them)
  const glyph = s.icon === 'calendar'
  const at = mirrored ? s.width! - 2 - start - 16 : start
  const before = glyph ? start + 16 + (button.base!.gap as number) : start
  // `data-[empty=true]:text-muted-foreground` outlasts the outline button's hover; New York's own demo has the plain class, which the hover beats (the module takes the grey off once a day is chosen)
  const grey = s.muted && !words ? { color: c('muted-foreground') } : {}
  const drawn = lucideShape('glyph', 'calendar-4', at, ((button.base!.height as { n: number }).n - 18) / 2)
  // every style and look holds the node (hidden where the icon is another), so ids are the same in all
  if (!glyph) drawn.style!.base!.hidden = true
  return {
    id: 'pick',
    kind: 'button',
    name: 'Trigger',
    slot: {},
    props: { label: words || s.placeholder!, command: 'toggle-popover', opens: 'panel', ...(s.icon && !glyph && { icon: s.icon, ...(after && { iconAfter: true }) }) },
    children: [drawn],
    style: {
      ...button,
      // measured on live: the demo and rtl are filled while open, basic and date of birth stay white
      ...(s.muted && expandedFill(style)),
      hover: { ...button.hover, ...(!(style === 'new-york' && glyph) && grey) },
      base: {
        ...button.base,
        width: { n: s.width!, unit: 'px' },
        weight: 400,
        justify: s.icon === 'chevron-down' ? 'between' : 'start',
        padding: mirrored ? [0, before, 0, end] : [0, end, 0, before],
        ...(s.icon && !glyph && { iconSize: 16 }),
        ...grey,
      },
    },
  } as Node
}

/** The words after each day of a month, from the four English ones (`st,nd,rd,th`): none in another language unless the site writes its own. */
const endsOf = (s: DatePickerSettings) => {
  const four = (s.ordinals ?? (!s.locale || s.locale.startsWith('en') ? 'st,nd,rd,th' : '')).split(',')
  const rule = new Intl.PluralRules('en', { type: 'ordinal' })
  return s.format || !four[0] ? '' : Array.from({ length: 31 }, (_, i) => four[['one', 'two', 'few', 'other'].indexOf(rule.select(i + 1))] ?? '').join(',')
}

// core takes 32 settings of an island, and the calendar has 30: the module's own stand in `pick` ('|' between), the block's in `own`
function pack({ placeholder = '', format = '', close, label, ordinals, icon, muted, width, kind, typed, note, timeLabel, ...s }: DatePickerSettings): Record<string, unknown> {
  return { ...WORDS, ...s, pick: [placeholder.replaceAll('|', ''), format, close ? 1 : '', endsOf({ ...s, format, ordinals })].join('|'), own: JSON.stringify({ label, ordinals, icon, muted, width, kind, typed, note, timeLabel }) }
}
function unpack(packed: CalendarSettings): DatePickerSettings {
  const { pick = '', own = '{}', ...s } = packed as CalendarSettings & { pick?: string; own?: string }
  const [placeholder, format, close] = pick.split('|')
  return { ...s, ...JSON.parse(own), placeholder, ...(format && { format }), ...(close && { close: true }) }
}

// a column, as shadcn.calendar: the field a form posts is the island's neighbour. It lies behind the button (the module hides it)
function childrenOf(style: StyleName, s: DatePickerSettings, date: Node | undefined): Node[] {
  const island: Node = {
    id: 'isl',
    kind: 'island',
    name: 'Picker',
    slot: {},
    props: { island: s.kind ? 'shadcn-date-input' : s.footer === 'presets' ? 'shadcn-date-presets' : 'shadcn-date-picker', settings: pack(s) },
    style: { base: { width: 'fit', position: 'relative' } },
    children: [s.kind ? typedOf(style, s) : triggerOf(style, s), panelOf(style, s)],
  }
  // ' ' (New York's range, which has none) keeps a hidden node, so the looks have the same ids in every style
  // a look with a field has its words inside the island, over the field they name
  const label: Node | undefined = s.label && !s.kind ? ({ id: 'label', kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text: s.label }] }, style: { base: { margin: 0, size: 14, weight: 500, lineHeight: 1.375, ...(s.label === ' ' && { hidden: true }) } } } as Node) : undefined
  const field = date && { ...date, style: { base: { position: 'absolute' as const, inset: { bottom: { n: 0, unit: 'px' as const }, left: { n: 0, unit: 'px' as const } } } } }
  return [label, field, island].filter(Boolean) as Node[]
}

export const datePickerTree = (style: StyleName, s: DatePickerSettings): Node => ({
  id: 'root', kind: 'column', name: 'Date picker', slot: {}, style: { base: { width: 'fit', position: 'relative', gap: fieldLayoutValues[style].field } }, children: childrenOf(style, s, dateField(s)),
})

const select = (key: keyof DatePickerSettings, label: string, options: [string, string][]): Setting => ({ key, label, type: 'select', options: options.map(([value, label]) => ({ value, label })), fn: `shadcn.date-picker.${key}` })
const field = (key: keyof DatePickerSettings, label: string, type: 'text' | 'switch' | 'number' = 'text'): Setting => ({ key, label, type, fn: `shadcn.date-picker.${key}` })

const SETTINGS: Setting[] = [
  field('placeholder', 'Button words before a date is chosen'),
  field('label', 'Label above the button'),
  field('selected', 'Chosen (2026-01-12, today, 12 or 01-12; a range: /)'),
  field('month', 'Month shown (2026-01 or today; blank: the chosen day’s, else this month)'),
  field('booked', 'Days that cannot be chosen (dates with commas)'),
  // written in place, so that the block stays as inserted and keeps its `culm check` allows
  { key: 'posts', label: 'Send the date with a form (put the block in one)', type: 'select', options: [{ label: 'No', value: '' }, { label: 'Yes', value: 'yes' }], actions: [{ do: 'choose', options: { '': { parts: [] as string[] }, yes: { parts: ['date'] } }, default: '' }] },
  { key: 'name', label: 'Form field name (letters and digits, such as startDate)', type: 'text', actions: [{ do: 'set', path: 'date.props.post', unsetWhenEmpty: true }] },
  { key: 'required', label: 'A date is required', type: 'switch', actions: [{ do: 'set', path: 'date.props.required', unsetWhenEmpty: true }] },
  { key: 'dateLabel', label: 'Date field label', type: 'text', actions: [{ do: 'set', path: 'date.props.label', unsetWhenEmpty: true }] },
  select('format', 'Date written as', [['', 'January 5th, 2026'], ['short', 'Jan 05, 2026'], ['numeric', '1/5/2026']]),
  field('ordinals', 'Words after the day (st,nd,rd,th)'),
  field('close', 'Close once a day is chosen', 'switch'),
  select('icon', 'Button icon', [['', 'None'], ['calendar', 'Calendar, before'], ['chevron-down', 'Chevron, after']]),
  field('width', 'Button width in px', 'number'),
  field('presetLabels', 'Preset words, with commas (the presets look)'),
  field('presets', 'Preset days from today, with commas'),
  field('typed', 'Words in the field at the start (the time and natural-language looks)'),
  field('note', 'Words before the date under the field (natural language)'),
  field('timeLabel', 'Label over the time field'),
  field('muted', 'Grey words before a date is chosen', 'switch'),
  select('caption', 'Caption', [['label', 'Month and year'], ['dropdown', 'Dropdowns']]),
  select('calendar', 'Calendar', [['gregory', 'Gregorian'], ['persian', 'Persian']]),
  field('locale', 'Language (en-US, ar-SA, fa-IR)'),
  select('weekStart', 'Week starts', [['', 'By calendar'], ['0', 'Sunday'], ['1', 'Monday'], ['6', 'Saturday']]),
  select('rtl', 'Right to left', [['', 'No'], ['mirror', 'Yes, on a left-to-right site'], ['site', 'The site is right to left']]),
  field('min', 'First day that can be chosen (2026-01-12 or today)'),
  field('max', 'Last day that can be chosen (a date or today)'),
  field('prevLabel', 'Previous month button, spoken'),
  field('nextLabel', 'Next month button, spoken'),
  field('monthLabel', 'Month dropdown, spoken'),
  field('yearLabel', 'Year dropdown, spoken'),
  field('todayWord', 'Spoken before today'),
  field('selectedWord', 'Spoken after a chosen day'),
]

export const datePickerSettingFns = (style: StyleName) => Object.fromEntries(SETTINGS.filter((s) => s.fn).map((s) => [`shadcn.date-picker.${s.key}`, redraw(s.key, (settings, date) => childrenOf(style, settings as DatePickerSettings, date), unpack)]))

/** shadcn's date picker previews: `default` is date-picker-demo. */
const looks = (style: StyleName): [string, string, DatePickerSettings][] => {
  // New York's demo is its own: 240 px, the calendar icon first
  const demo: DatePickerSettings = style === 'new-york' ? { placeholder: 'Pick a date', width: 240, icon: 'calendar', muted: true } : { placeholder: 'Pick a date', width: 212, icon: 'chevron-down', muted: true }
  return [
    ['default', 'Demo', demo],
    ['basic', 'Basic', { placeholder: 'Pick a date', label: 'Date', width: 176 }],
    ['dob', 'Date of birth', { placeholder: 'Select date', label: 'Date of birth', width: 176, caption: 'dropdown', format: 'numeric', close: true }],
    ['range', 'Range', { placeholder: 'Pick a date', ...(style === 'new-york' ? { label: ' ', width: 300, selected: '2022-01-20/2022-02-09' } : { label: 'Date Picker Range', width: 240, selected: '2026-01-20/2026-02-09' }), mode: 'range', months: '2', format: 'short', icon: 'calendar' }],
    ['presets', 'Presets', { placeholder: 'Pick a date', width: 240, icon: 'calendar', muted: true, footer: 'presets', presets: '0,1,3,7', presetLabels: 'Today, Tomorrow, In 3 days, In a week' }],
    ['input', 'Input', { label: 'Subscription Date', placeholder: 'June 01, 2025', width: 192, selected: '2025-05-31', kind: 'input', close: true }],
    ['time', 'Time', { label: 'Date', placeholder: 'Select date', width: 185, icon: 'chevron-down', kind: 'time', typed: '10:30:00', timeLabel: 'Time', close: true }],
    ['natural-language', 'Natural language', { label: 'Schedule Date', placeholder: 'Tomorrow or next week', width: 320, kind: 'natural', typed: 'In 2 days', note: 'Your post will be published on ', close: true }],
    ['rtl', 'Right to left', { placeholder: 'اختر تاريخًا', width: 212, icon: 'chevron-down', muted: true, locale: 'ar', rtl: 'mirror', cell: calendarValues[style].cell }],
  ]
}

export function datePickerKit(style: StyleName): BlockDef {
  return {
    id: 'shadcn.date-picker',
    version: 1,
    name: 'Date Picker',
    category: 'content',
    guide:
      'A button that opens a month and says the chosen day. Island shadcn-date-picker: list the kit in the site’s plugins. It needs script: its module is 10,304 B, so set limits.appScripts 13200 in culm.json; presets has its own module and needs 14000; input, time and natural-language share one (12,087 B) and need 15000. In a form, posts=yes sends the date; name it like startDate. close=true shuts the month once a day is chosen. Right to left: rtl=mirror, or rtl=site on a right-to-left site.',
    looks: looks(style).map(([id, name, settings]) => ({ id, name, tree: datePickerTree(style, settings), optional: ['date'] })),
    settings: SETTINGS,
  }
}
