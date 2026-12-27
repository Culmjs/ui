import type { BlockDef, Node } from '@culmjs/core'
import { c } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { lucideShape, type LucideName } from './lucide.ts'
import { screen, screenParts, limitSentence, type Row } from './sidebar-screens.ts'
import { ellipsize, type Group, type Spec } from './sidebar.ts'
import { address, both, rowName, word } from './sidebar-settings.ts'

// shadcn's sidebar-10 (apps/v4/registry/new-york-v4/blocks/sidebar-10 at c666d3cf; Nova and Rhea take bases/base): the team switcher and the main links in the header, favourites (an emoji, a name and a menu that opens beside the row), workspaces that fold (a chevron action at the row's start, a plus at its end), a secondary list pushed to the bottom, the page header with "Edit Oct 08", a star and the three dots that open a popover holding the rows of a sidebar.
// The emoji is the mark of a shape behind the button (core's button holds one label); the actions are drawn clear and shown while the pointer or the focus is on them (gap sidebar-group-hover-reveal); the page's popover is the kit's anchored layer.
const px = (n: number) => ({ n, unit: 'px' as const })
// the first box is `h-24` (96 px) over a sibling that is `h-full`: both shrink in the column, the first to 83.5 px in a 900 px window (core has no flex-shrink, so it is a fixed 83.5 px: another window height gives shadcn's another)

const FAVS: [string, string][] = [['Project Management & Task Tracking', '📊'], ['Family Recipe Collection & Meal Planning', '🍳'], ['Fitness Tracker & Workout Routines', '💪'], ['Book Notes & Reading List', '📚'], ['Sustainable Gardening Tips & Plant Care', '🌱'], ['Language Learning Progress & Resources', '🗣️'], ['Home Renovation Ideas & Budget Tracker', '🏠'], ['Personal Finance & Investment Portfolio', '💰'], ['Movie & TV Show Watchlist with Reviews', '🎬'], ['Daily Habit Tracker & Goal Setting', '✅']]
const WORKSPACES: [string, string, [string, string][]][] = [
  ['Personal Life Management', '🏠', [['Daily Journal & Reflection', '📔'], ['Health & Wellness Tracker', '🍏'], ['Personal Growth & Learning Goals', '🌟']]],
  ['Professional Development', '💼', [['Career Objectives & Milestones', '🎯'], ['Skill Acquisition & Training Log', '🧠'], ['Networking Contacts & Events', '🤝']]],
  ['Creative Projects', '🎨', [['Writing Ideas & Story Outlines', '✍️'], ['Art & Design Portfolio', '🖼️'], ['Music Composition & Practice Log', '🎵']]],
  ['Home Management', '🏡', [['Household Budget & Expense Tracking', '💰'], ['Home Maintenance Schedule & Tasks', '🔧'], ['Family Calendar & Event Planning', '📅']]],
  ['Travel & Adventure', '🧳', [['Trip Planning & Itineraries', '🗺️'], ['Travel Bucket List & Inspiration', '🌎'], ['Travel Journal & Photo Gallery', '📸']]],
]
const MAIN10: [string, LucideName][] = [['Search', 'search'], ['Ask AI', 'sparkles'], ['Home', 'home'], ['Inbox', 'inbox']]
const SECOND10: [string, LucideName][] = [['Calendar', 'calendar'], ['Settings', 'settings-2'], ['Templates', 'blocks'], ['Trash', 'trash-2'], ['Help', 'message-circle-question']]
const ACTIONS10: [string, LucideName][][] = [
  [['Customize Page', 'settings-2'], ['Turn into wiki', 'file-text']],
  [['Copy Link', 'link'], ['Duplicate', 'copy'], ['Move to', 'corner-up-right'], ['Move to Trash', 'trash-2']],
  [['Undo', 'corner-up-left'], ['View analytics', 'chart-line'], ['Version History', 'gallery-vertical-end'], ['Show delete pages', 'trash'], ['Notifications', 'bell']],
  [['Import', 'arrow-up'], ['Export', 'arrow-down']],
]

/** sidebar-10: a team switcher and the main links in the header, favourites (a menu each), workspaces that fold, a secondary list at the bottom, and a page header with actions and a popover that holds a sidebar's rows. */
export function sidebar10Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const { sp, v } = p
  /** a plain row (a `column` holding one menu button): its name ends in an ellipsis */
  const plain = (li: Node): Node => { const b = li.children![0]; return ellipsize(v, li, b, { h: 32, left: (b.style!.base as { padding: number[] }).padding[3], right: v.button.px, current: !!(b.props as { current?: boolean }).current }) }
  // Base's block: TerminalIcon and AudioLines where New York's has Command and AudioWaveform
  const logo: LucideName = style === 'new-york' ? 'command' : 'terminal'
  const teams: [string, LucideName][] = [['Acme Inc', logo], ['Acme Corp.', style === 'new-york' ? 'audio-waveform' : 'audio-lines'], ['Evil Corp.', logo]]
  const favMenu = (id: string) => p.panel(id, [{ t: 'item', text: 'Remove from Favorites', icon: 'star-off', muted: true }, { t: 'sep' }, { t: 'item', text: 'Copy Link', icon: 'link', muted: true }, { t: 'item', text: 'Open in New Tab', icon: 'arrow-up-right', muted: true }, { t: 'sep' }, { t: 'item', text: 'Delete', icon: 'trash-2', muted: true }], { side: 'right', align: 'start', width: 224, offset: 4, phoneAlign: 'end', radius: 10 })
  const more = { key: 'more', label: 'More', icon: 'ellipsis' as LucideName, muted: true }
  const logo20 = (id: string): Node[] => [
    { id, kind: 'shape', name: 'Logo', slot: {}, placement: { mode: 'behind', x: 6, y: 6 }, props: { geometry: { type: 'path', d: style === 'rhea' ? 'M10 0A10 10 0 0 1 10 20A10 10 0 0 1 10 0Z' : 'M8 0H12A8 8 0 0 1 20 8V12A8 8 0 0 1 12 20H8A8 8 0 0 1 0 12V8A8 8 0 0 1 8 0Z', view: [20, 20] }, fill: c('sidebar-primary') }, style: { base: { width: px(20), height: px(20) } } } as Node,
    // new-york's logo is `size-3` (12 px); Base's has no size and takes the button's 16 px
    { ...(style === 'new-york' ? lucideShape(`${id}i`, 'command', 10, 10, 12) : lucideShape(`${id}i`, logo, 8, 8)), props: { ...lucideShape(`${id}i`, logo, 0, 0).props, stroke: { color: c('sidebar-primary-foreground'), width: 2 } } as never } as Node,
  ]
  const header = (pre: string): Node[] => {
    const tb = sp.button({ id: `${pre}teamb`, label: 'Acme Inc', bold: true, kind: 'offcanvas', opens: `${pre}tmenu` })
    // the button's end padding is 10 px in rhea; the chevron sits at it
    const end = style === 'rhea' ? 10 : 6
    // no open fill: New York's class has none, and Base's waits for `data-open`, which its trigger never writes
    delete (tb.style as { expanded?: unknown }).expanded
    tb.style = { ...tb.style, base: { ...tb.style!.base, width: 'fit', padding: [0, end + 16 + 8, 0, 6 + 20 + 8] } } as never
    tb.children = [...logo20(`${pre}teamlg`), { ...lucideShape(`${pre}teamcv`, 'chevron-down', 0, 8), placement: { mode: 'behind', from: 'end', x: end, y: 8 }, style: { base: { width: px(16), height: px(16), opacity: 0.5 } } } as Node]
    tb.children.push(p.panel(`${pre}tmenu`, [{ t: 'label', text: 'Teams', muted: true }, ...teams.map(([n, i], k) => ({ t: 'item', text: n, box: i, boxSize: 16, boxRadius: 2, shortcut: `⌘${k + 1}` }) as Row), { t: 'sep' }, { t: 'item', text: 'Add team', box: 'plus', boxSize: 16, boxFill: true, strong: true } as Row], { side: 'bottom', align: 'start', width: 256, offset: 4, radius: 10 }))
    const main: Node[] = MAIN10.map(([t, icon], i) => plain({ id: `${pre}mn${i}`, kind: 'column', name: t, slot: {}, style: { base: {} }, children: [sp.button({ id: `${pre}mn${i}b`, label: t, icon, link: true, current: t === 'Home', kind: 'offcanvas' })] } as Node))
    return [
      { id: `${pre}tsw`, kind: 'list', name: 'Team', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [{ id: `${pre}tli`, kind: 'column', name: 'Team', slot: {}, style: { base: {} }, children: [tb] }] } as Node,
      { id: `${pre}mnl`, kind: 'list', name: 'Main', slot: {}, props: { marker: 'none' }, style: { base: { gap: v.menuGap } }, children: main } as Node,
    ]
  }
  // the page header's actions: "Edit Oct 08", a star and the three dots that open a popover holding a sidebar's rows
  const ghost = buttonKit(style).styleOf('ghost', 'icon')
  const small = (id: string, name: string, icon: LucideName, extra: Record<string, unknown> = {}): Node => ({ id, kind: 'button', name, slot: {}, props: { label: '', ...extra } as never, style: { ...ghost, base: { ...ghost.base, width: px(28), height: px(28) }, ...(extra.opens ? { expanded: { bg: c('accent') } } : {}) } as never, children: [{ ...lucideShape(`${id}i`, icon, style === 'new-york' ? 6 : 5, style === 'new-york' ? 6 : 5), props: { ...lucideShape('x', icon, 0, 0).props, label: name } as never }] })
  const none = (rows: [string, LucideName][][]): Node => ({
    id: 'apin',
    kind: 'column',
    name: 'Sidebar',
    slot: {},
    // the sidebar's content has `gap-2` between its groups (new-york, rhea) and none in nova
    style: { base: { width: px(256), gap: v.contentGap, color: c('sidebar-foreground') } },
    children: rows.map((g, gi) => ({
      id: `apg${gi}`,
      kind: 'column',
      name: 'Group',
      slot: {},
      style: { base: { padding: 8, ...(gi < rows.length - 1 ? { borderBottom: { width: 1, color: c('border') } } : {}) } } as never,
      children: [{ id: `apl${gi}`, kind: 'list', name: 'Menu', slot: {}, props: { marker: 'none' }, style: { base: { gap: v.menuGap } }, children: g.map(([t, icon], ri) => plain({ id: `apg${gi}r${ri}`, kind: 'column', name: t, slot: {}, style: { base: {} }, children: [sp.button({ id: `apg${gi}r${ri}b`, label: t, icon, kind: 'none' })] } as Node)) } as Node],
    })) as Node[],
  })
  const pop = p.panel('apop', [], { side: 'bottom', align: 'end', width: 224, offset: 4, radius: 10 })
  pop.style = { ...pop.style, base: { ...pop.style!.base, padding: 0, overflow: 'clip' } } as never
  pop.children = [none(ACTIONS10)]
  const more3 = small('amore', 'More', 'ellipsis', { command: 'toggle-popover', opens: 'apop' })
  more3.children!.push(pop)
  const actions: Node = {
    id: 'acts',
    kind: 'row',
    name: 'Page actions',
    slot: {},
    style: { base: { gap: 8, align: 'center' }, phone: { direction: 'row' } } as never,
    children: [
      { id: 'aedit', kind: 'text', name: 'Edited', slot: {}, props: { level: 'p', runs: [{ text: 'Edit Oct 08' }] }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, weight: 500, color: c('muted-foreground') }, md: { hidden: true } } as never },
      small('astar', 'Star', 'star'),
      more3,
    ],
  }
  const groups: Group[] = [
    { key: 'fav', label: 'Favorites', items: [...FAVS.map(([n, e]) => ({ key: n, label: n, emoji: e, actionHidden: true, action: favMenu })), more] },
    { key: 'work', label: 'Workspaces', items: [...WORKSPACES.map(([n, e, pages]) => ({ key: n, label: n, emoji: e, foldBy: 'action' as const, foldAt: 'start' as const, actionHidden: true, plus: true, sub: pages.map(([pn, pe]) => ({ key: pn, label: pn, emoji: pe })) })), more] },
    { key: 'second', pushDown: true, items: SECOND10.map(([t, icon]) => ({ key: t, label: t, icon })) },
  ]
  const spec: Spec = {
    id: 'shadcn.sidebar-10',
    name: 'Sidebar 10',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header,
    groups,
    bar: { h: 56, px: 12, border: false, ml: 0, crumbs: true, pageOnly: 'Project Management & Task Tracking', after: [actions] },
    inset: [{ id: 'body', kind: 'column', name: 'Content', slot: { grow: 1 }, style: { base: { padding: [40, 16, 40, 16], gap: 16, align: 'center' } }, children: [{ id: 'b1', kind: 'box', name: 'Box', slot: {}, style: { base: { width: 'fill', maxWidth: px(768), height: px(83.5), radius: 14, bg: c('muted-50') } } }, { id: 'b2', kind: 'box', name: 'Box', slot: { grow: 1 }, style: { base: { width: 'fill', maxWidth: px(768), radius: 14, bg: c('muted-50') } } }] } as Node],
    settings: [
      word('teamName', 'Team name', both('teamb', 'props.label')),
      word('teamsLabel', 'Teams menu label', both('tmenu0l', 'props.runs')),
      ...teams.map((_, i) => word(`team${i + 1}`, `Team ${i + 1} name`, both(`tmenu${i + 1}b`, 'props.label'))),
      ...teams.map((_, i) => word(`key${i + 1}`, `Team ${i + 1} shortcut`, both(`tmenu${i + 1}h`, 'props.runs'))),
      word('addTeam', 'Add team words', both('tmenu5b', 'props.label')),
      ...MAIN10.flatMap(([, ], i) => [rowName(`main${i + 1}`, `main${i + 1}`, `Main row ${i + 1} words`), address(`main${i + 1}Link`, `Main row ${i + 1} address`, both(`mn${i}b`, 'props.link'))]),
      ...[0, 2, 3, 5].map((k, i) => word(`favMenu${i + 1}`, `Favorite menu row ${i + 1} words`, FAVS.flatMap((_, f) => both(`g0i${f}pm${k}b`, 'props.label')))),
      ...[...FAVS.map((_, f) => `g0i${f}em`), ...WORKSPACES.flatMap(([, , pg], w) => [`g1i${w}em`, ...pg.map((_, si) => `g1i${w}s${si}em`)])].map((t, i) => word(`emoji${i + 1}`, `Emoji ${i + 1}`, both(t, 'props.marks.0.label'))),
      word('moreName', 'Favorite action name (read by a screen reader)', FAVS.flatMap((_, f) => both(`g0i${f}ai`, 'props.label'))),
      word('addName', 'Workspace add action name (read by a screen reader)', WORKSPACES.flatMap((_, w) => both(`g1i${w}pi`, 'props.label'))),
      word('editWords', 'Page action words', 'aedit.props.runs'),
      word('starName', 'Star button name (read by a screen reader)', 'astari.props.label'),
      word('pageMoreName', 'Page menu button name (read by a screen reader)', 'amorei.props.label'),
      ...ACTIONS10.flatMap((g, gi) => g.map((_, ri) => rowName(`action${gi * 5 + ri + 1}`, `action${gi * 5 + ri + 1}`, `Page menu row ${gi * 5 + ri + 1} words`))),
    ],
  }
  return screen(style, spec, "shadcn's sidebar-10.", `Menus do nothing as inserted. ${limitSentence('shadcn.sidebar-10')}`)
}
