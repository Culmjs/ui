// The page recipes of the sidebar and its screens (sidebar-01, -03, -07), kept apart from build-style-reference.ts so the lanes that add pages do not edit the same lines.
// build-style-reference.ts merges `SIDEBAR_PAGES` into `PAGES`. Types only are imported from it (no cycle at run time).
// The markup is the source's own (apps/v4/registry/new-york-v4/ui/sidebar.tsx and blocks/sidebar-NN; bases/base/ui/sidebar.tsx and the same blocks for Nova and Rhea) over the style's parts: the classes of each part are the source's strings,
// every cn-* name replaced by the style's @apply list and merged as cn() merges (`of('sidebar').expand`). The reader does not read sidebar.tsx (its cn() holds conditions on two variables), so the strings are copied here.
// Each page has a collapsed twin (`<name>-collapsed`): the same markup with `data-state="collapsed"` and the collapsible kind the screen sets (offcanvas, icon), which is what the kit's state "off" must draw.
import { lucideSvg, type LucideName } from '../../shadcn/src/blocks/lucide.ts'
import type { Classes, PageStyle } from './build-style-reference.ts'

type Of = (component: string) => Classes
type Entry = { note: string; from: string; source: string; css?: string; page: (of: Of, head: string, style: PageStyle) => string }
const PIN = 'c666d3cf934de461faf5ebfb24717cf06ab3bbd5'
const from = (what: string) => `shadcn-ui/ui apps/v4/registry/new-york-v4/${what} (bases/base for nova and rhea) at ${PIN}: each class string of a part from the style's sidebar.tsx (every cn-* name replaced by its @apply list, merged as cn() merges), the page's own classes as its source writes them.`

type Variant = 'sidebar' | 'floating' | 'inset'
type Kind = 'offcanvas' | 'icon' | 'none'
type Shell = { variant: Variant; kind: Kind; collapsed: boolean; side?: 'left' | 'right' }

const icon = (name: LucideName, cls = '') => lucideSvg(name, cls)

/** The class strings of the sidebar's parts in a style: New York's are sidebar.tsx's, Nova's and Rhea's are Base's with the `cn-sidebar-*` names. */
const classesOf = (of: Of, style: PageStyle) => {
  const s = of('sidebar')
  const ny = style === 'new-york'
  const pick = (nyClasses: string, baseClasses: string) => s.expand(ny ? nyClasses : baseClasses)
  const BUTTON_BASE = 'peer/menu-button group/menu-button flex w-full items-center overflow-hidden outline-hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate'
  const NY_BUTTON =
    'peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0'
  const NY_SIZE = { default: 'h-8 text-sm', sm: 'h-7 text-xs', lg: 'h-12 text-sm group-data-[collapsible=icon]:p-0!' }
  const BASE_SIZE = { default: 'cn-sidebar-menu-button-size-default', sm: 'cn-sidebar-menu-button-size-sm', lg: 'cn-sidebar-menu-button-size-lg' }
  return {
    wrapper: s.expand('group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar'),
    gap: (v: Variant) => {
      const icon = v === 'sidebar' ? 'group-data-[collapsible=icon]:w-(--sidebar-width-icon)' : 'group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]'
      return pick(`relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear group-data-[collapsible=offcanvas]:w-0 group-data-[side=right]:rotate-180 ${icon}`, `cn-sidebar-gap relative w-(--sidebar-width) bg-transparent group-data-[collapsible=offcanvas]:w-0 group-data-[side=right]:rotate-180 ${icon}`)
    },
    container: (v: Variant, side: 'left' | 'right' = 'left') => {
      const pad = v === 'sidebar' ? 'group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l' : 'p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]'
      return pick(
        `fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear md:flex ${side === 'left' ? 'left-0 group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)]' : 'right-0 group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]'} ${pad}`,
        `fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex ${pad}`,
      )
    },
    inner: pick(
      'flex h-full w-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-sm',
      'cn-sidebar-inner flex size-full flex-col',
    ),
    rail: pick(
      'absolute inset-y-0 z-20 hidden w-4 -translate-x-1/2 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] hover:after:bg-sidebar-border sm:flex in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize [[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar [[data-side=left][data-collapsible=offcanvas]_&]:-right-2 [[data-side=right][data-collapsible=offcanvas]_&]:-left-2',
      'cn-sidebar-rail absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2 in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize [[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar [[data-side=left][data-collapsible=offcanvas]_&]:-right-2 [[data-side=right][data-collapsible=offcanvas]_&]:-left-2',
    ),
    inset: pick(
      'relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2',
      'cn-sidebar-inset relative flex w-full flex-1 flex-col',
    ),
    header: pick('flex flex-col gap-2 p-2', 'cn-sidebar-header flex flex-col'),
    footer: pick('flex flex-col gap-2 p-2', 'cn-sidebar-footer flex flex-col'),
    content: pick('flex min-h-0 flex-1 flex-col gap-2 overflow-auto group-data-[collapsible=icon]:overflow-hidden', 'cn-sidebar-content flex min-h-0 flex-1 flex-col overflow-auto group-data-[collapsible=icon]:overflow-hidden'),
    group: (extra = '') => s.merge(pick('relative flex w-full min-w-0 flex-col p-2', 'cn-sidebar-group relative flex w-full min-w-0 flex-col'), extra),
    label: pick(
      'flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0 group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0',
      'cn-sidebar-group-label flex shrink-0 items-center outline-hidden [&>svg]:shrink-0',
    ),
    groupContent: pick('w-full text-sm', 'cn-sidebar-group-content w-full'),
    menu: pick('flex w-full min-w-0 flex-col gap-1', 'cn-sidebar-menu flex w-full min-w-0 flex-col'),
    item: 'group/menu-item relative',
    button: (size: 'default' | 'sm' | 'lg' = 'default', extra = '') =>
      s.merge(pick(`${NY_BUTTON} hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${NY_SIZE[size]}`, `cn-sidebar-menu-button ${BUTTON_BASE} cn-sidebar-menu-button-variant-default ${BASE_SIZE[size]}`), extra),
    action: pick(
      'absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform peer-hover/menu-button:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0 after:absolute after:-inset-2 md:after:hidden peer-data-[size=sm]/menu-button:top-1 peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 group-data-[collapsible=icon]:hidden group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-[active=true]/menu-button:text-sidebar-accent-foreground data-[state=open]:opacity-100 md:opacity-0',
      'cn-sidebar-menu-action flex items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0 group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground data-open:opacity-100 md:opacity-0',
    ),
    sub: pick(
      'mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden',
      'cn-sidebar-menu-sub flex min-w-0 flex-col',
    ),
    subItem: 'group/menu-sub-item relative',
    subButton: pick(
      'flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground text-sm group-data-[collapsible=icon]:hidden',
      'cn-sidebar-menu-sub-button flex min-w-0 -translate-x-px items-center overflow-hidden outline-hidden group-data-[collapsible=icon]:hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:shrink-0 data-[size=md]:text-sm',
    ),
  }
}

/** The shell: wrapper, the sidebar's gap and container, the inner column and the inset. `data-active` is `true` in New York's markup and present-or-absent in Base's. */
const shell = (of: Of, style: PageStyle, o: Shell, parts: { header: string; content: string; footer?: string; inset: string; contentClass?: string }) => {
  const contentClass = (k: ReturnType<typeof classesOf>) => (parts.contentClass ? of('sidebar').merge(k.content, parts.contentClass) : k.content)
  const k = classesOf(of, style)
  const state = o.collapsed ? 'collapsed' : 'expanded'
  const kind = o.collapsed ? o.kind : ''
  // `collapsible="none"` returns a plain column before the responsive branches (ui/sidebar.tsx): no gap, container, rail or phone sheet, on every width
  if (o.kind === 'none') {
    const none = of('sidebar').expand('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground')
    return `<div data-slot="sidebar-wrapper" style="--sidebar-width:16rem;--sidebar-width-icon:3rem" class="${k.wrapper}"><div data-slot="sidebar" class="${none}"><div data-slot="sidebar-header" data-sidebar="header" class="${k.header}">${parts.header}</div><div data-slot="sidebar-content" data-sidebar="content" class="${contentClass(k)}">${parts.content}</div>${parts.footer ? `<div data-slot="sidebar-footer" data-sidebar="footer" class="${k.footer}">${parts.footer}</div>` : ''}</div><main data-slot="sidebar-inset" class="${k.inset}">${parts.inset}</main></div>`
  }
  return `<div data-slot="sidebar-wrapper" style="--sidebar-width:16rem;--sidebar-width-icon:3rem" class="${k.wrapper}"><div class="group peer hidden text-sidebar-foreground md:block" data-state="${state}" data-collapsible="${kind}" data-variant="${o.variant}" data-side="${o.side ?? 'left'}" data-slot="sidebar"><div data-slot="sidebar-gap" class="${k.gap(o.variant)}"></div><div data-slot="sidebar-container" data-side="${o.side ?? 'left'}" class="${k.container(o.variant, o.side ?? 'left')}"><div data-sidebar="sidebar" data-slot="sidebar-inner" class="${k.inner}"><div data-slot="sidebar-header" data-sidebar="header" class="${k.header}">${parts.header}</div><div data-slot="sidebar-content" data-sidebar="content" class="${contentClass(k)}">${parts.content}</div>${parts.footer ? `<div data-slot="sidebar-footer" data-sidebar="footer" class="${k.footer}">${parts.footer}</div>` : ''}<button data-sidebar="rail" data-slot="sidebar-rail" aria-label="Toggle Sidebar" tabindex="-1" title="Toggle Sidebar" class="${k.rail}"></button></div></div></div><main data-slot="sidebar-inset" class="${k.inset}">${parts.inset}</main></div>`
}

const ACTIVE = (style: PageStyle) => (style === 'new-york' ? ' data-active="true"' : '')
const activeAttr = (style: PageStyle, on?: boolean) => (on ? (style === 'new-york' ? ' data-active="true"' : ' data-active=""') : style === 'new-york' ? ' data-active="false"' : '')
void ACTIVE

/** One menu: a group of `<li>` buttons; `link` rows are anchors. */
const menuItem = (of: Of, style: PageStyle, label: string, o: { icon?: LucideName; active?: boolean; bold?: boolean; sub?: string } = {}) => {
  const k = classesOf(of, style)
  return `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, o.active)} class="${o.bold ? of('sidebar').merge(k.button(), 'font-medium') : k.button()}">${o.icon ? icon(o.icon) : ''}<span>${label}</span></a>${o.sub ?? ''}</li>`
}

/** The inset of sidebar-01: a header with the trigger, a separator and the breadcrumb, and the placeholder boxes. */
const insetOf = (of: Of, style: PageStyle, o: { header: string; wrap: string; body: string; ml?: boolean; rows?: number }) => {
  const b = of('breadcrumb')
  const sep = of('separator')
  const btn = of('button')
  const ny = style === 'new-york'
  const trigger = `<button data-slot="button" data-sidebar="trigger" data-slot-sidebar="sidebar-trigger" class="${btn.merge(btn.variant('ghost', ny ? 'icon' : 'icon-sm'), (ny ? 'size-7' : '') + (o.ml ? ' -ml-1' : ''))}">${icon('panel-left')}<span class="sr-only">Toggle Sidebar</span></button>`
  const vsep = `<div data-slot="sidebar-separator-x" role="none" data-orientation="vertical" data-vertical class="${sep.merge(sep.slot('separator'), 'mr-2 data-[orientation=vertical]:h-4')}"></div>`
  const chevron = `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>`
  const crumbs = `<nav aria-label="breadcrumb" data-slot="breadcrumb"><ol data-slot="breadcrumb-list" class="${b.slot('breadcrumb-list')}"><li data-slot="breadcrumb-item" class="${b.merge(b.slot('breadcrumb-item'), 'hidden md:block')}"><a data-slot="breadcrumb-link" class="${b.slot('breadcrumb-link')}" href="#">Build Your Application</a></li><li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class="${b.merge(b.slot('breadcrumb-separator'), 'hidden md:block')}">${chevron}</li><li data-slot="breadcrumb-item" class="${b.slot('breadcrumb-item')}"><span data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" class="${b.slot('breadcrumb-page')}">Data Fetching</span></li></ol></nav>`
  const header = o.header.replace('{trigger}', trigger).replace('{sep}', vsep).replace('{crumbs}', crumbs)
  const body = !o.wrap ? '' : o.rows ? `<div class="${o.wrap}">${Array.from({ length: o.rows }, () => '<div class="aspect-video h-12 w-full rounded-lg bg-muted/50"></div>').join('')}</div>` : `<div class="${o.wrap}"><div class="grid auto-rows-min gap-4 md:grid-cols-3"><div class="aspect-video rounded-xl bg-muted/50"></div><div class="aspect-video rounded-xl bg-muted/50"></div><div class="aspect-video rounded-xl bg-muted/50"></div></div><div class="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min"></div></div>`
  return `${header}${body}`
}

const page = (head: string, cell: string) => `${head}\n<main>\n  <div class="flex flex-col">\n    ${cell.replace(/\n\s*/g, '')}\n  </div>\n</main>\n`

// ---------- the docs demo (the component page's example) ----------
const DEMO_ITEMS: [string, LucideName][] = [['Home', 'home'], ['Inbox', 'inbox'], ['Calendar', 'calendar'], ['Search', 'search'], ['Settings', 'settings']]
const demo = (collapsed: boolean, variant: Variant = 'sidebar', kind: Kind = 'offcanvas', side: 'left' | 'right' = 'left'): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Application</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${DEMO_ITEMS.map(([t, i]) => menuItem(of, style, t, { icon: i })).join('')}</ul></div></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-12 items-center justify-between px-4">{trigger}</header>', wrap: '', body: '' })
  const html = shell(of, style, { variant, kind, collapsed, side }, { header: '', content, inset })
  // on the right the sidebar comes after the inset in the page (peer-data selectors follow the sidebar), as the docs' `side="right"` page writes it
  return page(head, side === 'right' ? html.replace(/^(<div data-slot="sidebar-wrapper"[^>]*>)(<div class="group peer.*?<\/div><\/div><\/div>)(<main.*<\/main>)(<\/div>)$/s, '$1$3$2$4') : html)
}
export const sidebarDemo: Entry = { note: `sidebar-demo: the docs' AppSidebar (sidebar-demo.tsx): one group "Application" with Home, Inbox, Calendar, Search and Settings, and an inset with a header holding the trigger.\n     Children of the column: 1 the screen.`, from: from('internal/sidebar-demo.tsx'), source: 'sidebar', css: 'sidebar-utilities.css', page: demo(false) }
export const sidebarDemoCollapsed: Entry = { note: `sidebar-demo with the sidebar closed (offcanvas): data-state="collapsed" data-collapsible="offcanvas".\n     Children of the column: 1 the screen.`, from: from('internal/sidebar-demo.tsx'), source: 'sidebar', css: 'sidebar-utilities.css', page: demo(true) }

// ---------- sidebar-01: groups, a version menu and a search ----------
const NAV01: [string, string[]][] = [
  ['Getting Started', ['Installation', 'Project Structure']],
  ['Build Your Application', ['Routing', 'Data Fetching', 'Rendering', 'Caching', 'Styling', 'Optimizing', 'Configuring', 'Testing', 'Authentication', 'Deploying', 'Upgrading', 'Examples']],
  ['API Reference', ['Components', 'File Conventions', 'Functions', 'next.config.js Options', 'CLI', 'Edge Runtime']],
  ['Architecture', ['Accessibility', 'Fast Refresh', 'Next.js Compiler', 'Supported Browsers', 'Turbopack']],
]
const s01 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const inp = of('input')
  const ny = style === 'new-york'
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon('gallery-vertical-end', 'size-4')}</div>`
  const version = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${of('sidebar').merge(k.button('lg'), 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground')}">${logo}<div class="flex flex-col gap-0.5 leading-none"><span class="font-medium">Documentation</span><span class="">v1.0.1</span></div>${icon('chevrons-up-down', 'ml-auto')}</button></li></ul>`
  const search = `<form><div data-slot="sidebar-group" data-sidebar="group" class="${k.group('py-0')}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${of('sidebar').merge(k.groupContent, 'relative')}"><label data-slot="label" for="search" class="${of('label').slot('label')} sr-only">Search</label><input data-slot="input" data-sidebar="input" id="search" placeholder="Search the docs..." class="${of('sidebar').merge(inp.slot('input'), ny ? 'h-8 w-full bg-background shadow-none' : of('sidebar').expand('cn-sidebar-input'), 'pl-8')}">${icon('search', 'pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none')}</div></div></form>`
  const content = NAV01.map(([t, items]) => `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">${t}</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items.map((i) => menuItem(of, style, i, { active: i === 'Data Fetching' })).join('')}</ul></div></div>`).join('')
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header: `${version}${search}`, content, inset }))
}
export const sidebar01: Entry = { note: `sidebar-01: a sidebar with a version menu and a search form in its header, four groups of links, and an inset with a header (trigger, separator, breadcrumb) and placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-01'), source: 'sidebar', css: 'sidebar-utilities.css', page: s01(false) }
export const sidebar01Collapsed: Entry = { note: `sidebar-01 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-01'), source: 'sidebar', css: 'sidebar-utilities.css', page: s01(true) }

// ---------- sidebar-03: sub-menus ----------
const NAV03: [string, string[]][] = [
  ['Getting Started', ['Installation', 'Project Structure']],
  ['Build Your Application', ['Routing', 'Data Fetching', 'Rendering', 'Caching', 'Styling', 'Optimizing', 'Configuring', 'Testing', 'Authentication', 'Deploying', 'Upgrading', 'Examples']],
  ['API Reference', ['Components', 'File Conventions', 'Functions', 'next.config.js Options', 'CLI', 'Edge Runtime']],
  ['Architecture', ['Accessibility', 'Fast Refresh', 'Next.js Compiler', 'Supported Browsers', 'Turbopack']],
  ['Community', ['Contribution Guide']],
]
const s03 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon('gallery-vertical-end', 'size-4')}</div>`
  const head1 = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} class="${k.button('lg')}">${logo}<div class="flex flex-col gap-0.5 leading-none"><span class="font-medium">Documentation</span><span class="">v1.0.0</span></div></a></li></ul>`
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, i === 'Data Fetching')} class="${k.subButton}">${i}</a></li>`).join('')}</ul>`
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${NAV03.map(([t, items]) => menuItem(of, style, t, { bold: true, sub: sub(items) })).join('')}</ul></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b"><div class="flex items-center gap-2 px-3">{trigger}{sep}{crumbs}</div></header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '' })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header: head1, content, inset }))
}
export const sidebar03: Entry = { note: `sidebar-03: a sidebar with a header link, one group whose five links each hold a sub-menu, and an inset with a header (trigger, separator, breadcrumb) and placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-03'), source: 'sidebar', css: 'sidebar-utilities.css', page: s03(false) }
export const sidebar03Collapsed: Entry = { note: `sidebar-03 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-03'), source: 'sidebar', css: 'sidebar-utilities.css', page: s03(true) }

// ---------- sidebar-02: sidebar-01 with a collapsible group for each parent ----------
const NAV02: [string, string[]][] = [...NAV01, ['Community', ['Contribution Guide']]]
const s02 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const sample = s01(collapsed)(of, head, style)
  // the version menu and the search form are sidebar-01's (same source): take them from its page
  const m = sample.match(/<div data-slot="sidebar-header"[^>]*>(.*?)<\/div><div data-slot="sidebar-content"/s)!
  const chevron = icon('chevron-right', 'ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90')
  const content = NAV02.map(([t, items]) => `<div data-slot="collapsible" data-state="open" class="group/collapsible"><div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><button type="button" data-slot="collapsible-trigger" aria-controls="c" aria-expanded="true" data-state="open" data-slot-sidebar="sidebar-group-label" data-sidebar="group-label" class="${of('sidebar').merge(k.label, 'group/label text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground')}">${t} ${chevron}</button><div data-slot="collapsible-content" data-state="open"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items.map((i) => menuItem(of, style, i, { active: i === 'Data Fetching' })).join('')}</ul></div></div></div></div>`).join('')
  const inset = insetOf(of, style, { header: '<header class="sticky top-0 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true, rows: 24 })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header: m[1], content, inset, contentClass: 'gap-0' }))
}
export const sidebar02: Entry = { note: `sidebar-02: sidebar-01 with a collapsible group for each of its five parents (the group label is the trigger, its chevron turns 90 degrees when the group is open), a sticky header and 24 rows in the inset.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-02'), source: 'sidebar', css: 'sidebar-utilities.css', page: s02(false) }
export const sidebar02Collapsed: Entry = { note: `sidebar-02 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-02'), source: 'sidebar', css: 'sidebar-utilities.css', page: s02(true) }

// ---------- sidebar-05: collapsible items with a plus and a minus, sub-menus ----------
const s05 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const header = s03(collapsed)(of, head, style).match(/<div data-slot="sidebar-header"[^>]*>(.*?)<\/div><div data-slot="sidebar-content"/s)![1].replace('v1.0.0', 'v1.0.0')
  const search = s01(collapsed)(of, head, style).match(/(<form>.*?<\/form>)/s)![1]
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, i === 'Data Fetching')} class="${k.subButton}">${i}</a></li>`).join('')}</ul>`
  const items = NAV02.map(([t, list], idx) => {
    const open = idx === 1
    return `<div data-slot="collapsible" data-state="${open ? 'open' : 'closed'}" class="group/collapsible"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="collapsible-trigger" aria-controls="c" aria-expanded="${open}" data-state="${open ? 'open' : 'closed'}" data-slot-sidebar="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${t} ${open ? '' : icon('plus', 'ml-auto')}${open ? icon('minus', 'ml-auto') : ''}</button>${open ? `<div data-slot="collapsible-content" data-state="open">${sub(list)}</div>` : ''}</li></div>`
  }).join('')
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items}</ul></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header: `${header}${search}`, content, inset }))
}
export const sidebar05: Entry = { note: `sidebar-05: a header link and a search form, one group of five collapsible items (a plus when closed, a minus when open; Build Your Application starts open) with sub-menus, and the placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-05'), source: 'sidebar', css: 'sidebar-utilities.css', page: s05(false) }
export const sidebar05Collapsed: Entry = { note: `sidebar-05 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-05'), source: 'sidebar', css: 'sidebar-utilities.css', page: s05(true) }

// ---------- sidebar-06: items that open menus, and a newsletter card in the footer ----------
const s06 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const header = s03(collapsed)(of, head, style).match(/<div data-slot="sidebar-header"[^>]*>(.*?)<\/div><div data-slot="sidebar-content"/s)![1]
  const items = NAV02.slice(0, 4).map(([t]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="dropdown-menu-trigger" aria-haspopup="menu" aria-expanded="false" data-state="closed" data-slot-sidebar="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${of('sidebar').merge(k.button(), 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground')}">${t} ${icon('ellipsis', 'ml-auto')}</button></li>`).join('')
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items}</ul></div>`
  const card = of('card')
  const part = (slot: string, inner: string, extra = '') => `<div data-slot="${slot}"${card.attrs(slot)} class="${extra ? card.merge(card.slot(slot), extra) : card.slot(slot)}">${inner}</div>`
  const inp = of('input')
  const ny = style === 'new-york'
  const btn = of('button')
  const form = `<form><div class="grid gap-2.5"><input data-slot="input" data-sidebar="input" type="email" placeholder="Email" class="${of('sidebar').merge(inp.slot('input'), ny ? 'h-8 w-full bg-background shadow-none' : of('sidebar').expand('cn-sidebar-input'))}"><button data-slot="button" type="button" class="${btn.merge(btn.variant('default', ny ? 'sm' : 'default'), 'w-full bg-sidebar-primary text-sidebar-primary-foreground shadow-none')}">Subscribe</button></div></form>`
  const optin = `<div class="p-1">${part('card', part('card-header', part('card-title', 'Subscribe to our newsletter', 'text-sm') + part('card-description', 'Opt-in to receive updates and news about the sidebar.'), 'px-4') + part('card-content', form, 'px-4'), 'gap-2 py-4 shadow-none')}</div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header, content, footer: optin, inset }))
}
export const sidebar06: Entry = { note: `sidebar-06: a header link, one group of four items that each open a menu of links (the trigger ends in three dots), a newsletter card in the footer, and the placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-06'), source: 'sidebar', css: 'sidebar-utilities.css', page: s06(false) }
export const sidebar06Collapsed: Entry = { note: `sidebar-06 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-06'), source: 'sidebar', css: 'sidebar-utilities.css', page: s06(true) }

// ---------- sidebar-07: collapses to icons, with a team menu and a user menu ----------
const NAV07: { t: string; i: LucideName; open?: boolean; items: string[] }[] = [
  { t: 'Playground', i: 'square-terminal', open: true, items: ['History', 'Starred', 'Settings'] },
  { t: 'Models', i: 'bot', items: ['Genesis', 'Explorer', 'Quantum'] },
  { t: 'Documentation', i: 'book-open', items: ['Introduction', 'Get Started', 'Tutorials', 'Changelog'] },
  { t: 'Settings', i: 'settings-2', items: ['General', 'Team', 'Billing', 'Limits'] },
]
const PROJECTS: [string, LucideName][] = [['Design Engineering', 'frame'], ['Sales & Marketing', 'chart-pie'], ['Travel', 'map']]
const s07 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const av = of('avatar')
  const logo = (n: LucideName) => `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon(n, 'size-4')}</div>`
  const lg = (inner: string) => `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${of('sidebar').merge(k.button('lg'), 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground')}">${inner}</button></li></ul>`
  const team = lg(`${logo('gallery-vertical-end')}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">Acme Inc</span><span class="truncate text-xs">Enterprise</span></div>${icon('chevrons-up-down', 'ml-auto')}`)
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, false)} class="${k.subButton}"><span>${i}</span></a></li>`).join('')}</ul>`
  const main = NAV07.map((n) => {
    const chev = icon('chevron-right', `ml-auto transition-transform duration-200 ${n.open ? 'rotate-90' : ''}`)
    const btn = `<button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} aria-expanded="${n.open ? 'true' : 'false'}" ${n.open ? 'data-state="open"' : 'data-state="closed"'} class="${k.button()}">${icon(n.i)}<span>${n.t}</span>${chev}</button>`
    return `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}">${btn}${n.open ? sub(n.items) : ''}</li>`
  }).join('')
  const nav = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Platform</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${main}</ul></div>`
  const projects = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group('group-data-[collapsible=icon]:hidden')}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Projects</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${PROJECTS.map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(i)}<span>${n}</span></a><button type="button" data-slot="sidebar-menu-action" data-sidebar="menu-action" aria-haspopup="menu" aria-expanded="false" class="${k.action}">${icon('ellipsis')}<span class="sr-only">More</span></button></li>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${of('sidebar').merge(k.button(), 'text-sidebar-foreground/70')}">${icon('ellipsis', 'text-sidebar-foreground/70')}<span>More</span></button></li></ul></div>`
  const avatar = `<span data-slot="avatar" class="${of('sidebar').merge(av.slot('avatar'), 'h-8 w-8 rounded-lg')}"><span data-slot="avatar-fallback" class="${of('sidebar').merge(av.slot('avatar-fallback'), 'rounded-lg')}">CN</span></span>`
  const user = lg(`${avatar}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">shadcn</span><span class="truncate text-xs">m@example.com</span></div>${icon('chevrons-up-down', 'ml-auto size-4')}`)
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"><div class="flex items-center gap-2 px-4">{trigger}{sep}{crumbs}</div></header>', wrap: 'flex flex-1 flex-col gap-4 p-4 pt-0', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'icon', collapsed }, { header: team, content: `${nav}${projects}`, footer: user, inset }))
}
export const sidebar07: Entry = { note: `sidebar-07: a sidebar that collapses to icons (collapsible="icon"): a team menu, Platform with four collapsible sub-menus (Playground open), Projects with an action each, a user menu in the footer, and an inset whose header is 48 px tall while the sidebar is collapsed.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-07'), source: 'sidebar', css: 'sidebar-utilities.css', page: s07(false) }
export const sidebar07Collapsed: Entry = { note: `sidebar-07 collapsed to icons: data-state="collapsed" data-collapsible="icon".\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-07'), source: 'sidebar', css: 'sidebar-utilities.css', page: s07(true) }

// ---------- sidebar-08: the inset variant, with a main group whose rows have a toggle action, projects, a secondary group and a user menu ----------
const s08 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const s7 = s07(collapsed)(of, head, style)
  const grab = (re: RegExp) => s7.match(re)![1]
  const footer = grab(/<div data-slot="sidebar-footer"[^>]*>(.*?)<\/div><button data-sidebar="rail"/s)
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon('command', 'size-4')}</div>`
  const header = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} class="${k.button('lg')}">${logo}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">Acme Inc</span><span class="truncate text-xs">Enterprise</span></div></a></li></ul>`
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, false)} class="${k.subButton}"><span>${i}</span></a></li>`).join('')}</ul>`
  const main = NAV07.map((n) => `<div data-slot="collapsible" data-state="${n.open ? 'open' : 'closed'}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(n.i)}<span>${n.t}</span></a><button type="button" data-slot="collapsible-trigger" aria-expanded="${!!n.open}" data-state="${n.open ? 'open' : 'closed'}" data-slot-sidebar="sidebar-menu-action" data-sidebar="menu-action" class="${of('sidebar').merge(k.action, 'data-[state=open]:rotate-90 md:opacity-100')}">${icon('chevron-right')}<span class="sr-only">Toggle</span></button>${n.open ? `<div data-slot="collapsible-content" data-state="open">${sub(n.items)}</div>` : ''}</li></div>`).join('')
  const nav = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Platform</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${main}</ul></div>`
  const projects = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group('group-data-[collapsible=icon]:hidden')}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Projects</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${PROJECTS.map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(i)}<span>${n}</span></a><button type="button" data-slot="sidebar-menu-action" data-sidebar="menu-action" aria-haspopup="menu" aria-expanded="false" class="${k.action}">${icon('ellipsis')}<span class="sr-only">More</span></button></li>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon('ellipsis')}<span>More</span></button></li></ul></div>`
  const secondary = `<div data-slot="sidebar-group" data-sidebar="group" class="${of('sidebar').merge(k.group(), 'mt-auto')}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${[['Support', 'life-buoy'], ['Feedback', 'send']].map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="sm"${activeAttr(style, false)} class="${k.button('sm')}">${icon(i as LucideName)}<span>${n}</span></a></li>`).join('')}</ul></div></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2"><div class="flex items-center gap-2 px-4">{trigger}{sep}{crumbs}</div></header>', wrap: 'flex flex-1 flex-col gap-4 p-4 pt-0', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'inset', kind: 'offcanvas', collapsed }, { header, content: `${nav}${projects}${secondary}`, footer, inset }))
}
export const sidebar08: Entry = { note: `sidebar-08: the inset variant: a header link, Platform (four rows whose chevron action opens a sub-menu; Playground starts open), Projects with an action each, a secondary group pushed to the bottom, a user menu in the footer, and the placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: s08(false) }
export const sidebar08Collapsed: Entry = { note: `sidebar-08 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: s08(true) }


const variantPage = (name: string, what: string, collapsed: boolean, v: Variant, k: Kind, side: 'left' | 'right' = 'left'): [string, Entry] => [name, { note: `sidebar-demo with ${what}.\n     Children of the column: 1 the screen.`, from: from('internal/sidebar-demo.tsx'), source: 'sidebar', css: 'sidebar-utilities.css', page: demo(collapsed, v, k, side) }]
export const SIDEBAR_PAGES: Record<string, Entry> = {
  ...Object.fromEntries([
    variantPage('sidebar-floating', 'variant="floating"', false, 'floating', 'offcanvas'),
    variantPage('sidebar-floating-collapsed', 'variant="floating", closed', true, 'floating', 'offcanvas'),
    variantPage('sidebar-inset', 'variant="inset"', false, 'inset', 'offcanvas'),
    variantPage('sidebar-inset-collapsed', 'variant="inset", closed', true, 'inset', 'offcanvas'),
    variantPage('sidebar-none', 'collapsible="none"', false, 'sidebar', 'none'),
    variantPage('sidebar-right', 'side="right"', false, 'sidebar', 'offcanvas', 'right'),
    variantPage('sidebar-right-collapsed', 'side="right", closed', true, 'sidebar', 'offcanvas', 'right'),
  ]),
  sidebar: sidebarDemo,
  'sidebar-collapsed': sidebarDemoCollapsed,
  'sidebar-01': sidebar01,
  'sidebar-01-collapsed': sidebar01Collapsed,
  'sidebar-03': sidebar03,
  'sidebar-02': sidebar02,
  'sidebar-02-collapsed': sidebar02Collapsed,
  'sidebar-03-collapsed': sidebar03Collapsed,
  'sidebar-05': sidebar05,
  'sidebar-05-collapsed': sidebar05Collapsed,
  'sidebar-06': sidebar06,
  'sidebar-06-collapsed': sidebar06Collapsed,
  'sidebar-07': sidebar07,
  'sidebar-07-collapsed': sidebar07Collapsed,
  'sidebar-08': sidebar08,
  'sidebar-08-collapsed': sidebar08Collapsed,
}
