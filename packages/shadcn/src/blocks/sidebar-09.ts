import type { BlockDef, Decl, Node, Setting } from '@culmjs/core'
import type { StyleName } from '../styles/index.ts'
import { c } from '../palette.ts'
const px = (n: number) => ({ n, unit: 'px' as const })
import { type Spec, sidebarParts } from './sidebar.ts'
import { lucideShape, type LucideName } from './lucide.ts'
import { limitSentence, rows24, screen, screenParts, sidebarInput, userSettings } from './sidebar-screens.ts'
import { address, both, word } from './sidebar-settings.ts'
import { switchKit } from './tick.ts'
import { tooltipKit } from './tooltip.ts'

// sidebar-09: two nested sidebars in one of 350 px: a rail of 49 px (the logo, five folders, the user) and a mail list (a title, an "Unreads" switch, a search, ten mails). Closing leaves the rail.
// Choosing a folder sets the title of the list and opens the sidebar. shadcn also shuffles the mails (not built: gap sidebar-mail-order).
const FOLDERS: [string, LucideName][] = [['Inbox', 'inbox'], ['Drafts', 'file'], ['Sent', 'send'], ['Junk', 'archive-x'], ['Trash', 'trash-2']]
export const MAILS: [string, string, string, string][] = [
  ['William Smith', '09:34 AM', 'Meeting Tomorrow', 'Hi team, just a reminder about our meeting tomorrow at 10 AM.\nPlease come prepared with your project updates.'],
  ['Alice Smith', 'Yesterday', 'Re: Project Update', "Thanks for the update. The progress looks great so far.\nLet's schedule a call to discuss the next steps."],
  ['Bob Johnson', '2 days ago', 'Weekend Plans', "Hey everyone! I'm thinking of organizing a team outing this weekend.\nWould you be interested in a hiking trip or a beach day?"],
  ['Emily Davis', '2 days ago', 'Re: Question about Budget', "I've reviewed the budget numbers you sent over.\nCan we set up a quick call to discuss some potential adjustments?"],
  ['Michael Wilson', '1 week ago', 'Important Announcement', "Please join us for an all-hands meeting this Friday at 3 PM.\nWe have some exciting news to share about the company's future."],
  ['Sarah Brown', '1 week ago', 'Re: Feedback on Proposal', "Thank you for sending over the proposal. I've reviewed it and have some thoughts.\nCould we schedule a meeting to discuss my feedback in detail?"],
  ['David Lee', '1 week ago', 'New Project Idea', "I've been brainstorming and came up with an interesting project concept.\nDo you have time this week to discuss its potential impact and feasibility?"],
  ['Olivia Wilson', '1 week ago', 'Vacation Plans', "Just a heads up that I'll be taking a two-week vacation next month.\nI'll make sure all my projects are up to date before I leave."],
  ['James Martin', '1 week ago', 'Re: Conference Registration', "I've completed the registration for the upcoming tech conference.\nLet me know if you need any additional information from my end."],
  ['Sophia White', '1 week ago', 'Team Dinner', "To celebrate our recent project success, I'd like to organize a team dinner.\nAre you available next Friday evening? Please let me know your preferences."],
]
const key = (name: string) => name.toLowerCase()

export function sidebar09Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const { v, ring } = sidebarParts(style)
  // rhea's 32 px buttons are round (19.6 px, more than half of 32), and the brand's clips its box round too
  const radius = style === 'rhea' ? 16 : v.button.radius
  // `justify` is written: a centred site (`centreMaxWidth`) centres a button's words, and the label that the padding pushes out of the square comes back into it
  const square = (extra: Decl = {}): Decl => ({ width: px(32), height: px(32), padding: [0, 0, 0, 32], justify: 'start', overflow: 'clip', nowrap: true, radius, ...extra })
  const states = { hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') }, focus: { outline: 'none' as const, shadow: [ring(v.button.ring)] } }
  const logoRadius = style === 'rhea' ? 16 : v.avatar
  const logo = style === 'new-york' ? 'command' : 'terminal'
  const rounded = (r: number) => `M${r} 0H${32 - r}A${r} ${r} 0 0 1 32 ${r}V${32 - r}A${r} ${r} 0 0 1 ${32 - r} 32H${r}A${r} ${r} 0 0 1 0 ${32 - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`
  const brand = (pre: string): Node => ({
    id: `${pre}docb`, kind: 'button', name: 'Brand', slot: {}, props: { label: 'Acme Inc', link: { page: '/' } } as never,
    style: { base: { ...square(), color: c('sidebar-foreground') }, focus: states.focus } as never,
    children: [
      { id: `${pre}docbx`, kind: 'shape', name: 'Box', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'path', d: rounded(logoRadius), view: [32, 32] }, fill: c('sidebar-primary') }, style: { base: { width: px(32), height: px(32) } } } as Node,
      { ...lucideShape(`${pre}doclg`, logo, 8, 8), props: { ...lucideShape('x', logo, 0, 0).props, stroke: { color: c('sidebar-primary-foreground'), width: 2 } } as never } as Node,
    ],
  })
  const marks = [{ rect: [0, 0, 32, 32, v.avatar], fill: c('muted') }, { label: 'CN', at: [16, 21], anchor: 'middle', size: 14, weight: 400, fill: c('muted-foreground') }, ...(v.avatarRing ? [{ circle: [16, 16, 15.5], fill: 'none', stroke: { color: c('border'), width: 1 } }] : [])]
  const user = (pre: string): Node => {
    const b: Node = {
      id: `${pre}userb`, kind: 'button', name: 'User', slot: {}, props: { label: 'shadcn', command: 'toggle-popover', opens: `${pre}umenu` } as never,
      // New York fills the open button (`data-[state=open]:bg-sidebar-accent`), Base's does not; `z` makes the button keep its avatar over the fill
      style: { base: square(), focus: states.focus, ...(style === 'new-york' ? { expanded: { z: 0, bg: c('sidebar-accent') } } : {}) } as never,
      children: [{ id: `${pre}userbx`, kind: 'shape', name: 'Avatar', slot: {}, placement: { mode: 'behind', x: 0, y: 0 }, props: { geometry: { type: 'scene', view: [32, 32] }, marks: marks as never }, style: { base: { width: px(32), height: px(32) } } } as Node],
    }
    return b
  }
  const userMenu = (pre: string): Node => p.panel(`${pre}umenu`, [{ t: 'user', name: 'shadcn', email: 'm@example.com', letters: 'CN' }, { t: 'sep' }, { t: 'item', text: 'Upgrade to Pro', icon: 'sparkles' }, { t: 'sep' }, { t: 'item', text: 'Account', icon: 'badge-check' }, { t: 'item', text: 'Billing', icon: 'credit-card' }, { t: 'item', text: 'Notifications', icon: 'bell' }, { t: 'sep' }, { t: 'item', text: 'Log out', icon: 'log-out' }], { side: 'right', align: 'end', width: 224, offset: 4, radius: 10 })

  // the icon sits `iconPad` in while the sidebar is open and 8 px in once it is closed (`group-data-[collapsible=icon]:p-2!`): rhea's moves 2 px as it closes
  const folderIcon = (id: string, icon: LucideName): Node => {
    const ic = lucideShape(id, icon, v.button.iconPad, 8) as Node
    if (v.button.iconPad !== 8) ic.style = { base: { ...ic.style!.base, transition: { what: 'all', ms: 200, ease: 'linear' } }, when: [{ state: 'shown', is: 'off', decl: { margin: [0, 0, 0, 8 - v.button.iconPad] } }] } as never
    return ic
  }
  // the kit's own tooltip, side right, as sidebar-07's `tooltips` look draws it
  const tooltip = (id: string, label: string): Node => {
    const t = structuredClone(tooltipKit(style).looks.find((l) => l.id === 'right')!.tree.children![1]) as Node
    const rename = (n: Node, k: number): Node => ({ ...n, id: k === 0 ? `${id}tp` : `${id}t${k}`, ...(n.children ? { children: n.children.map((m, i) => rename(m, i + 1)) } : {}) })
    const tp = rename(t, 0)
    ;(tp.children![0].props as { runs: unknown }).runs = [{ text: label }]
    return tp
  }

  const nav = (pre: string): Node => ({
    id: `${pre}g0ls`, kind: 'list', name: 'Folders', slot: {}, props: { marker: 'none' }, style: { base: { gap: v.menuGap } },
    children: FOLDERS.map(([name, icon], i): Node => ({ id: `${pre}g0i${i}`, kind: 'column', name, slot: {}, style: { base: {} }, children: [{
      // shadcn's `tooltip={{ hidden: false }}`: the folder's name on hover, open or closed (the phone's sheet has no pointer to rest on it)
      id: `${pre}g0i${i}b`, kind: 'button', name, slot: {}, props: { label: name, ...(pre ? {} : { openOn: 'hover', command: 'show-popover', opens: `g0i${i}tp` }) } as never,
      // the folder's button: choose it, and open the sidebar
      on: [{ on: 'click', do: { set: 'folder', to: key(name) } }, { on: 'click', do: { set: 'shown', to: 'on' } }],
      // shadcn's `transition-[width,height,padding]` (the rail keeps its width, so at most a pixel moves)
      style: { base: { ...square({ transition: { what: 'size', ms: 150, ease: 'smooth' } }), color: c('sidebar-foreground') }, ...states, when: [{ state: 'folder', is: key(name), decl: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } }] } as never,
      children: [folderIcon(`${pre}g0i${i}ic`, icon)],
    } as Node, ...(pre ? [] : [tooltip(`g0i${i}`, name)])] })),
  })

  const title = (name: string): Node => ({ id: `title${key(name)}`, kind: 'text', name: `${name} title`, slot: {}, props: { level: 'p', runs: [{ text: name }] }, style: { base: { margin: 0, size: 16, lineHeight: 1.5, weight: 500, color: c('foreground'), ...(name === 'Inbox' ? {} : { hidden: true }) }, when: FOLDERS.map(([f]) => ({ state: 'folder', is: key(f), decl: { hidden: f !== name } })) } as never })
  const line = (id: string, name: string, text: string, base: Decl, slot: Node['slot'] = {}): Node => ({ id, kind: 'text', name, slot, props: { level: 'span', runs: text.split('\n').flatMap((t, i) => (i ? [{ br: true as const }, { text: t }] : [{ text: t }])) }, style: { base: { margin: 0, size: 14, lineHeight: 1.25, ...base } } as never })
  // the sender takes the row's free width and ends in "…" before the date, and the title wraps before "Unreads": shadcn's rows run out past the edge there
  const mail = ([from, date, subject, teaser]: (typeof MAILS)[number], i: number): Node => ({
    id: `post${i}`, kind: 'column', name: 'Mail', slot: {}, props: { link: { page: '/' } } as never,
    style: { base: { gap: 8, padding: 16, ...(i < MAILS.length - 1 ? { borderBottom: { width: 1, color: c('sidebar-border') } } : {}), color: c('sidebar-foreground') }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') }, focus: states.focus } as never,
    children: [
      { id: `post${i}r`, kind: 'row', name: 'Sender', slot: {}, style: { base: { gap: 8, align: 'center', justify: 'between' }, phone: { direction: 'row' } } as never, children: [line(`post${i}f`, 'From', from, { clampLines: 1 }, { grow: 1 }), line(`post${i}d`, 'Date', date, { size: 12, lineHeight: 16 / 12, nowrap: true })] },
      line(`post${i}s`, 'Subject', subject, { weight: 500, nowrap: true }),
      line(`post${i}t`, 'Teaser', teaser, { size: 12, lineHeight: 16 / 12, minWidth: px(0), width: px(260), clampLines: 2 } as Decl),
    ],
  })
  const unreads = structuredClone(switchKit(style).looks[0].tree) as Node
  unreads.id = 'unreads'
  unreads.name = 'Unreads'
  unreads.props = { ...unreads.props, label: 'Unreads' } as never
  // core draws a field's words after its control, shadcn's Label has them before: the words are a text, and the switch's own are cut off beside it (they name it). The box is 3 px wider than the switch all round (padding, taken back by the margin): the focus ring is 3 px and a clipped box cuts it
  unreads.style = { ...unreads.style, base: { ...unreads.style!.base, width: px(38), padding: 3, margin: [-3, -3, -3, -3], overflow: 'clip' } } as never
  delete (unreads.style as { base: { shadow?: unknown } }).base.shadow
  delete (unreads.style as { base: { gap?: unknown } }).base.gap // the Switch's Field gap; its own words are cut off here
  const search = sidebarInput(style, 'search', { input: 'search', post: 'search', placeholder: 'Type to search...', padLeft: 12 })
  if (style !== 'new-york') search.style = { ...search.style, base: { ...search.style!.base, padding: [5, 10, 3, 10] } } as never

  const second = (): Node => ({
    id: 'mails', kind: 'column', name: 'Mail list', slot: { grow: 1 }, style: { base: { minWidth: px(0), minHeight: px(0), overflow: 'clip' }, md: { hidden: true } } as never,
    children: [
      { id: 'mhead', kind: 'column', name: 'List header', slot: {}, style: { base: { padding: 16, gap: 14, borderBottom: { width: 1, color: c('sidebar-border') } } }, children: [
        { id: 'mtop', kind: 'row', name: 'Title row', slot: {}, style: { base: { justify: 'between', align: 'center', gap: 8 }, phone: { direction: 'row' } } as never, children: [{ id: 'titles', kind: 'column', name: 'Title', slot: { grow: 1 }, style: { base: {} }, children: FOLDERS.map(([f]) => title(f)) }, { id: 'uform', kind: 'form', name: 'Unreads form', slot: {}, required: false, style: { base: {} }, children: [{ id: 'urow', kind: 'row', name: 'Unreads row', slot: {}, style: { base: { gap: 8, align: 'center' }, phone: { direction: 'row' } } as never, children: [// the Label's `leading-none` is overridden by `text-sm`'s 20 px in all three styles
 line('uword', 'Unreads words', 'Unreads', { weight: 500, lineHeight: 10 / 7, color: c('foreground') }), unreads] } as Node] } as Node] },
        { id: 'sform', kind: 'form', name: 'Search form', slot: {}, required: false, style: { base: {} }, children: [search] } as Node,
      ] },
      { id: 'mlist', kind: 'column', name: 'Mails', slot: { grow: 1 }, style: { base: { minHeight: px(0), gap: 0, padding: [8, 0, 8, 0], overflow: 'scroll-y', ...(v.noScrollbar ? { scrollbar: 'none' as const } : {}) } }, children: MAILS.map(mail) },
    ],
  })

  const spec: Spec = {
    id: 'shadcn.sidebar-09',
    name: 'Sidebar 09',
    width: 350,
    variant: 'sidebar',
    collapsible: 'icon',
    guide: '',
    state: [{ name: 'folder', values: FOLDERS.map(([f]) => key(f)), initial: 'inbox' }],
    columns: { rail: 49, second },
    bar: { h: 61, px: 16, border: true, ml: -4, crumbs: true, sticky: true, names: ['All Inboxes', 'Inbox'] },
    header: (pre) => [brand(pre)],
    groups: [{ key: 'folders', items: [], rows: nav, flat: true }],
    footer: (pre) => [user(pre), userMenu(pre)],
    inset: [rows24()],
    settings: [
      word('headerTitle', 'Brand name (read by a screen reader)', both('docb', 'props.label')),
      address('headerLink', 'Brand address', both('docb', 'props.link')),
      ...userSettings().filter((s) => s.key !== 'userEmail'),
      word('userEmail', 'User email', both('umenu0ve', 'props.runs')),
      ...FOLDERS.map((_, i) => ({ key: `folder${i + 1}`, label: `Folder ${i + 1} name`, type: 'text', fn: `shadcn.sidebar.folder${i + 1}` }) as Setting),
      { key: 'unreadsWords', label: 'Unreads words', type: 'text', fn: 'shadcn.sidebar.unreads' } as Setting,
      word('searchWords', 'Search words', 'search.props.placeholder'),
      ...MAILS.flatMap((_, i) => [word(`mail${i + 1}From`, `Mail ${i + 1} sender`, `post${i}f.props.runs`), word(`mail${i + 1}Date`, `Mail ${i + 1} date`, `post${i}d.props.runs`), word(`mail${i + 1}Subject`, `Mail ${i + 1} subject`, `post${i}s.props.runs`), word(`mail${i + 1}Text`, `Mail ${i + 1} text`, `post${i}t.props.runs`)]),
    ],
  }
  return screen(style, spec, "shadcn's sidebar-09: a rail of folders beside a mail list; closing leaves the rail.", `Switch and search do nothing; mails stay in order. ${limitSentence('shadcn.sidebar-09')}`)
}
