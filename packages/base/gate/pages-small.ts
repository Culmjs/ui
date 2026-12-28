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
  ['sides', 144, ['Back', 'Forward', 'Reload']],
  ['submenu', 144, [['Copy', { k: '⌘C' }], ['Cut', { k: '⌘X' }], ['More Tools', { sub: true }]]],
  ['shortcuts', 144, [...back(true), SEP, ['Save', { k: '⌘S' }], ['Save As...', { k: '⇧⌘S' }]]],
  ['groups', 144, [['File', { label: true }], ['New File', { k: '⌘N' }], ['Open File', { k: '⌘O' }], ['Save', { k: '⌘S' }], SEP, ['Edit', { label: true }], ['Undo', { k: '⌘Z' }], ['Redo', { k: '⇧⌘Z' }], SEP, ['Cut', { k: '⌘X' }], ['Copy', { k: '⌘C' }], ['Paste', { k: '⌘V' }], SEP, ['Delete', { k: '⌫', bad: true }]]],
  ['icons', 144, [['Copy', { icon: 'copy' }], ['Cut', { icon: 'scissors' }], ['Paste', { icon: 'clipboard-paste' }], SEP, ['Delete', { icon: 'trash', bad: true }]]],
  ['checkboxes', 200, [['Show Bookmarks Bar', { check: true }], ['Show Full URLs', { check: false }], ['Show Developer Tools', { check: true }]]],
  ['radio', 144, [['People', { label: true }], ['Pedro Duarte', { radio: true }], ['Colm Tuite', { radio: false }], SEP, ['Theme', { label: true }], ['Light', { radio: true }], ['Dark', { radio: false }], ['System', { radio: false }]]],
  ['destructive', 144, [['Edit', { icon: 'pencil' }], ['Share', { icon: 'share' }], SEP, ['Delete', { icon: 'trash', bad: true }]]],
]

const contextMenu: Entry = {
  note: `Children of a flex flex-col items-start gap-4 p-6 column: 1 the trigger area (examples/context-menu-example.tsx's, New York's context-menu-demo.tsx's size); then one open menu per look of shadcn.context-menu, each in a [data-cell] wrapper, in the order ${CONTEXT_MENUS.map((m) => m[0]).join(', ')}. The submenus are closed.`,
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
${CONTEXT_MENUS.map(([, width, rows], i) => `    <div data-cell="${i + 1}" style="width:${ny && i === 0 ? 208 : width}px"><div role="menu" data-slot="context-menu-content" data-open data-side="right" class="${slot('content')}">${rows.map((r, n) => row(r, n === rows.findIndex((x) => x !== SEP && !(x as [string, { label?: boolean }])[1].label))).join('')}</div></div>`).join('\n')}
  </div>
</main>
`
  },
}

export const SMALL_PAGES: Record<string, Entry> = { 'context-menu': contextMenu }
