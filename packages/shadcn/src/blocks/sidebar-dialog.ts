import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { breadcrumbKit } from './breadcrumb.ts'
import { buttonKit } from './button.ts'
import { dialogParts } from './dialog.ts'
import type { LucideName } from './lucide.ts'
import { sidebarParts, type Group } from './sidebar.ts'
import { groupSettings, pageSettings, word } from './sidebar-settings.ts'

// shadcn's sidebar-13 (apps/v4/registry/new-york-v4/blocks/sidebar-13 at c666d3cf; Nova and Rhea take bases/base): a page with a button "Open Dialog", and a Dialog whose content (`overflow-hidden p-0 md:max-h-[500px] md:max-w-[700px] lg:max-w-[800px]`) holds a sidebar (`collapsible="none"`, hidden below 768 px) beside a 480 px main with a header and ten placeholder boxes that scroll.
// The dialog is the kit's own (`dialogParts().layer`, a native modal <dialog>: the focus trap, Escape and the return of focus come with it); the sidebar is a column of the sidebar's own buttons. A sidebar that is a plain column never meets the phone's sheet, so there is no second copy: one tree, one set of ids, and the settings write one node.
// Width: 800 from 1024 px, 700 from 768 px (core's `atWidth`, asked of the block's root, `queryWidth`), 512 below 768 px, where the browser's own clamp (`100% - 2rem`, because the layer's font size is 13) takes over on a phone.
const px = (n: number) => ({ n, unit: 'px' as const })
const vh = (n: number) => ({ n, unit: 'vh' as const })

const NAV: [string, LucideName][] = [
  ['Notifications', 'bell'],
  ['Navigation', 'menu'],
  ['Home', 'home'],
  ['Appearance', 'paintbrush'],
  ['Messages & media', 'message-circle'],
  ['Language & region', 'globe'],
  ['Accessibility', 'keyboard'],
  ['Mark as read', 'check'],
  ['Audio & video', 'video'],
  ['Connected accounts', 'link'],
  ['Privacy & visibility', 'lock'],
  ['Advanced', 'settings'],
]
const GROUPS: Group[] = [{ key: 'nav', items: NAV.map(([t, icon]) => ({ key: t, label: t, icon, current: t === 'Messages & media' })) }]

export function sidebar13Kit(style: StyleName): BlockDef {
  const { button, v } = sidebarParts(style)
  const { layer, closeX } = dialogParts(style)
  const { styleOf } = buttonKit(style)

  // the sidebar is as tall as the row (`h-full`, 100vh clipped by the dialog); `flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground` over a `SidebarContent` (`gap-2 overflow-auto`) and a `SidebarGroup` (`p-2`): one column holds all three, the group's padding is its own
  const rows: Node[] = NAV.map(([t, icon], i) => ({
    id: `g0i${i}`,
    kind: 'column',
    name: t,
    slot: {},
    style: { base: {} },
    children: [button({ id: `g0i${i}b`, label: t, icon, current: t === 'Messages & media', link: true, kind: 'none' })],
  }))
  const side: Node = {
    id: 'side',
    kind: 'column',
    name: 'Sidebar',
    slot: { align: 'start' },
    style: { base: { width: px(256), padding: 8, bg: c('sidebar'), color: c('sidebar-foreground'), minHeight: vh(100), overflow: 'scroll-y', ...(v.noScrollbar ? { scrollbar: 'none' as const } : {}) }, md: { hidden: true } } as never,
    children: [{ id: 'g0ls', kind: 'list', name: 'Menu', slot: {}, props: { marker: 'none' }, style: { base: { gap: v.menuGap } }, children: rows }],
  }

  // the breadcrumb: Settings (hidden below md), a separator (hidden below md) and the open page
  const crumbs = ((): Node => {
    const t = structuredClone(breadcrumbKit(style).looks[0].tree) as Node
    const list = t.children![0]
    const at = (id: string) => list.children!.find((n) => n.id === id)!
    list.children = list.children!.filter((n) => !['l2', 's2'].includes(n.id))
    ;(at('l1').children![0].props as { label: string }).label = 'Settings'
    for (const id of ['l1', 's1']) at(id).style = { ...at(id).style, md: { hidden: true } } as never
    ;(at('pg').children![0].props as { runs: unknown }).runs = [{ text: 'Messages & media' }]
    const rename = (n: Node): Node => ({ ...n, id: `bc${n.id}`, ...(n.children ? { children: n.children.map(rename) } : {}) })
    return rename(t)
  })()

  const main: Node = {
    id: 'main',
    kind: 'column',
    name: 'Main',
    slot: { grow: 1 },
    props: { as: 'section' } as never,
    style: { base: { height: px(480), minWidth: px(0), overflow: 'clip' } },
    children: [
      { id: 'bar', kind: 'row', name: 'Header', slot: {}, style: { base: { height: px(64), padding: [0, 16, 0, 16], gap: 8, align: 'center' }, phone: { direction: 'row' } } as never, children: [crumbs] },
      {
        id: 'body',
        kind: 'column',
        name: 'Content',
        slot: { grow: 1 },
        // (the scrollbar is a classic one: in dark it stays light where the reference's theme sets `color-scheme: dark`, gap sidebar-dark-scrollbar)
        style: { base: { padding: [0, 16, 16, 16], gap: 16, minHeight: px(0), overflow: 'scroll-y' } },
        children: Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, kind: 'box', name: 'Row', slot: {}, style: { base: { width: 'fill', maxWidth: px(768), aspect: 16 / 9, radius: 14, bg: c('muted-50') } } }) as Node),
      },
    ],
  }

  // the dialog: the kit's layer with no padding or gap, clipped, at most 500 px high from 768 px; its name is a text of one pixel (gap sidebar-sr-only)
  const panel = layer('Settings dialog', [
    { id: 'ttl', kind: 'text', name: 'Dialog title', slot: {}, props: { level: 'p', runs: [{ text: 'Settings' }] }, style: { base: { size: 11, lineHeight: 1, margin: [0, 0, -1, 0], height: px(1), width: px(1), overflow: 'clip', opacity: 0 } } },
    { id: 'wrap', kind: 'row', name: 'Provider', slot: {}, style: { base: { minHeight: vh(100), align: 'start', gap: 0 }, phone: { direction: 'row' } } as never, children: [side, main] },
    closeX(),
  ], 'any', 700)
  panel.props = { layer: 'dialog', closedBy: 'any', labelledBy: 'ttl' } as never
  const pb = panel.style!.base as Record<string, unknown>
  panel.style = {
    ...panel.style,
    base: { ...pb, padding: 0, gap: 0, overflow: 'clip', maxHeight: px(500) },
    atWidth: [{ min: 1024, decl: { width: px(800) } }],
    md: { width: px(512), maxHeight: px(2000) },
  } as never

  const open: Node = {
    id: 'open',
    kind: 'button',
    name: 'Open Dialog',
    slot: {},
    props: { label: 'Open Dialog', command: 'show-modal', opens: 'panel' } as never,
    style: styleOf('default', 'sm') as never,
  }
  const root: Node = {
    id: 'root',
    kind: 'column',
    name: 'Sidebar 13',
    slot: {},
    style: { base: { width: 'fill', queryWidth: true, minHeight: vh(100), align: 'center', justify: 'center' } } as never,
    children: [open, panel],
  }

  const settings = [
    ...groupSettings(GROUPS),
    word('openWords', 'Open button words', 'open.props.label'),
    word('dialogTitle', 'Dialog name (read by a screen reader)', 'ttl.props.runs'),
    word('closeName', 'Close button name (read by a screen reader)', 'close.props.label'),
    ...pageSettings(),
  ]
  return {
    id: 'shadcn.sidebar-13',
    version: 2,
    name: 'Sidebar 13',
    category: 'screens',
    guide: `shadcn's sidebar-13: a button that opens a settings dialog holding a sidebar of twelve links beside a scrolling main. Settings: item1 to item12 (+Link), crumb, page, openWords, dialogTitle, closeName. The sidebar is one copy (no phone sheet): a hand edit goes in one node. Two wrappers at most. Opens on a click; Escape and the close button shut it.`,
    looks: [{ id: 'default', name: 'Default', tree: root }],
    settings,
  }
}
