import type { BlockDef, Node, Setting, StateDecl } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { menuParts, type MenuRow } from './dropdown-menu.ts'
import { anchoredPlace, type Side } from './popup.ts'
import { scripted } from './scripted.ts'

// shadcn.context-menu: shadcn v4 context-menu.tsx at c666d3cf, the menus of the docs' previews (measured on ui.shadcn.com/docs/components/base/context-menu, 2026-12-28).
// The menu is shadcn.dropdown-menu's (`menuParts`: its panel, rows, numbers and keys). Core has no right-click trigger, so the island `shadcn-context-menu` (src/islands/context-menu.ts) opens the panel at the pointer, on right-click, Shift+F10, the menu key and a long press.
// Without script the browser's own menu opens on right-click, so the area also holds an "Actions" button that opens the same menu, seen when the keyboard reaches it: the script changes nothing that shows.
const item = (text: string, o: Partial<Extract<MenuRow, { t: 'item' }>> = {}): MenuRow => ({ t: 'item', text, ...o })
const check = (text: string, on?: boolean): MenuRow => ({ t: 'check', text, on })
const radio = (group: string, text: string, on?: boolean): MenuRow => ({ t: 'radio', group, text, on })
const label = (text: string): MenuRow => ({ t: 'label', text })
const sep: MenuRow = { t: 'sep' }
const back = (keys: boolean): MenuRow[] => [item('Back', keys ? { shortcut: '⌘[' } : {}), item('Forward', { disabled: true, ...(keys ? { shortcut: '⌘]' } : {}) }), item('Reload', keys ? { shortcut: '⌘R' } : {})]
const tools = (width: number): MenuRow => ({ t: 'sub', text: 'More Tools', width, items: [item('Save Page...'), item('Create Shortcut...'), item('Name Window...'), sep, item('Developer Tools'), sep, item('Delete', { destructive: true })] })

/** The menu of each preview and its width (min-w-36 is 144; the demo is w-48, New York's w-52). */
const MENUS: Record<string, { name: string; width?: number; rows: MenuRow[] }> = {
  default: {
    name: 'Default',
    width: 192,
    rows: [...back(true), tools(176), sep, check('Show Bookmarks', true), check('Show Full URLs'), sep, label('People'), radio('who', 'Pedro Duarte', true), radio('who', 'Colm Tuite')],
  },
  basic: { name: 'Basic', rows: back(false) },
  sides: { name: 'Sides', rows: [item('Back'), item('Forward'), item('Reload')] },
  submenu: { name: 'Submenu', rows: [item('Copy', { shortcut: '⌘C' }), item('Cut', { shortcut: '⌘X' }), tools(144)] },
  shortcuts: { name: 'Shortcuts', rows: [...back(true), sep, item('Save', { shortcut: '⌘S' }), item('Save As...', { shortcut: '⇧⌘S' })] },
  groups: {
    name: 'Groups',
    rows: [label('File'), item('New File', { shortcut: '⌘N' }), item('Open File', { shortcut: '⌘O' }), item('Save', { shortcut: '⌘S' }), sep, label('Edit'), item('Undo', { shortcut: '⌘Z' }), item('Redo', { shortcut: '⇧⌘Z' }), sep, item('Cut', { shortcut: '⌘X' }), item('Copy', { shortcut: '⌘C' }), item('Paste', { shortcut: '⌘V' }), sep, item('Delete', { shortcut: '⌫', destructive: true })],
  },
  icons: { name: 'Icons', rows: [item('Copy', { icon: 'copy' }), item('Cut', { icon: 'scissors' }), item('Paste', { icon: 'clipboard-paste' }), sep, item('Delete', { icon: 'trash', destructive: true })] },
  checkboxes: { name: 'Checkboxes', width: 200, rows: [check('Show Bookmarks Bar', true), check('Show Full URLs'), check('Show Developer Tools', true)] },
  radio: { name: 'Radio', rows: [label('People'), radio('who', 'Pedro Duarte', true), radio('who', 'Colm Tuite'), sep, label('Theme'), radio('tone', 'Light', true), radio('tone', 'Dark'), radio('tone', 'System')] },
  // shadcn's context-menu-rtl example; its words are English here (they key the items' ids) and Arabic by `mirrored`
  rtl: {
    name: 'Right to left',
    width: 192,
    rows: [
      { t: 'sub', text: 'Navigation', width: 176, id: 'subnav', items: [item('Back', { icon: 'arrow-left', shortcut: '⌘[' }), item('Forward', { icon: 'arrow-right', shortcut: '⌘]', disabled: true }), item('Reload', { icon: 'rotate-cw', shortcut: '⌘R' })] },
      { t: 'sub', text: 'More Tools', width: 176, items: [item('Save Page...'), item('Create Shortcut...'), item('Name Window...'), sep, item('Developer Tools'), sep, item('Delete', { destructive: true })] },
      sep, check('Show Bookmarks', true), check('Show Full URLs'), sep, label('People'), radio('who', 'Pedro Duarte', true), radio('who', 'Colm Tuite'),
    ],
  },
  destructive: { name: 'Destructive', rows: [item('Edit', { icon: 'pencil' }), item('Share', { icon: 'share' }), sep, item('Delete', { icon: 'trash', destructive: true })] },
}

const ARABIC: Record<string, string> = { 'Long press here': 'اضغط مطولاً هنا', 'Right click here': 'انقر بزر الماوس الأيمن هنا', Actions: 'إجراءات', Navigation: 'التنقل', Back: 'رجوع', Forward: 'تقدم', Reload: 'إعادة تحميل', 'More Tools': 'المزيد من الأدوات', 'Save Page...': 'حفظ الصفحة...', 'Create Shortcut...': 'إنشاء اختصار...', 'Name Window...': 'تسمية النافذة...', 'Developer Tools': 'أدوات المطور', Delete: 'حذف', 'Show Bookmarks': 'إظهار الإشارات المرجعية', 'Show Full URLs': 'إظهار عناوين URL الكاملة', People: 'الأشخاص' }
const swapped = (v: unknown) => (Array.isArray(v) && v.length === 4 ? [v[0], v[3], v[2], v[1]] : v)
/** One declaration with its sides turned, as core turns every one on a right-to-left page. */
const turned = (d: any) => {
  if (!d) return d
  const o = { ...d }
  if (o.padding) o.padding = swapped(o.padding)
  if (o.margin) o.margin = swapped(o.margin)
  if (o.inset) {
    const { left, right, ...rest } = o.inset
    o.inset = { ...rest, ...(left ? { right: left } : {}), ...(right ? { left: right } : {}) }
  }
  for (const key of ['textAlign', 'justify', 'align']) if (o[key] === 'start' || o[key] === 'end') o[key] = o[key] === 'start' ? 'end' : 'start'
  if (o.anchor) o.anchor = { ...o.anchor, side: o.anchor.side === 'end' ? 'start' : o.anchor.side === 'start' ? 'end' : o.anchor.side }
  if (typeof o.origin === 'string') o.origin = o.origin.replace(/left|right/, (x: string) => (x === 'left' ? 'right' : 'left'))
  if (o.move) o.move = { ...o.move, x: { ...o.move.x, n: -o.move.x.n || 0 } }
  return o
}
/** A right-to-left block drawn on a left-to-right page. On a right-to-left site core turns a tree itself, so there the setting leaves it as built (`worded`). */
const mirrored = (n: Node): Node => {
  const { props } = worded(n) as { props: Record<string, any> }
  const placement = n.placement ? { ...n.placement, from: n.placement.from === 'end' ? ('start' as const) : ('end' as const) } : undefined
  const align = (n.slot as { align?: string }).align
  const slot = align === 'start' || align === 'end' ? { ...n.slot, align: align === 'start' ? 'end' : 'start' } : n.slot
  const style = n.style && Object.fromEntries(Object.entries(n.style as Record<string, any>).map(([k, v]) => [k, k === 'when' ? v.map((w: any) => ({ ...w, decl: turned(w.decl) })) : turned(v)]))
  return { ...n, slot: slot as never, props, ...(placement ? { placement } : {}), ...(style ? { style: style as never } : {}), ...(n.children ? { children: n.children.map(mirrored) } : {}) }
}
/** A tree with the example's Arabic words and its chevrons turned, nothing moved. */
const worded = (n: Node): Node => {
  const props = { ...(n.props as Record<string, any>) }
  if (props.runs) Object.assign(props, { runs: props.runs.map((r: { text: string }) => ({ ...r, text: ARABIC[r.text] ?? r.text })), ...(n.name === 'Shortcut' ? {} : { dir: 'rtl' }) })
  // a button has no direction of its own: the embedding marks keep its Arabic words and ellipsis in order
  if (ARABIC[props.label]) props.label = `\u202b${ARABIC[props.label]}\u202c`
  if (props.name === 'chevron-right') props.name = 'chevron-left'
  // the sub trigger's chevron, a shape placed from its button's end
  if (n.name === 'Chevron' && n.placement) props.geometry = { ...props.geometry, d: 'M14.2929 18.7071L8.2929 12.7071A1 1 0 0 1 8.2929 11.2929L14.2929 5.2929A1 1 0 0 1 15.7071 6.7071L10.4142 12L15.7071 17.2929A1 1 0 0 1 14.2929 18.7071Z' }
  return { ...n, props, ...(n.children ? { children: n.children.map(worded) } : {}) }
}
/** The parts of the `rtl` look a setting or the module names by id; every other takes an `r`, so the setting `rtl` finds nothing to write in the other looks. */
const FIXED = new Set(['root', 'area', 'hint', 'touchhint', 'live', 'panel'])
const own = (n: Node): Node => {
  const opens = (n.props as { opens?: string } | undefined)?.opens
  return { ...n, id: FIXED.has(n.id) ? n.id : `${n.id}r`, ...(opens && !FIXED.has(opens) ? { props: { ...n.props, opens: `${opens}r` } } : {}), ...(n.children ? { children: n.children.map(own) } : {}) } as Node
}
/** The two options of the setting `rtl`: every place where `mirrored` moves something in `built`, written or left as built. */
const turns = (built: Node, turned: Node) => {
  const mirror: { write: Record<string, unknown>; remove: string[] } = { write: {}, remove: [] }
  const site: typeof mirror = { write: {}, remove: [] }
  const walk = (a: any, b: any): void => {
    for (const [path, x, y] of [['style', a.style, b.style], ['slot.align', a.slot.align, b.slot.align], ['placement.from', a.placement?.from, b.placement?.from]] as const) {
      // a FIXED part is in every look, so nothing is written on it: `mirrored` changes only the panel's origin there, which the module sets itself
      if (FIXED.has(a.id) || JSON.stringify(x) === JSON.stringify(y)) continue
      for (const [o, v] of [[mirror, y], [site, x]] as const) if (v === undefined) o.remove.push(`${a.id}.${path}`); else o.write[`${a.id}.${path}`] = v
    }
    a.children?.forEach((k: Node, i: number) => walk(k, b.children[i]))
  }
  walk(built, turned)
  return { mirror, site }
}

const px = (n: number) => ({ n, unit: 'px' as const })
/** A copy of a tree with `n` after every id and every `opens`, for a look with more than one menu. */
const numbered = (node: Node, n: number): Node => {
  const props = node.props as { opens?: string } | undefined
  return { ...node, id: `${node.id}${n}`, ...(props?.opens ? { props: { ...props, opens: `${props.opens}${n}` } } : {}), ...(node.children ? { children: node.children.map((k) => numbered(k, n)) } : {}) } as Node
}
/** A button in a form submits it unless it says it does not. */
const typed = (node: Node): Node => {
  if (node.kind === 'button') node.props = { ...node.props, type: 'button' }
  // forced colours drop a chosen row's fill and shadow: an all but clear outline (core refuses alpha 00) shows there, and nowhere else
  const focus = (node.style as { focus?: { outline?: unknown } } | undefined)?.focus
  if (focus?.outline === 'none') node.style = { ...node.style, focus: { ...focus, outline: { color: '#00000001', width: 2, offset: -2 } } } as never
  node.children?.forEach(typed)
  return node
}
/** The side the menu opens on from the pointer; `data-s-side` on the area is what the island reads. */
// `end` is the side reading goes to (right; left on a right-to-left page); the four others are the screen's
const SIDE_CHOICES: (Side | 'end')[] = ['end', 'right', 'left', 'top', 'bottom']

export function contextMenuKit(style: StyleName): BlockDef {
  // Base's submenu inherits the context menu's `alignOffset={4}` (its dropdown's is -3); New York's, Radix's, stands level with its row
  // and New York's sub trigger stays lit while its submenu is open, Base's does not
  const menu = menuParts(style, style === 'new-york' ? 0 : 4, style === 'new-york')
  // at a window's edge Radix (New York) turns the menu to the other side of the pointer and Base only slides it: the module reads which
  const edge: StateDecl[] = style === 'new-york' ? [{ name: 'edge', values: ['flip', 'slide'], initial: 'flip' }] : []
  let rtl = {} as ReturnType<typeof turns>
  const tree = (look: string): Node => {
    const { rows: plain, width: w } = MENUS[look]
    // New York's demo sets its items, sub trigger and label in line with the check items' words
    const rows = style === 'new-york' && look === 'default' ? plain.map((r) => (r.t === 'item' || r.t === 'sub' || r.t === 'label' ? { ...r, inset: true } : r)) : plain
    const width = style === 'new-york' && look === 'default' ? 208 : w
    const states: StateDecl[] = rows.flatMap((r): StateDecl[] => (r.t === 'check' ? [{ name: menu.id('c', r.text), values: ['off', 'on'], initial: r.on ? 'on' : 'off' }] : []))
    for (const group of new Set(rows.flatMap((r) => (r.t === 'radio' ? [r.group!] : [])))) {
      const of = rows.filter((r): r is Extract<MenuRow, { t: 'radio' }> => r.t === 'radio' && r.group === group)
      states.push({ name: group, values: of.map((r) => menu.id('', r.text)), initial: menu.id('', (of.find((r) => r.on) ?? of[0]).text) })
    }
    // the closed look and the opening of an anchored panel
    const at = anchoredPlace('bottom', 'start', 4)
    // no `anchor`: the island places the panel, and the anchor's rules put the default look over a page's css; opened without script it stands in the middle of the window
    // and `overflow`: the browser's popover scrolls (`auto`), which an anchored panel does not, and which greys the check marks' edges
    const { anchor: _, ...rest } = at.base as Record<string, unknown>
    const base = { ...rest, overflow: 'visible' } as typeof at.base
    // the root sets no width: a centred site would centre a root with a `maxWidth` (centred-site.spec), so the area carries it, under the root's own align
    const narrow = (n: number) => ({ width: px(n), maxWidth: { n: 100, unit: '%' as const } })
    const out: Node = {
      id: 'root',
      kind: 'column',
      name: 'Context menu',
      slot: {},
      style: { base: { width: 'fill', gap: 0, align: 'start' } },
      // the module holds only the menu: the area is the owner's, and no island stands inside another
      children: [
        scripted('context-menu', [typed(menu.panel(rows, base, at.open, true, states, { width: width ?? 144 }))], { position: 'absolute' }),
        {
          id: 'area',
          kind: 'column',
          name: 'Area',
          slot: {},
          state: [{ name: 'side', values: [...SIDE_CHOICES], initial: 'end' }, ...edge],
          style: { base: { position: 'relative', width: 'fill', aspect: style === 'new-york' ? 2 : 1.7778, justify: 'center', align: 'center', size: 14, lineHeight: 20 / 14, border: { width: 1, color: c('border'), style: 'dashed' }, radius: style === 'new-york' ? 8 : 14 } as never },
          children: [
            { id: 'hint', kind: 'text', name: 'Trigger text', slot: {}, props: { level: 'p', runs: [{ text: 'Right click here' }] }, style: { base: { margin: 0 } } },
            // a touch screen has no right click: the island shows this one there (core's styles cannot ask the pointer)
            { id: 'touchhint', kind: 'text', name: 'Touch trigger text', slot: {}, props: { level: 'p', runs: [{ text: 'Long press here' }] }, style: { base: { hidden: true, margin: 0 } } },
            { id: 'more', kind: 'button', name: 'Actions', slot: {}, props: { label: 'Actions', type: 'button', command: 'toggle-popover', opens: 'panel' }, style: { base: { position: 'absolute', inset: { bottom: px(0), right: px(0) }, minHeight: px(24), opacity: 0 }, focus: { opacity: 1, outline: { color: '#00000001', width: 2, offset: -2 }, shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] } } as never },
          ],
        },
      ],
    }
    if (look === 'sides') {
      // the docs' preview: four areas, two by two, each with its own menu on its own side
      const one = (side: Side, n: number): Node => {
        const [island, area] = out.children!.map((c) => (n ? numbered(c, n + 1) : c))
        const hint = area.children![0]
        const worded = (node: Node, text: string) => ({ ...node, props: { ...(node.props as object), runs: [{ text }] } }) as Node
        area.children!.splice(0, 2, worded(hint, `Right click (${side})`), worded(area.children![1], `Long press (${side})`))
        area.state = [{ name: 'side', values: [...SIDE_CHOICES], initial: side }, ...edge]
        return { id: `cell${n + 1}`, kind: 'column', name: 'Menu and area', slot: {}, style: { base: { width: 'fill', minWidth: px(0) } }, children: [island, area] }
      }
      const pair = (id: string, a: Node, b: Node): Node => ({ id, kind: 'row', name: 'Areas', slot: {}, style: { base: { ...narrow(384), gap: 16, wrap: false } as never, phone: { direction: 'row' } }, children: [a, b] })
      return { ...out, style: { base: { ...out.style!.base, gap: 16 } }, children: [pair('top', one('top', 0), one('right', 1)), pair('bottom', one('bottom', 2), one('left', 3))] }
    }
    const area = out.children!.find((c) => c.id === 'area')!
    area.style = { ...area.style, base: { ...area.style!.base, ...narrow(style === 'new-york' ? 300 : 320) } }
    if (look !== 'rtl') return out
    // `data-s-reading`: the island turns the side arrows round, core's follow the page's direction
    area.state = [{ name: 'side', values: [...SIDE_CHOICES], initial: 'left' }, { name: 'reading', values: ['rtl', 'ltr'], initial: 'rtl' }, ...edge]
    // the root stays as it is: turning its `align` would put the block at the far edge of the page
    const built = { ...out, children: out.children!.map(own) }
    const turned = { ...built, children: built.children.map(mirrored) }
    rtl = turns(built, turned)
    return turned
  }
  const looks = Object.entries(MENUS).map(([id, m]) => ({ id, name: m.name, tree: tree(id) }))
  // `sides` has four areas: each setting reaches all of them
  const areas = (path: (n: string) => string) => ['', '2', '3', '4'].map(path)
  const settings: Setting[] = [
    { key: 'label', label: 'Trigger text', type: 'text', actions: [{ do: 'set', path: areas((n) => `hint${n}.props.runs.0.text`) }] },
    { key: 'touchLabel', label: 'Trigger text on touch screens', type: 'text', actions: [{ do: 'set', path: areas((n) => `touchhint${n}.props.runs.0.text`) }] },
    { key: 'side', label: 'Side', type: 'select', options: SIDE_CHOICES.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: areas((n) => `area${n}.state.0.initial`) }] },
    { key: 'rtl', label: 'Right to left (that look)', type: 'select', options: [{ label: 'Drawn from the right, on a left-to-right site', value: 'mirror' }, { label: 'As the site reads (a right-to-left site mirrors it)', value: 'site' }], actions: [{ do: 'choose', options: rtl, default: 'mirror' }] },
  ]
  return {
    id: 'shadcn.context-menu',
    version: 1,
    name: 'Context menu',
    category: 'containers',
    guide:
      "A menu at the pointer: right-click, Shift+F10, the menu key or a long press. Looks: default, basic, sides, submenu, shortcuts, groups, icons, checkboxes, radio, destructive, rtl (Arabic; needs culm.json \"limits\": {\"css\": 17000}; on a right-to-left site set rtl to site). Settings: label, touchLabel, side, rtl. Put your own blocks in the area. Without script an Actions button (keyboard) opens the menu. Site only.",
    looks,
    settings,
  }
}

export const contextMenuBlock: BlockDef = contextMenuKit('new-york')
