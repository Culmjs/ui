// The page recipes of lane small-scripts (context menu, resizable, input OTP), kept apart from build-style-reference.ts so the lanes do not edit the same lines.
// build-style-reference.ts merges `SMALL_PAGES` into `PAGES`. The content is the base docs' previews, for every style. Types only are imported from it.
import type { Classes, PageStyle } from './build-style-reference.ts'
import { LUCIDE, svgOf } from '../../shadcn/src/blocks/icon-shape.ts'

type Of = (component: string) => Classes
type Entry = { note: string; page: (of: Of, head: string, style: PageStyle) => string; flavour?: Partial<Record<PageStyle, 'base' | 'radix'>>; css?: string }

const icon = (name: keyof typeof LUCIDE, cls = '') => svgOf(name, cls)
const CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"></path></svg>'
const DOT = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" class="lucide lucide-circle size-2 fill-current"><circle cx="12" cy="12" r="10"></circle></svg>'
const CHEVRON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right ml-auto"><path d="m9 18 6-6-6-6"></path></svg>'

type Row = string | [string, { k?: string; off?: boolean; bad?: boolean; icon?: keyof typeof LUCIDE; check?: boolean; radio?: boolean; sub?: boolean; label?: boolean }]
const SEP = '-'
const back = (keys: boolean): Row[] => [['Back', { k: keys ? '⌘[' : undefined }], ['Forward', { k: keys ? '⌘]' : undefined, off: true }], ['Reload', { k: keys ? '⌘R' : undefined }]]
/** The menus of shadcn.context-menu's looks, in the block's order, with their widths in nova and rhea (New York's demo is w-52). */
export const CONTEXT_MENUS: [string, number, Row[]][] = [
  ['default', 192, [...back(true), ['More Tools', { sub: true }], SEP, ['Show Bookmarks', { check: true }], ['Show Full URLs', { check: false }], SEP, ['People', { label: true }], ['Pedro Duarte', { radio: true }], ['Colm Tuite', { radio: false }]]],
  ['basic', 144, back(false)],
  ['sides', 144, [['Back', {}], ['Forward', {}], ['Reload', {}]]],
  ['submenu', 144, [['Copy', { k: '⌘C' }], ['Cut', { k: '⌘X' }], ['More Tools', { sub: true }]]],
  ['shortcuts', 144, [...back(true), SEP, ['Save', { k: '⌘S' }], ['Save As...', { k: '⇧⌘S' }]]],
  ['groups', 144, [['File', { label: true }], ['New File', { k: '⌘N' }], ['Open File', { k: '⌘O' }], ['Save', { k: '⌘S' }], SEP, ['Edit', { label: true }], ['Undo', { k: '⌘Z' }], ['Redo', { k: '⇧⌘Z' }], SEP, ['Cut', { k: '⌘X' }], ['Copy', { k: '⌘C' }], ['Paste', { k: '⌘V' }], SEP, ['Delete', { k: '⌫', bad: true }]]],
  ['icons', 144, [['Copy', { icon: 'copy' }], ['Cut', { icon: 'scissors' }], ['Paste', { icon: 'clipboard-paste' }], SEP, ['Delete', { icon: 'trash', bad: true }]]],
  ['checkboxes', 200, [['Show Bookmarks Bar', { check: true }], ['Show Full URLs', { check: false }], ['Show Developer Tools', { check: true }]]],
  ['radio', 144, [['People', { label: true }], ['Pedro Duarte', { radio: true }], ['Colm Tuite', { radio: false }], SEP, ['Theme', { label: true }], ['Light', { radio: true }], ['Dark', { radio: false }], ['System', { radio: false }]]],
  ['destructive', 144, [['Edit', { icon: 'pencil' }], ['Share', { icon: 'share' }], SEP, ['Delete', { icon: 'trash', bad: true }]]],
  // context-menu-rtl.tsx, drawn with `dir="rtl"` and the logical classes its ui-rtl component has
  ['rtl', 192, [['التنقل', { sub: true }], ['المزيد من الأدوات', { sub: true }], SEP, ['إظهار الإشارات المرجعية', { check: true }], ['إظهار عناوين URL الكاملة', { check: false }], SEP, ['الأشخاص', { label: true }], ['Pedro Duarte', { radio: true }], ['Colm Tuite', { radio: false }]]],
]
/** The open submenu "More Tools" (w-44 in the rtl preview, 144 in the submenu one): the last cell. */
export const SUBMENU: Row[] = [['Save Page...', {}], ['Create Shortcut...', {}], ['Name Window...', {}], SEP, ['Developer Tools', {}], SEP, ['Delete', { bad: true }]]
const logical = (html: string) => html.replace(/(?<![\w-])(-?)(pl|pr|ml|mr|left|right)-(?=[\w\[])/g, (_, neg, k: string) => `${neg}${({ pl: 'ps', pr: 'pe', ml: 'ms', mr: 'me', left: 'start', right: 'end' } as Record<string, string>)[k]}-`)

const contextMenu: Entry = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: 1 the trigger area (examples/context-menu-example.tsx's, New York's context-menu-demo.tsx's size); then one open menu per look of shadcn.context-menu, each in a [data-cell] wrapper, in the order ${CONTEXT_MENUS.map((m) => m[0]).join(', ')}. The submenus are closed; the last cell is the open submenu More Tools.`,
  flavour: { 'new-york': 'radix' },
  page: (of, head, style) => {
    const m = of('context-menu')
    const ny = style === 'new-york'
    const slot = (name: string) => m.slot(`context-menu-${name}`)
    const mark = (on: boolean, dot: boolean) => `<span class="${ny ? m.expand('pointer-events-none absolute left-2 flex size-3.5 items-center justify-center') : m.expand('cn-context-menu-item-indicator pointer-events-none')}">${on ? (dot && ny ? DOT : CHECK) : ''}</span>`
    const row = (r: Row, first = false) => {
      if (r === SEP) return `<div role="separator" data-slot="context-menu-separator" class="${slot('separator')}"></div>`
      const [text, o] = r as Exclude<Row, string>
      if (o.label) return `<div data-slot="context-menu-label" class="${slot('label')}">${text}</div>`
      if (o.sub) return `<div role="menuitem" data-slot="context-menu-sub-trigger" class="${slot('sub-trigger')}">${text}${CHEVRON}</div>`
      if (o.check !== undefined) return `<div role="menuitemcheckbox" data-slot="context-menu-checkbox-item" class="${slot('checkbox-item')}">${mark(o.check, false)}${text}</div>`
      if (o.radio !== undefined) return `<div role="menuitemradio" data-slot="context-menu-radio-item" class="${slot('radio-item')}">${mark(o.radio, true)}${text}</div>`
      return `<div role="menuitem"${o.off ? '' : ' tabindex="0"'}${first ? ' data-first' : ''} data-slot="context-menu-item" data-variant="${o.bad ? 'destructive' : 'default'}"${o.off ? ' data-disabled aria-disabled="true"' : ''} class="${slot('item')}">${o.icon ? icon(o.icon) : ''}${text}${o.k ? `<span data-slot="context-menu-shortcut" class="${slot('shortcut')}">${o.k}</span>` : ''}</div>`
    }
    const area = ny ? 'flex h-[150px] w-[300px] items-center justify-center rounded-md border border-dashed text-sm' : 'flex aspect-video w-[320px] items-center justify-center rounded-xl border border-dashed text-sm'
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div data-slot="context-menu-trigger" class="${area}"><span>Right click here</span></div>
${CONTEXT_MENUS.map(([look, width, rows], i) => {
  const cell = `    <div data-cell="${i + 1}" style="width:${ny && i === 0 ? 208 : width}px"${look === 'rtl' ? ' dir="rtl"' : ''}><div role="menu" data-slot="context-menu-content" data-open data-side="right" class="${slot('content')}">${rows.map((r, n) => row(r, n === rows.findIndex((x) => x !== SEP && !(x as [string, { label?: boolean }])[1].label))).join('')}</div></div>`
  // New York's demo marks its items, sub trigger and label `inset`
  const set = ny && i === 0 ? cell.replace(/data-slot="context-menu-(item|sub-trigger|label)"/g, '$& data-inset="true"') : cell
  return look === 'rtl' ? logical(set).replaceAll('lucide-chevron-right', 'lucide-chevron-left').replaceAll('m9 18 6-6-6-6', 'm15 18-6-6 6-6') : set
}).join('\n')}
    <div data-cell="${CONTEXT_MENUS.length + 1}" style="width:144px"><div role="menu" data-slot="context-menu-sub-content" data-open data-side="right" class="${slot('content').replace(' shadow-md', '')} ${slot('sub-content')}">${SUBMENU.map((r) => row(r)).join('')}</div></div>
  </div>
</main>
`
  },
}

type Pane = string | { down: boolean; sizes: [number, number]; panels: [Pane, Pane] }
/** The groups of shadcn.resizable's looks, in the block's order: their height (New York's, then nova's and rhea's), whether the handles have a grip, the sizes. */
export const RESIZABLE: [string, [number, number], boolean, Exclude<Pane, string>][] = [
  ['default', [202, 240], true, { down: false, sizes: [50, 50], panels: ['One', { down: true, sizes: [25, 75], panels: ['Two', 'Three'] }] }],
  ['handle', [200, 208], true, { down: false, sizes: [25, 75], panels: ['Sidebar', 'Content'] }],
  ['vertical', [200, 208], false, { down: true, sizes: [25, 75], panels: ['Header', 'Content'] }],
]

const resizable: Entry = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: one group per look of shadcn.resizable, each in a [data-cell] wrapper, in the order ${RESIZABLE.map((r) => r[0]).join(', ')}. react-resizable-panels is not run: a panel is a flex item grown by its default size, the separator has the orientation the library gives it.`,
  flavour: { 'new-york': 'radix' },
  page: (of, head, style) => {
    const m = of('resizable')
    const ny = style === 'new-york'
    const slot = (name: string) => m.slot(`resizable-${name}`)
    const grip = ny
      ? `<div class="${m.expand('z-10 flex h-4 w-3 items-center justify-center rounded-xs border bg-border')}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${m.expand('size-2.5')}"><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg></div>`
      : `<div class="${m.expand('cn-resizable-handle-icon z-10 flex shrink-0')}"></div>`
    const group = (g: Exclude<Pane, string>, extra: string, style_: string, held: boolean): string => {
      const pane = (p: Pane, share: number) =>
        `<div data-slot="resizable-panel" style="flex:${share} 1 0px;min-width:0;min-height:0;overflow:hidden;display:flex">${typeof p === 'string' ? `<div class="${m.expand('flex h-full w-full items-center justify-center')}"><span class="${m.expand('font-semibold')}" style="font-size:15px;line-height:1.75">${p}</span></div>` : group(p, '', '', held)}</div>`
      const handle = `<div role="separator" tabindex="0" aria-orientation="${g.down ? 'horizontal' : 'vertical'}" data-slot="resizable-handle" class="${slot('handle')}" style="flex:0 0 auto">${held ? grip : ''}</div>`
      return `<div data-slot="resizable-panel-group" aria-orientation="${g.down ? 'vertical' : 'horizontal'}" class="${slot('panel-group')} ${extra}" style="${style_}">${pane(g.panels[0], g.sizes[0])}${handle}${pane(g.panels[1], g.sizes[1])}</div>`
    }
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${RESIZABLE.map(([, height, held, g], i) => `    <div data-cell="${i + 1}" style="width:${ny ? 450 : 384}px;max-width:100%">${group(g, m.expand('rounded-lg border'), `height:${height[ny ? 0 : 1]}px;overflow:hidden`, held)}</div>`).join('\n')}
  </div>
</main>
`
  },
}

/** The looks of shadcn.input-otp in the block's order: slot groups, value, then label, description, disabled, invalid. */
export const OTPS: [string, number[], string, { label?: string; description?: string; disabled?: boolean; invalid?: boolean }?][] = [
  ['default', [6], '123456'],
  ['digits', [6], '', { label: 'Digits Only' }],
  ['separator', [2, 2, 2], ''],
  ['pattern', [3, 3], '123456'],
  ['disabled', [3, 3], '123456', { disabled: true }],
  ['controlled', [6], '', { description: 'Enter your one-time password.' }],
  ['invalid', [2, 2, 2], '000000', { invalid: true }],
  ['four-digits', [4], ''],
  ['alphanumeric', [3, 3], ''],
]

const inputOtp: Entry = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: one field per look of shadcn.input-otp, each in a [data-cell] wrapper, in the order ${OTPS.map((o) => o[0]).join(', ')}. The input-otp library is not run: the slots are written with their characters, the input over them is left out.`,
  flavour: { 'new-york': 'radix' },
  page: (of, head, style) => {
    const m = of('input-otp')
    const ny = style === 'new-york'
    const slot = (name: string) => m.slot(`input-otp${name}`)
    const cell = ([, groups, value, o = {}]: (typeof OTPS)[number]) => {
      let at = 0
      const bad = o.invalid ? ' aria-invalid="true"' : ''
      const group = (n: number) => `<div data-slot="input-otp-group" class="${slot('-group')}">${Array.from({ length: n }, () => `<div data-slot="input-otp-slot"${bad} class="${slot('-slot')}">${value[at++] ?? ''}</div>`).join('')}</div>`
      const separator = `<div data-slot="input-otp-separator" role="separator" class="${ny ? '' : slot('-separator')}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${ny ? '' : m.expand('size-4')}"><path d="M5 12h14"/></svg></div>`
      const row = `<div class="${m.expand(ny ? 'flex items-center gap-2' : 'cn-input-otp flex items-center')}"${o.disabled ? ' style="opacity:0.5"' : ''}>${groups.map(group).join(separator)}</div>`
      return `<div style="display:flex;flex-direction:column;gap:8px">${o.label ? `<span class="${m.expand('text-sm font-medium leading-snug')}">${o.label}</span>` : ''}${row}${o.description ? `<div class="${m.expand('text-center text-sm')}">${o.description}</div>` : ''}</div>`
    }
    return `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
${OTPS.map((o, i) => `    <div data-cell="${i + 1}">${cell(o)}</div>`).join('\n')}
  </div>
</main>
`
  },
}

/** Layout hooks with no rule in any style: the classes are in the component. */
export const SMALL_HOOKS = ['cn-resizable-panel-group', 'cn-resizable-handle', 'cn-input-otp-input', 'cn-input-otp-caret']

export const SMALL_PAGES: Record<string, Entry> = { 'context-menu': contextMenu, resizable, 'input-otp': inputOtp }
