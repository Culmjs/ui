import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { menuValues } from '../styles/dropdown-menu.ts'
import { sidebarValues } from '../styles/sidebar.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { inputKit } from './input.ts'
import { lucideShape, type LucideName } from './lucide.ts'
import { menuItemParts } from './menu-item.ts'
import { anchoredPlace, shadowOf, type Decl } from './popup.ts'
import { placeholders, sidebarParts, sidebarTree, type Collapsible, type Group, type Spec } from './sidebar.ts'

// The screens sidebar-01, sidebar-03 and sidebar-07 of shadcn's blocks (apps/v4/registry/new-york-v4/blocks/sidebar-NN at c666d3cf; Nova and Rhea take bases/base/blocks): each is `sidebarTree` with its own header, groups and footer.
// A rich menu button (the version switcher, the team switcher and the user menu are `size="lg"` buttons holding a box, two lines of text and a chevron) is a button that carries the icon box and the chevron as shapes and its first line as the label; the second line is a text placed over it.
const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })

type Row =
  | { t: 'label'; text: string; muted?: boolean }
  | { t: 'sep' }
  | { t: 'item'; text: string; icon?: LucideName; muted?: boolean; check?: boolean; shortcut?: string; box?: LucideName }

export function screenParts(style: StyleName) {
  const sp = sidebarParts(style)
  const v = sp.v
  const m = menuValues[style]
  const clean = sp.clean
  const body = { size: 14, lineHeight: 20 / 14 }
  const { hit, itemRow, shortcut } = menuItemParts(m.item, Math.max(m.item.minH, 20 + 2 * m.item.py), body, { bg: c('accent'), fg: c('accent-foreground') })
  const rg = style === 'rhea' ? { x: 0, y: 0, blur: 0, spread: 1, color: c('foreground-05') } : { x: 0, y: 0, blur: 0, spread: 1, color: c('foreground-10') }
  void rg

  /** A dropdown menu panel: an anchored popover layer opened by the button `opens`. `side` is the desktop side; below 768 px it opens below the button (shadcn's `side={isMobile ? "bottom" : "right"}`). */
  const panel = (id: string, rows: Row[], o: { side: 'bottom' | 'right'; align: 'start' | 'end'; width: number | 'button'; offset: number }): Node => {
    const at = anchoredPlace(o.side, o.align, o.offset)
    const bottom = anchoredPlace('bottom', o.align, o.offset)
    const shadow = shadowOf(m.shadow)
    const nodes = rows.map((r, i): Node => {
      const k = `${id}${i}`
      if (r.t === 'sep') return { id: `${k}s`, kind: 'column', name: 'Separator', slot: {}, style: { base: { height: px(1), margin: [4, -4, 4, -4], bg: c('border') } } }
      if (r.t === 'label') return { id: `${k}l`, kind: 'text', name: 'Label', slot: {}, props: { level: 'p', runs: [{ text: r.text }] }, style: { base: { margin: 0, padding: [m.label.py, m.label.px, m.label.py, m.label.px], size: r.muted ? 12 : m.label.size, lineHeight: r.muted ? 16 / 12 : m.label.line / m.label.size, weight: m.label.weight, ...(r.muted || m.label.muted ? { color: c('muted-foreground') } : {}) } } }
      const left = r.icon ? m.item.px + 16 + m.item.gap : r.box ? 8 + 24 + 8 : m.item.px
      const h = hit(`${k}b`, r.text, { command: 'hide-popover', opens: id }, [0, m.item.px, 0, left])
      const rowH = Math.max(m.item.minH, 20 + 2 * m.item.py)
      const kids: Node[] = []
      if (r.icon) kids.push({ ...lucideShape(`${k}c`, r.icon, m.item.px, (rowH - 16) / 2), props: { ...lucideShape(`${k}c`, r.icon, 0, 0).props, stroke: { color: r.muted ? c('muted-foreground') : 'currentColor', width: 2 } } as never })
      if (r.check) kids.push({ ...lucideShape(`${k}k`, 'check', m.item.px, (rowH - 16) / 2), placement: { mode: 'behind', from: 'end', x: m.item.px, y: (rowH - 16) / 2 } } as Node)
      if (kids.length) h.children = kids
      return itemRow(`${k}i`, r.text, false, [h, ...(r.shortcut ? [shortcut(`${k}h`, r.shortcut)] : [])])
    })
    return {
      id,
      kind: 'column',
      name: 'Menu',
      slot: {},
      props: { layer: 'popover-auto', keys: 'arrows' },
      style: {
        base: {
          ...at.base,
          ...(o.width === 'button' ? { anchor: { ...at.base.anchor!, width: 'button' } } : { width: px(o.width) }),
          padding: 4,
          radius: m.radius,
          bg: c('popover'),
          color: c('popover-foreground'),
          ...(m.edge === 'border' ? { border: { width: 1, color: c('border') }, shadow } : { shadow }),
          transition: { what: 'all', ms: m.ms, ease: 'ease', opening: true },
        } as Decl,
        // below 768 px the panel opens under its button (shadcn's `side={isMobile ? "bottom" : "right"}`); a panel that opens below on a desktop too needs no second layer (core writes a layer's whole opening again for it)
        ...(o.side === 'bottom' ? {} : { md: { anchor: bottom.base.anchor, move: bottom.base.move } as never }),
        open: at.open,
      },
      children: nodes,
    }
  }

  /** The two-line lg button: the box (a rounded square in the primary colour with a 16 px lucide icon, or the avatar's muted square with its letters), the first line as the label, the second line over it, and the chevrons at the end. */
  const lg = (pre: string, o: { id: string; title: string; sub: string; logo?: LucideName; letters?: string; opens?: string; link?: boolean; chevrons: boolean; kind: Collapsible; titleWeight?: number; small?: boolean; tight?: boolean }): Node => {
    const b = sp.button({ id: `${pre}${o.id}b`, label: o.title, size: 'lg', link: o.link, opens: o.opens, kind: o.kind })
    // the fill under the pointer is the row's (`hover` of the item), so the second line, placed behind the transparent button, stays visible and the whole control is the button's click; the button keeps the ring and the label
    const { hover: _h, pressed: _p, expanded: _e, ...rest } = b.style as Record<string, unknown>
    const { color: _c, ...base } = b.style!.base as Record<string, unknown>
    b.style = { ...rest, base: { ...base, align: 'start', padding: [o.tight ? 7.25 : 9, v.button.px, 0, v.button.px + 40], lineHeight: o.tight ? 1.25 : 1, weight: o.titleWeight ?? 500, size: 14 } } as never
    const box = (id: string, fill: ReturnType<typeof c>): Node => ({ id, kind: 'shape', name: 'Box', slot: {}, placement: { mode: 'behind', x: v.button.px, y: 8 }, props: { geometry: { type: 'path', d: 'M10 0H22A10 10 0 0 1 32 10V22A10 10 0 0 1 22 32H10A10 10 0 0 1 0 22V10A10 10 0 0 1 10 0Z', view: [32, 32] }, fill }, style: { base: { width: px(32), height: px(32) } } })
    const kids: Node[] = [box(`${pre}${o.id}bx`, o.letters ? c('muted') : c('sidebar-primary'))]
    if (o.logo) {
      const ic = lucideShape(`${pre}${o.id}lg`, o.logo, v.button.px + 8, 16)
      ic.props = { ...ic.props, stroke: { color: c('sidebar-primary-foreground'), width: 2 } } as never
      kids.push(ic)
    }
    // the chevrons are at the end of the button: shadcn's `ml-auto` pushes them out of the 32 px square while an icon sidebar is closed
    if (o.chevrons) kids.push({ ...lucideShape(`${pre}${o.id}cv`, 'chevrons-up-down', 8, 16), placement: { mode: 'behind', from: 'end', x: v.button.px, y: 16 }, ...(o.kind === 'icon' ? { style: { base: { width: px(16), height: px(16) }, when: [{ state: 'shown', is: 'off', decl: { hidden: true } }] } } : {}) } as Node)
    b.children = kids
    const closed = o.kind === 'icon' ? { when: [{ state: 'shown', is: 'off', decl: { hidden: true } }] } : {}
    const second: Node = { id: `${pre}${o.id}t2`, kind: 'text', name: 'Second line', slot: {}, placement: { mode: 'behind', x: v.button.px + 40, y: o.tight ? 24.75 : 25 }, props: { level: 'span', runs: [{ text: o.sub }] }, style: { base: { size: o.small ? 12 : 14, lineHeight: o.tight ? 1.25 : 1, weight: 400, margin: 0 }, ...closed } } as Node
    const letters: Node[] = o.letters ? [{ id: `${pre}${o.id}ab`, kind: 'text', name: 'Initials', slot: {}, placement: { mode: 'behind', x: v.button.px, y: 17 }, props: { level: 'span', runs: [{ text: o.letters }] }, style: { base: { size: 14, lineHeight: 1, width: px(32), margin: [0, 0, 0, 0], textAlign: 'center' } } } as Node] : []
    // the item: the row the lg button fills, with the sidebar's text colour and the accent fill under the pointer; while an icon sidebar is closed it is the 32 px square
    return { id: `${pre}${o.id}li`, kind: 'column', name: o.title, slot: {}, style: { base: { radius: v.button.radius, color: c('sidebar-foreground') }, hover: { bg: c('sidebar-accent'), color: c('sidebar-accent-foreground') } } as never, children: [...letters, second, b] }
  }
  return { sp, v, m, panel, lg, clean }
}

const text = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

const NAV: [string, string[]][] = [
  ['Getting Started', ['Installation', 'Project Structure']],
  ['Build Your Application', ['Routing', 'Data Fetching', 'Rendering', 'Caching', 'Styling', 'Optimizing', 'Configuring', 'Testing', 'Authentication', 'Deploying', 'Upgrading', 'Examples']],
  ['API Reference', ['Components', 'File Conventions', 'Functions', 'next.config.js Options', 'CLI', 'Edge Runtime']],
  ['Architecture', ['Accessibility', 'Fast Refresh', 'Next.js Compiler', 'Supported Browsers', 'Turbopack']],
]
const links = (items: string[]): Group['items'] => items.map((t) => ({ key: t, label: t, current: t === 'Data Fetching' }))

export function sidebar01Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const inputTree = (pre: string): Node => {
    const f = structuredClone(inputKit(style).looks[0].tree) as Node
    f.id = `${pre}search`
    f.required = false
    f.props = { ...f.props, input: 'text', placeholder: 'Search the docs...' } as never
    const base = f.style!.base!
    const { shadow: _shadow, ...rest } = base as Record<string, unknown>
    // text-base md:text-sm: 14 px from 768 px, 16 px below it (core's `md` layer is up to 767 px)
    f.style = { ...f.style, base: { ...rest, minHeight: px(32), padding: [4, 12, 4, 32], input: { size: 14 }, bg: style === 'rhea' ? c('input-50') : c('background') }, md: { input: { size: 16 } } } as never
    return { id: `${pre}sform`, kind: 'form', name: 'Search form', slot: {}, required: false, style: { base: { padding: [0, 8, 0, 8] } }, children: [{ id: `${pre}swrap`, kind: 'column', name: 'Search', slot: {}, style: { base: { position: 'relative' } }, children: [f, { id: `${pre}sicon`, kind: 'icon', name: 'Search icon', slot: {}, props: { name: 'search' }, style: { base: { position: 'absolute', inset: { left: px(8), top: pct(50) }, margin: [-8, 0, 0, 0], size: 16, width: px(16), opacity: 0.5 } } } as Node] }] } as Node
  }
  const versions = ['1.0.1', '1.1.0-alpha', '2.0.0-beta1']
  const spec: Spec = {
    id: 'shadcn.sidebar-01',
    name: 'Sidebar 01',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: (pre) => {
      const sw = p.lg(pre, { id: 'ver', title: 'Documentation', sub: 'v1.0.1', logo: 'gallery-vertical-end', opens: `${pre}vmenu`, chevrons: true, kind: 'offcanvas' })
      sw.children!.push(p.panel(`${pre}vmenu`, versions.map((t, i) => ({ t: 'item', text: `v${t}`, check: i === 0 }) as Row), { side: 'bottom', align: 'start', width: 'button', offset: 4 }))
      return [{ id: `${pre}vsw`, kind: 'list', name: 'Version', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [sw] } as Node, inputTree(pre)]
    },
    groups: NAV.map(([t, items]) => ({ key: t, label: t, items: links(items) })),
    inset: [placeholders()],
    settings: [],
  }
  return screen(style, spec, "shadcn's sidebar-01: a sidebar with a version menu and a search form, four groups of links, and the page's content in the inset.")
}

export function sidebar03Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const spec: Spec = {
    id: 'shadcn.sidebar-03',
    name: 'Sidebar 03',
    variant: 'sidebar',
    collapsible: 'offcanvas',
    guide: '',
    header: (pre) => [{ id: `${pre}hl`, kind: 'list', name: 'Header link', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [p.lg(pre, { id: 'doc', title: 'Documentation', sub: 'v1.0.0', logo: 'gallery-vertical-end', link: true, chevrons: false, kind: 'offcanvas' })] } as Node],
    groups: [{ key: 'nav', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, items: [], sub: items.map((s) => ({ key: s, label: s, current: s === 'Data Fetching' })) })) as never }],
    bar: { h: 64, px: 12, border: true, ml: 0, crumbs: true },
    inset: [placeholders()],
  }
  // sidebar-03 is one group of top-level links, each with a sub-menu: the items are the top-level links and their `sub` the sub-menu
  spec.groups = [{ key: 'nav', items: [...NAV, ['Community', ['Contribution Guide']] as [string, string[]]].map(([t, items]) => ({ key: t, label: t, bold: true, sub: items.map((s) => ({ key: s, label: s, current: s === 'Data Fetching' })) })) }]
  return screen(style, spec, "shadcn's sidebar-03: a sidebar with a header link and one group of links that each hold a sub-menu, and the page's content in the inset.")
}

export function sidebar07Kit(style: StyleName): BlockDef {
  const p = screenParts(style)
  const teams = [['Acme Inc', 'Enterprise', 'gallery-vertical-end'], ['Acme Corp.', 'Startup', 'audio-waveform'], ['Evil Corp.', 'Free', 'command']] as const
  const nav: Group['items'] = [
    { key: 'playground', label: 'Playground', icon: 'square-terminal', folds: true, open: true, tip: true, sub: ['History', 'Starred', 'Settings'].map((s) => ({ key: s, label: s })) },
    { key: 'models', label: 'Models', tip: true, icon: 'bot', folds: true, sub: ['Genesis', 'Explorer', 'Quantum'].map((s) => ({ key: s, label: s })) },
    { key: 'docs', label: 'Documentation', tip: true, icon: 'book-open', folds: true, sub: ['Introduction', 'Get Started', 'Tutorials', 'Changelog'].map((s) => ({ key: s, label: s })) },
    { key: 'settings', label: 'Settings', tip: true, icon: 'settings-2', folds: true, sub: ['General', 'Team', 'Billing', 'Limits'].map((s) => ({ key: s, label: s })) },
  ]
  const projectMenu = (id: string) => p.panel(id, [{ t: 'item', text: 'View Project', icon: 'folder', muted: true }, { t: 'item', text: 'Share Project', icon: 'forward', muted: true }, { t: 'sep' }, { t: 'item', text: 'Delete Project', icon: 'trash-2', muted: true }], { side: 'right', align: 'start', width: 192, offset: 0 })
  const spec: Spec = {
    id: 'shadcn.sidebar-07',
    name: 'Sidebar 07',
    variant: 'sidebar',
    collapsible: 'icon',
    guide: '',
    bar: { h: 64, hClosed: 48, px: 16, border: false, ml: -4, crumbs: true },
    header: (pre) => {
      const sw = p.lg(pre, { id: 'team', title: 'Acme Inc', sub: 'Enterprise', logo: 'gallery-vertical-end', opens: `${pre}tmenu`, chevrons: true, kind: 'icon', small: true, tight: true })
      sw.children!.push(p.panel(`${pre}tmenu`, [{ t: 'label', text: 'Teams', muted: true }, ...teams.map(([n, , i]) => ({ t: 'item', text: n, box: i, shortcut: `⌘${teams.findIndex((x) => x[0] === n) + 1}` }) as Row), { t: 'sep' }, { t: 'item', text: 'Add team', box: 'plus' } as Row], { side: 'right', align: 'start', width: 224, offset: 4 }))
      return [{ id: `${pre}tsw`, kind: 'list', name: 'Team', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [sw] } as Node]
    },
    groups: [
      { key: 'platform', label: 'Platform', items: nav },
      { key: 'projects', label: 'Projects', hideWhenIcon: true, items: [{ key: 'design', label: 'Design Engineering', icon: 'frame', action: projectMenu }, { key: 'sales', label: 'Sales & Marketing', icon: 'chart-pie', action: projectMenu }, { key: 'travel', label: 'Travel', icon: 'map', action: projectMenu }, { key: 'more', label: 'More', icon: 'ellipsis', muted: true }] },
    ],
    footer: (pre) => {
      const u = p.lg(pre, { id: 'user', title: 'shadcn', sub: 'm@example.com', letters: 'CN', opens: `${pre}umenu`, chevrons: true, kind: 'icon', titleWeight: 500, small: true, tight: true })
      u.children!.push(p.panel(`${pre}umenu`, [{ t: 'label', text: 'shadcn' }, { t: 'sep' }, { t: 'item', text: 'Upgrade to Pro', icon: 'sparkles' }, { t: 'sep' }, { t: 'item', text: 'Account', icon: 'badge-check' }, { t: 'item', text: 'Billing', icon: 'credit-card' }, { t: 'item', text: 'Notifications', icon: 'bell' }, { t: 'sep' }, { t: 'item', text: 'Log out', icon: 'log-out' }], { side: 'right', align: 'end', width: 224, offset: 4 }))
      return [{ id: `${pre}usr`, kind: 'list', name: 'User', slot: {}, props: { marker: 'none' }, style: { base: {} }, children: [u] } as Node]
    },
    inset: [placeholders(true)],
  }
  return screen(style, spec, "shadcn's sidebar-07: a sidebar that collapses to icons, with a team menu, folding groups, projects and a user menu, and the page's content in the inset. Look tooltips adds a tooltip to each folding item (shown on hover and focus while the sidebar is closed to icons): about 2.8 KB of css each.", true)
}

/** A screen's block: the sidebar of its spec in each variant it has (one look, `default`). */
function screen(style: StyleName, spec: Spec, guide: string, tips = false): BlockDef {
  void sidebarValues
  void buttonKit
  return {
    id: spec.id,
    version: 1,
    name: spec.name,
    category: 'screens',
    guide,
    looks: [{ id: 'default', name: 'Default', tree: sidebarTree(style, spec) }, ...(tips ? [{ id: 'tooltips', name: 'With tooltips', tree: sidebarTree(style, { ...spec, tips: true }) }] : [])],
    settings: [...(spec.settings ?? []), text('crumb', 'Breadcrumb parent', 'bcl1a.props.label'), text('page', 'Open page', 'bcpga.props.runs')],
  }
}
