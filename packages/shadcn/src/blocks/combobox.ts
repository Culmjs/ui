import type { BlockDef, Node } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT, ringOf, TRANSPARENT } from '../palette.ts'
import { comboboxValues } from '../styles/combobox.ts'
import { inputGroupValues } from '../styles/input-group.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { mirrored } from './command.ts'
import { menuParts } from './dropdown-menu.ts'
import { LUCIDE_SVG, toPath } from './lucide.ts'
import { nativeSelectKit } from './native-select.ts'
import { anchoredPlace, expandedFill } from './popup.ts'

// shadcn.combobox: a choice from a list that is typed in to filter. The tree is the control and the whole list; the island `shadcn-combobox` (islands/combobox.ts) adds the input, the filter and the keys.
// Without script the button opens the list, which reads and chooses nothing. The `form` look also holds a kit native select, which posts: it is the whole control without script, and the module lays the drawn control over it.
// The shape `column > island > column > field` is what lets the block sit in a form: core 0.0.1-beta.10 refuses an island as a form's direct child and a field as an island's, and checks only the direct parent (`__tests__/combobox.spec.ts`).
const px = (n: number) => ({ n, unit: 'px' as const })
type Decl = Record<string, unknown>
const FRAMEWORKS = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']
type Row = string | [string, string]
type Group = { heading: string; rows: Row[] }
// the data of shadcn's previews
const TIMEZONES: Group[] = [
  { heading: 'Americas', rows: ['(GMT-5) New York', '(GMT-8) Los Angeles', '(GMT-6) Chicago', '(GMT-5) Toronto', '(GMT-8) Vancouver', '(GMT-3) São Paulo'] },
  { heading: 'Europe', rows: ['(GMT+0) London', '(GMT+1) Paris', '(GMT+1) Berlin', '(GMT+1) Rome', '(GMT+1) Madrid', '(GMT+1) Amsterdam'] },
  { heading: 'Asia/Pacific', rows: ['(GMT+9) Tokyo', '(GMT+8) Shanghai', '(GMT+8) Singapore', '(GMT+4) Dubai', '(GMT+11) Sydney', '(GMT+9) Seoul'] },
]
const STATUSES = ['Backlog', 'Todo', 'In Progress', 'Done', 'Canceled']
const LABELS = ['feature', 'bug', 'enhancement', 'documentation', 'design', 'question', 'maintenance']
const CATEGORIES = ['التكنولوجيا', 'التصميم', 'الأعمال', 'التسويق', 'التعليم', 'الصحة']
const COUNTRIES: [string, string][] = [
  ['Argentina', 'South America (ar)'], ['Australia', 'Oceania (au)'], ['Brazil', 'South America (br)'], ['Canada', 'North America (ca)'], ['China', 'Asia (cn)'],
  ['Colombia', 'South America (co)'], ['Egypt', 'Africa (eg)'], ['France', 'Europe (fr)'], ['Germany', 'Europe (de)'], ['Italy', 'Europe (it)'],
  ['Japan', 'Asia (jp)'], ['Kenya', 'Africa (ke)'], ['Mexico', 'North America (mx)'], ['New Zealand', 'Oceania (nz)'], ['Nigeria', 'Africa (ng)'],
  ['South Africa', 'Africa (za)'], ['South Korea', 'Asia (kr)'], ['United Kingdom', 'Europe (gb)'], ['United States', 'North America (us)'],
]

export function comboboxKit(style: StyleName): BlockDef {
  const v = comboboxValues[style]
  const { styleOf } = buttonKit(style)
  const under = anchoredPlace('bottom', 'start', 6)
  const beside = anchoredPlace('right', 'start', 4)
  const ring = ringOf(style === 'rhea' ? 'card-ring-rhea' : 'card-ring')

  const text = (id: string, name: string, words: string, base: Decl, extra: Decl = {}): Node =>
    ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words }], ...extra }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, ...base } } }) as never

  // shadcn's input is `text-base md:text-sm`: 16 px on a phone, which the module copies to the field it types in
  const typedSize = (n: Node, line = 24): Node => (Object.assign(n.style!, { phone: { size: 16, lineHeight: line / 16 } }), n)

  // the typed control is shadcn's InputGroup: its box, its ring while anything in it has focus, its invalid and disabled looks
  const g = inputGroupValues[style]
  const ringed = (color: unknown) => [{ x: 0, y: 0, blur: 0, spread: 3, color }, ...(g.xs ? [{ style: 'shadcn-shadow-xs' }] : [])]
  const group = (o: { disabled?: boolean; invalid?: boolean; width?: number; chips?: boolean; rtl?: boolean }): Node['style'] => {
    const fill = (o.disabled && g.disabledFill?.light) || g.fill.light || TRANSPARENT
    const dark = (o.disabled && g.disabledFill?.dark) || g.fill.dark
    return {
      base: {
        align: 'center', gap: 4, ...(o.chips ? { wrap: true, padding: [4, 4, 4, 4] } : {}), ...(o.rtl ? { justify: 'end' } : {}), width: 'fill', maxWidth: px(o.width ?? v.width), minHeight: px(v.h), radius: v.radius, bg: fill,
        border: { width: 1, color: o.invalid ? c('destructive') : g.border },
        ...(g.xs ? { shadow: [{ style: 'shadcn-shadow-xs' }] } : {}),
        ...(o.invalid && g.invalidRing ? { shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[20].light }] } : {}),
        ...(o.disabled ? { opacity: 0.5 } : {}),
        transition: { what: g.focus.transition.what, ms: g.focus.transition.ms, ease: 'smooth' },
      },
      ...(dark || (o.invalid && g.invalidRing) ? { dark: { ...(dark ? { bg: dark } : {}), ...(o.invalid && g.invalidRing ? { shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: DESTRUCTIVE_TINT[40].dark }] } : {}) } } : {}),
      focusWithin: o.invalid ? { borderColor: c('destructive'), shadow: ringed(DESTRUCTIVE_TINT[20].light) } : { borderColor: c('ring'), shadow: ringed(g.focus.ring) },
      phone: { direction: 'row' },
    } as never
  }
  const small = (id: string, name: string, label: string, icon: string, extra: Decl = {}, props: Decl = {}, side = 24): Node => {
    const ghost = styleOf('ghost')
    return { id, kind: 'button', name, slot: {}, props: { label, icon, iconOnly: true, type: 'button', ...props }, style: { ...ghost, base: { ...ghost.base, width: px(side), height: px(side), minWidth: px(side), minHeight: px(side), padding: 0, color: c('muted-foreground'), iconSize: 16, ...extra } } } as never
  }
  // a chip's insets are boxes, not padding: turned rows and core's mirroring carry them to the right side
  const inset = (id: string, width: number): Node => ({ id, kind: 'box', name: 'Inset', slot: {}, style: { base: width ? { width: px(width), minWidth: px(width) } : { hidden: true } } }) as never
  const rhea = style === 'rhea'

  type Options = { none?: string; disabled?: boolean; invalid?: boolean; clear?: boolean; auto?: boolean; form?: boolean; rows?: Row[]; groups?: Group[]; hint?: string; icon?: 'globe'; width?: number; list?: { width: number; shift: number; rules: boolean }; chips?: boolean; rtl?: boolean; status?: 'popover' | 'responsive' | 'menu' }
  /** New York's dropdown-menu demo: a card whose ⋯ opens a menu, and the list as that menu's submenu */
  const inMenu = (list: Node): Node[] => {
    const at = anchoredPlace('bottom', 'end', 4)
    const panel = menuParts(style).panel(
      [{ t: 'label', text: 'Actions' }, { t: 'item', text: 'Assign to...' }, { t: 'item', text: 'Set due date...' }, { t: 'sep' }, { t: 'sub', text: 'Apply label', items: [] }, { t: 'sep' }, { t: 'item', text: 'Delete', shortcut: '⌘⌫' }],
      at.base, at.open, true, [], { width: 200 },
    )
    const all = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(all)]
    const sub = all(panel).find((n) => n.id === 'sapplylabel')!
    const opener = all(sub).find((n) => (n.props as { opens?: string } | undefined)?.opens === 'subpanel')!
    opener.id = 'trigger'
    Object.assign(opener.props!, { opens: 'list' })
    // one level less, as the other wrapper below: with the menu's panel the placeholder would be 13 deep in a form (core allows 12)
    const [search, options] = list.children!
    list.children = [search.children![0], options]
    if (style !== 'new-york') {
      Object.assign(list.style!.base!, { padding: [4, 4, 0, 4] })
      Object.assign(options.style!.base!, { margin: [0, -4, 0, -4] })
    }
    // the submenu's own wrapper is left out: a site puts the block inside a page's own levels (core allows 12)
    // no fill on the button (the sub-trigger's `expanded`), which would paint over the chevron: the module lights the row
    Object.assign(sub.children![0].style!, { when: [{ state: 'cbx', is: 'on', decl: { bg: c('accent'), color: c('accent-foreground') } }] })
    delete (all(sub).find((n) => n.id === 'trigger')!.style as { expanded?: object }).expanded
    panel.children!.splice(panel.children!.indexOf(sub), 1, sub.children![0], list)
    const remove = all(panel).find((n) => n.id === 'tdelete')!
    const holder = all(panel).find((n) => n.children?.includes(remove))!
    delete (remove.style!.base as { color?: string }).color
    holder.style!.base = { ...holder.style!.base, color: '#dc2626' } as never
    const ghost = styleOf('ghost')
    const row = { align: 'center', gap: 8 }
    const card: Node = {
      id: 'box',
      kind: 'row',
      name: 'Card',
      slot: {},
      style: { base: { ...row, justify: 'between', width: 'fill', padding: [12, 16, 12, 16], radius: 6, border: { width: 1, color: c('border') } }, phone: { direction: 'row' } } as never,
      children: [
        {
          id: 'words',
          kind: 'row',
          name: 'Words',
          slot: {},
          style: { base: row, phone: { direction: 'row' } },
          children: [
            { id: 'chip', kind: 'box', name: 'Label', slot: {}, style: { base: { padding: [4, 8, 4, 8], radius: 8, bg: c('primary'), color: c('primary-foreground') } }, children: [text('badge', 'Label', LABELS[0], { size: 12, lineHeight: 16 / 12 })] },
            text('task', 'Task', 'Create a new project', { weight: 500, color: c('muted-foreground') }),
          ],
        } as never,
        { id: 'more', kind: 'button', name: 'More', slot: {}, props: { label: '⋯', command: 'toggle-popover', opens: 'panel', type: 'button' }, style: { ...ghost, base: { ...ghost.base, width: px(36), height: px(32), minHeight: px(32) } } } as never,
      ],
    }
    return [card, panel]
  }

  /** `popup`: a button, and the search in the list; else the control is typed in itself */
  const tree = (popup: boolean, o: Options = {}): Node => {
    // the popup preview lists countries under the button's own words, chosen from the start
    const preset = popup && !o.status && style !== 'new-york'
    // New York's submenu touches its menu's row
    const at = o.status === 'popover' ? beside : o.status === 'menu' ? anchoredPlace('right', 'start', 0) : style === 'new-york' && popup ? anchoredPlace('bottom', 'start', 4) : under
    const data: Row[] = o.rows ?? (preset ? ['Select country', ...COUNTRIES.map(([name]) => name)] : FRAMEWORKS)
    const hint = o.hint ?? 'Select a framework'
    const width = o.width ?? (popup ? v.width : v.typed)
    // the popup of a button is 28 px wider than it (`min-w-[calc(var(--anchor-width)+--spacing(7))]`)
    // New York's status demos: a Popover's own 288 beside the button, or 200 under it
    // shadcn's input-group preview: `w-60` and `alignOffset={-28}` from the input, so 3 px left of the control, and no rule between its groups
    const listWidth = o.list?.width ?? (o.status === 'popover' ? 288 : o.status === 'menu' ? 220 : o.status ? 200 : preset ? width + 28 : width)
    // New York's popup lists are a Command: in a Popover (a border, not the ring), 300 px of options
    const command = style === 'new-york' && (popup || Boolean(o.status))
    const outline = styleOf('outline')
    const button: Node = {
      id: 'trigger',
      kind: 'button',
      name: 'Trigger',
      slot: {},
      props: { label: preset ? 'Select country' : 'Select framework...', command: 'toggle-popover', opens: 'list', icon: style === 'new-york' ? 'chevrons-up-down' : 'chevron-down', iconAfter: true, type: 'button' },
      style: { ...outline, ...expandedFill(style), base: { ...outline.base, width: 'fill', justify: 'between', weight: style === 'new-york' ? 500 : 400, minHeight: px(v.h), iconSize: 16 } } as never,
    }
    // the chosen words stand in the tree, so the control looks the same before the module runs (the `clear` look starts chosen)
    const words = o.clear ? FRAMEWORKS[0] : hint
    // shadcn's chips: one for every row, drawn only for a chosen one (the first starts chosen); the module shows, orders and drops them
    const chip = (row: Row, i: number): Node => {
      const label = typeof row === 'string' ? row : row[0]
      // shadcn's remove button: the foreground at half strength, its cross 12 px; rhea's chip is filled with the input colour and its button is 18 px
      const remove = small(`chip${i + 1}x`, 'Remove', o.rtl ? `إزالة ${label}` : `Remove ${label}`, 'close', { color: c('foreground'), opacity: 0.5, size: 12, iconSize: 12 }, {}, rhea ? 18 : 24)
      Object.assign(remove.style!, { hover: { ...(remove.style as { hover?: object }).hover, opacity: 1 } })
      // a chip is never wider than its control: its words end in an ellipsis and its cross stays
      const words = text(`chip${i + 1}t`, 'Label', label, { size: 12, lineHeight: 16 / 12, weight: 500, clampLines: 1, minWidth: px(0) })
      return { id: `chip${i + 1}`, kind: 'row', name: 'Chip', slot: {}, style: { base: { align: 'center', height: px(21), minWidth: px(0), maxWidth: 'fill', radius: rhea ? 16 : 6, bg: c(rhea ? 'input' : 'muted'), color: c('foreground'), ...(i ? { hidden: true } : {}) }, ...(rhea ? { dark: { bg: c('input-50') } } : {}), phone: { direction: 'row' } }, children: [inset(`chip${i + 1}s`, 6), words, inset(`chip${i + 1}g`, rhea ? 2 : 0), remove, inset(`chip${i + 1}e`, rhea ? 2 : 0)] } as never
    }
    const typed: Node = {
      id: 'box',
      kind: 'row',
      name: 'Control',
      slot: {},
      style: group({ ...o, width }),
      children: [
        ...(o.chips ? data.map(chip) : []),
        ...(o.icon ? [{ id: 'icon', kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: toPath(LUCIDE_SVG[o.icon]), view: [24, 24] }, fill: 'none', stroke: { color: c('muted-foreground'), width: 2 } }, style: { base: { width: px(16), height: px(16), minWidth: px(16), margin: [0, 0, 0, 8] } } } as never] : []),
        { id: 'field', kind: 'box', name: 'Field', slot: {}, style: { base: { position: 'relative', width: o.chips ? 'fit' : 'fill', padding: [0, 0, 0, o.icon ? 2 : o.chips ? 6 : 10], ...(o.chips ? { minWidth: px(50) } : {}) } }, children: [typedSize(text('ph', 'Placeholder', words, { ...(o.chips && !o.rtl ? { opacity: 0 } : {}), color: c(o.clear || o.disabled ? 'foreground' : 'muted-foreground'), nowrap: true }))] },
        ...(o.clear ? [small('clear', 'Clear', 'Clear', 'close', { margin: [0, 4, 0, 0] })] : []),
        // the clear look shows the X in the chevron's place while something is chosen
        small('trigger', 'Trigger', hint, 'chevron-down', { margin: [0, 4, 0, 0], ...(o.clear || o.chips ? { hidden: true } : {}) }, { command: 'toggle-popover', opens: 'list', ...(o.disabled ? { disabled: true } : {}) }),
      ],
    }
    if (o.status && o.status !== 'menu') Object.assign(button, { props: { label: '+ Set status', command: 'toggle-popover', opens: 'list', type: 'button' }, style: { ...outline, base: { ...outline.base, width: px(150), justify: 'start', minHeight: px(v.h) } } })
    const box: Node = o.status === 'popover' ? { id: 'box', kind: 'row', name: 'Control', slot: {}, style: { base: { align: 'center', gap: 16 }, phone: { direction: 'row' } }, children: [text('status', 'Label', 'Status', { color: c('muted-foreground') }), button] } as never : popup ? { id: 'box', kind: 'box', name: 'Control', slot: {}, style: { base: { width: 'fill', maxWidth: px(width) } }, children: [button] } : typed

    const boxed = style !== 'new-york'
    const inner: Node = { id: 'field', kind: 'box', name: 'Search field', slot: {}, style: { base: { position: 'relative', width: 'fill', height: px(boxed ? v.h - 2 : 35), ...(boxed ? { padding: [0, 0, 0, 10] } : {}) } }, children: [boxed ? typedSize(text('ph', 'Placeholder', o.status ? (o.status === 'popover' ? 'Change status...' : o.status === 'menu' ? 'Filter label...' : 'Filter status...') : boxed ? 'Search' : 'Search framework...', { lineHeight: v.h / 14, color: c('muted-foreground'), nowrap: true }), v.h) : text('ph', 'Placeholder', o.status ? (o.status === 'popover' ? 'Change status...' : o.status === 'menu' ? 'Filter label...' : 'Filter status...') : boxed ? 'Search' : 'Search framework...', { lineHeight: 35 / 14, color: c('muted-foreground'), nowrap: true })] }
    // the same nodes in every style: the boxed field of Nova and Rhea has its magnifier hidden
    const glass = { id: 'glass', kind: 'shape', name: 'Icon', slot: {}, props: { geometry: { type: 'path', d: toPath(LUCIDE_SVG.search), view: [24, 24] }, fill: 'none', stroke: { color: c(style === 'new-york' ? 'foreground' : 'muted-foreground'), width: 2 } }, style: { base: { width: px(16), height: px(16), minWidth: px(16), ...(style === 'new-york' ? { opacity: 0.5 } : {}), ...(boxed ? { hidden: true } : {}) } } } as never
    // shadcn's content tints its boxed search: `bg-input/30 border-input/30` in nova (rhea's group is filled already); it spans the list but its 4 px margins
    const searchBox = group({ width: listWidth - 8 }) as { base: Decl }
    // as wide as the sheet on a phone
    if (o.status === 'responsive') delete searchBox.base.maxWidth
    if (style === 'nova') Object.assign(searchBox.base, { bg: c('input-30'), border: { width: 1, color: c('input-30') } })
    const sbox: Node = { id: 'sbox', kind: 'row', name: 'Search', slot: {}, style: boxed ? (searchBox as never) : ({ base: { align: 'center', gap: 8, padding: [0, 12, 0, 12], borderBottom: { width: 1, color: c('border') } }, phone: { direction: 'row' } } as never), children: [glass, inner] }
    const search: Node = { id: 'search', kind: 'box', name: 'Search', slot: {}, style: { base: { padding: boxed ? [4, 4, 0, 4] : 0 } }, children: [sbox] }
    const line = (id: string, name: string, words: string, base: Decl): Node => text(id, name, words, { width: 'fill', ...base })
    let n = 0
    const item = (row: Row): Node => {
      const at = `item${++n}`
      const [label, more] = typeof row === 'string' ? [row] : row
      const title = line(`${at}t`, 'Label', label, more ? { weight: 500, lineHeight: 19.25 / 14 } : {})
      return {
        id: at,
        kind: 'row',
        name: 'Item',
        slot: {},
        style: {
          base: { align: 'center', gap: 8, padding: [v.item.py + (more ? 1 : 0), more ? 9 : 8, v.item.py + (more ? 1 : 0), v.item.pl + (more ? 1 : 0)], radius: v.item.radius, cursor: 'default' },
          phone: { direction: 'row' },
          when: [{ state: 'cbx', is: 'on', decl: { bg: c('accent'), color: c('accent-foreground') } }],
        } as never,
        children: [
          more ? ({ id: `${at}w`, kind: 'column', name: 'Words', slot: {}, style: { base: { width: 'fill', gap: 0 } }, children: [title, line(`${at}d`, 'Description', more, { size: 12, lineHeight: 1.5, color: c('muted-foreground') })] } as never) : title,
          { id: `${at}c`, kind: 'shape', name: 'Check', slot: {}, props: { geometry: { type: 'path', d: 'M20 6 9 17l-5-5', view: [24, 24] }, fill: 'none', stroke: { color: command ? c('muted-foreground') : 'currentColor', width: 2 } }, style: { base: { width: px(16), height: px(16), minWidth: px(16), opacity: preset && n === 1 ? 1 : 0, ...(o.status ? { hidden: true } : {}) } } } as never,
        ],
      }
    }
    const rows: Node[] = o.groups
      ? o.groups.flatMap((g, i): Node[] => [
          { id: `group${i + 1}`, kind: 'column', name: g.heading, slot: {}, style: { base: { gap: 0 } }, children: [text(`group${i + 1}l`, 'Heading', g.heading, { size: 12, lineHeight: 16 / 12, padding: [6, 8, 6, 8], color: c('muted-foreground') }), ...g.rows.map(item)] } as never,
          ...(i < o.groups!.length - 1 && o.list?.rules !== false ? [{ id: `sep${i + 1}`, kind: 'box', name: 'Rule', slot: {}, style: { base: { height: px(1), minHeight: px(1), margin: [4, -4, 4, -4], bg: c('border') } } } as never] : []),
        ])
      : data.map(item)
    const options: Node = {
      id: 'options',
      kind: 'column',
      name: 'Options',
      slot: {},
      style: { base: { padding: 4, gap: 0, maxHeight: px(style !== 'new-york' ? 252 : command ? 300 : 348), overflow: 'scroll-y' } },
      children: [text('empty', 'Empty', o.rtl ? 'لا توجد نتائج' : o.status ? (o.status === 'menu' ? 'No label found.' : 'No results found.') : o.none ?? 'No items found.', { textAlign: 'center', padding: [8, 0, 8, 0], color: c('muted-foreground'), hidden: true }), ...rows],
    }
    const list: Node = {
      id: 'list',
      kind: 'column',
      name: 'List',
      slot: {},
      props: { layer: 'popover-auto' },
      style: {
        base: { ...at.base, ...(o.list ? { move: { ...(at.base as { move: object }).move, x: px(o.list.shift) } } : {}), width: px(listWidth), padding: 0, gap: 0, radius: v.popup.radius, bg: c('popover'), color: c('popover-foreground'), overflow: 'clip', shadow: [...(command && o.status !== 'menu' ? [] : [{ x: 0, y: 0, blur: 0, spread: 1, color: ring.light }]), { style: `shadcn-shadow-${v.popup.shadow}` }], ...(command && o.status !== 'menu' ? { border: { width: 1, color: c('border') } } : {}), transition: { what: 'all', ms: 100, ease: 'ease', opening: true } },
        ...(ring.dark && !(command && o.status !== 'menu') ? { dark: { shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: ring.dark }, { style: `shadcn-shadow-${v.popup.shadow}` }] } } : {}),
        open: { ...at.open, ...(o.list ? { move: { x: px(o.list.shift), y: px(0) } } : {}) },
      } as never,
      children: popup ? [search, options] : [options],
    }
    // New York's popup is a Command: the first match is marked, and letters in order match
    const settings = { ...(o.auto || o.chips ? { auto: true } : {}), ...(popup && !boxed && !o.status ? { toggle: true } : {}), ...(o.invalid ? { invalid: true } : {}), ...((popup && !boxed) || o.status ? { command: true } : {}), ...(o.status === 'responsive' ? { sheet: true } : {}) }
    // shadcn's right-to-left preview stands under a label
    const parts: Node[] = o.rtl ? [{ id: 'wrap', kind: 'column', name: 'Field', slot: {}, style: { base: { gap: 8, width: 'fill', maxWidth: px(width) } }, children: [text('lb', 'Label', 'الفئات', { weight: 500, lineHeight: 19.25 / 14 }), box] } as never, list] : [box, list]
    if (o.form) {
      const field = structuredClone(nativeSelectKit(style).looks[0].tree) as Node
      field.id = 'value'
      // the words and the values are the rows': the module matches an option to a row by its words
      field.props = { ...field.props, name: 'subject', label: 'Framework', placeholder: 'Select a framework', options: FRAMEWORKS.map((label) => ({ value: label.toLowerCase(), label })) }
      field.style!.base = { ...field.style!.base, width: px(width), maxWidth: 'fill' } as never
      // the module lays the control over the select, inside its label: the label's colour and weight stop here
      box.style!.base = { ...box.style!.base, hidden: true, color: c('foreground'), weight: 400 } as never
      parts.unshift({ id: 'native', kind: 'column', name: 'Field', slot: {}, children: [field] })
    }
    if (o.rtl) parts.splice(0, parts.length, ...parts.map(mirrored))
    // a hidden chip needs no place of its own in the turned row (the module orders the shown ones): one class for all, not one each
    const oneClass = (n: Node) => {
      const base = n.style?.base as { hidden?: boolean; order?: number } | undefined
      if (/^chip\d+$/.test(n.id) && base?.hidden) delete base.order
      n.children?.forEach(oneClass)
    }
    if (o.rtl) parts.forEach(oneClass)
    if (o.status === 'menu') parts.splice(0, parts.length, ...inMenu(list))
    const island = { id: 'combo', kind: 'island', name: 'Script', slot: {}, props: { island: 'shadcn-combobox', ...(Object.keys(settings).length ? { settings } : {}) }, style: { base: { width: 'fill' } }, children: parts }
    return { id: 'root', kind: 'column', name: 'Combobox', slot: {}, state: [{ name: 'cbx', values: ['off', 'on'], initial: 'off' }], style: { base: { width: 'fill' } }, children: [island] } as never
  }

  const look = (id: string, name: string, t: Node) => ({ id, name, tree: t })
  return {
    id: 'shadcn.combobox',
    version: 1,
    name: 'Combobox',
    category: 'navigation',
    guide:
      'A choice from a typed-to-filter list. Looks: default, popup (search inside), groups, custom-items, multiple, input-group, rtl, popover, responsive (sheet on phones), dropdown-menu, clear, auto-highlight, disabled, invalid, form (in shadcn.form, posts). Choices are the item rows; in form the field value holds the same words in its options, takes required. Site only, needs the kit’s script (without it form is a plain select). dropdown-menu in Nova and Rhea needs limits.css 18000.',
    looks: [
      look('default', 'Default', tree(false)),
      look('popup', 'Popup', tree(true)),
      look('groups', 'Groups', tree(false, { groups: TIMEZONES, hint: 'Select a timezone', none: 'No timezones found.' })),
      look('custom-items', 'Custom items', tree(false, { rows: COUNTRIES, hint: 'Search countries...', none: 'No countries found.' })),
      look('multiple', 'Multiple', tree(false, { chips: true, width: 320, hint: 'Add framework' })),
      look('rtl', 'Right to left', tree(false, { chips: true, rtl: true, rows: CATEGORIES, width: 320, hint: 'أضف فئات' })),
      look('popover', 'Popover', tree(true, { status: 'popover', rows: STATUSES })),
      look('responsive', 'Responsive', tree(true, { status: 'responsive', rows: STATUSES })),
      look('dropdown-menu', 'Dropdown menu', tree(true, { status: 'menu', rows: LABELS, width: 200 })),
      look('input-group', 'Input group', tree(false, { groups: TIMEZONES, hint: 'Select a timezone', none: 'No timezones found.', icon: 'globe', width: 236, list: { width: 240, shift: -3, rules: false } })),
      look('clear', 'Clear', tree(false, { clear: true })),
      look('auto-highlight', 'Auto highlight', tree(false, { auto: true })),
      look('disabled', 'Disabled', tree(false, { disabled: true })),
      look('invalid', 'Invalid', tree(false, { invalid: true })),
      look('form', 'Form', tree(false, { form: true })),
    ],
    settings: [
      { key: 'empty', label: 'No results', type: 'text', actions: [{ do: 'set', path: 'empty.props.runs' }] },
    ],
  }
}

export const combobox: BlockDef = comboboxKit('new-york')
