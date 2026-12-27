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
const from = (what: string) => `shadcn-ui/ui apps/v4/registry/new-york-v4/${what} (bases/base for nova and rhea) at ${PIN}: each class string of a part from the style's sidebar.tsx (every cn-* name replaced by its @apply list, merged as cn() merges); the page's own classes, words and icons as the style's block writes them (each difference between the two blocks is a branch on the style here; __tests__/sidebar-src-check.spec.ts finds every class of a page in the pinned source of its base). State attributes are the live page's (baseState, for Base).`

type Variant = 'sidebar' | 'floating' | 'inset'
type Kind = 'offcanvas' | 'icon' | 'none'
type Shell = { variant: Variant; kind: Kind; collapsed: boolean; side?: 'left' | 'right'; /** --sidebar-width (sidebar-04: 19rem) */ width?: string; /** the page's `className` on `<Sidebar>`, merged over the container's string (sidebar-10: border-r-0) */ containerClass?: string; /** markup above the row of sidebar and inset (sidebar-16's site header): the wrapper then stacks */ above?: string; wrapperClass?: string; noRail?: boolean; /** the inner column's own content instead of header, content and footer (sidebar-09's two nested sidebars) */ inner?: string }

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
      'cn-sidebar-menu-action flex items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0 group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0',
    ),
    sub: pick(
      'mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden',
      'cn-sidebar-menu-sub flex min-w-0 flex-col',
    ),
    badge: pick('pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[active=true]/menu-button:text-sidebar-accent-foreground peer-data-[size=sm]/menu-button:top-1 peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 group-data-[collapsible=icon]:hidden', 'cn-sidebar-menu-badge flex items-center justify-center tabular-nums select-none group-data-[collapsible=icon]:hidden'),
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
    return `<div data-slot="sidebar-wrapper" style="--sidebar-width:${o.width ?? '16rem'};--sidebar-width-icon:3rem" class="${k.wrapper}"><div data-slot="sidebar" class="${none}"><div data-slot="sidebar-header" data-sidebar="header" class="${k.header}">${parts.header}</div><div data-slot="sidebar-content" data-sidebar="content" class="${contentClass(k)}">${parts.content}</div>${parts.footer ? `<div data-slot="sidebar-footer" data-sidebar="footer" class="${k.footer}">${parts.footer}</div>` : ''}</div><main data-slot="sidebar-inset" class="${k.inset}">${parts.inset}</main></div>`
  }
  const all = `<div data-slot="sidebar-wrapper" style="--sidebar-width:${o.width ?? '16rem'};--sidebar-width-icon:3rem" class="${o.wrapperClass ? of('sidebar').merge(k.wrapper, o.wrapperClass) : k.wrapper}">${o.above ? `${o.above}<div class="flex flex-1">` : ''}<div class="group peer hidden text-sidebar-foreground md:block" data-state="${state}" data-collapsible="${kind}" data-variant="${o.variant}" data-side="${o.side ?? 'left'}" data-slot="sidebar"><div data-slot="sidebar-gap" class="${k.gap(o.variant)}"></div><div data-slot="sidebar-container" data-side="${o.side ?? 'left'}" class="${o.containerClass ? of('sidebar').merge(k.container(o.variant, o.side ?? 'left'), o.containerClass) : k.container(o.variant, o.side ?? 'left')}"><div data-sidebar="sidebar" data-slot="sidebar-inner" class="${k.inner}">${o.inner ?? `<div data-slot="sidebar-header" data-sidebar="header" class="${k.header}">${parts.header}</div><div data-slot="sidebar-content" data-sidebar="content" class="${contentClass(k)}">${parts.content}</div>${parts.footer ? `<div data-slot="sidebar-footer" data-sidebar="footer" class="${k.footer}">${parts.footer}</div>` : ''}`}${o.noRail ? '' : `<button data-sidebar="rail" data-slot="sidebar-rail" aria-label="Toggle Sidebar" tabindex="-1" title="Toggle Sidebar" class="${k.rail}"></button>`}</div></div></div><main data-slot="sidebar-inset" class="${k.inset}">${parts.inset}</main></div>`
  return o.above ? all.replace(/<\/main><\/div>$/, '</main></div></div>') : all
}

/** An open opener's classes: Base's blocks write `data-open:` (never matched, a Base trigger writes `data-popup-open`), New York's `data-[state=open]:`. */
const openSidebar = (style: PageStyle) => (style === 'new-york' ? 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground' : 'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground')
const ACTIVE = (style: PageStyle) => (style === 'new-york' ? ' data-active="true"' : '')
const activeAttr = (style: PageStyle, on?: boolean) => (on ? (style === 'new-york' ? ' data-active="true"' : ' data-active=""') : style === 'new-york' ? ' data-active="false"' : '')
void ACTIVE

/** One menu: a group of `<li>` buttons; `link` rows are anchors. */
const menuItem = (of: Of, style: PageStyle, label: string, o: { icon?: LucideName; active?: boolean; bold?: boolean; sub?: string } = {}) => {
  const k = classesOf(of, style)
  return `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, o.active)} class="${o.bold ? of('sidebar').merge(k.button(), 'font-medium') : k.button()}">${o.icon ? icon(o.icon) : ''}<span>${label}</span></a>${o.sub ?? ''}</li>`
}

/** The inset of sidebar-01: a header with the trigger, a separator and the breadcrumb, and the placeholder boxes. */
const insetOf = (of: Of, style: PageStyle, o: { header: string; wrap: string; body: string; ml?: boolean; rows?: number; /** New York's separator classes where its page writes them otherwise (sidebar-02, -03: a plain h-4, which the separator's own data-[orientation=vertical]:h-full beats) */ nySep?: string; /** the trigger's own classes (sidebar-14: -mr-1 ml-auto rotate-180) */ tcls?: string; /** the breadcrumb: the links (hidden below md) then the page */ crumbs?: string[] }) => {
  const b = of('breadcrumb')
  const sep = of('separator')
  const btn = of('button')
  const ny = style === 'new-york'
  const trigger = `<button data-slot="button" data-sidebar="trigger" data-slot-sidebar="sidebar-trigger" class="${btn.merge(btn.variant('ghost', ny ? 'icon' : 'icon-sm'), (ny ? 'size-7' : '') + (o.tcls ?? (o.ml ? ' -ml-1' : '')))}">${icon('panel-left')}<span class="sr-only">Toggle Sidebar</span></button>`
  const vsep = `<div data-slot="sidebar-separator-x" role="none" data-orientation="vertical" data-vertical class="${sep.merge(sep.slot('separator'), ny ? (o.nySep ?? 'mr-2 data-[orientation=vertical]:h-4') : 'mr-2 data-vertical:h-4 data-vertical:self-auto')}"></div>`
  const chevron = `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>`
  const trail = o.crumbs ?? ['Build Your Application', 'Data Fetching']
  const crumbs = `<nav aria-label="breadcrumb" data-slot="breadcrumb"><ol data-slot="breadcrumb-list" class="${b.slot('breadcrumb-list')}">${trail.map((t, i) => (i === trail.length - 1 ? `<li data-slot="breadcrumb-item" class="${b.slot('breadcrumb-item')}"><span data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" class="${b.slot('breadcrumb-page')}">${t}</span></li>` : `<li data-slot="breadcrumb-item" class="${b.merge(b.slot('breadcrumb-item'), 'hidden md:block')}"><a data-slot="breadcrumb-link" class="${b.slot('breadcrumb-link')}" href="#">${t}</a></li><li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class="${b.merge(b.slot('breadcrumb-separator'), 'hidden md:block')}">${chevron}</li>`)).join('')}</ol></nav>`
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
  const version = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${of('sidebar').merge(k.button('lg'), openSidebar(style))}">${logo}<div class="flex flex-col gap-0.5 leading-none"><span class="font-medium">Documentation</span><span class="">v1.0.1</span></div>${icon('chevrons-up-down', 'ml-auto')}</button></li></ul>`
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
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b"><div class="flex items-center gap-2 px-3">{trigger}{sep}{crumbs}</div></header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', nySep: 'mr-2 h-4' })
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
  const chevron = icon('chevron-right', `ml-auto transition-transform group-data-${style === 'new-york' ? '[state=open]' : 'open'}/collapsible:rotate-90`)
  const content = NAV02.map(([t, items]) => `<div data-slot="collapsible" data-state="open" class="group/collapsible"><div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><button type="button" data-slot="collapsible-trigger" aria-controls="c" aria-expanded="true" data-state="open" data-slot-sidebar="sidebar-group-label" data-sidebar="group-label" class="${of('sidebar').merge(k.label, 'group/label text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground')}">${t} ${chevron}</button><div data-slot="collapsible-content" data-state="open"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items.map((i) => menuItem(of, style, i, { active: i === 'Data Fetching' })).join('')}</ul></div></div></div></div>`).join('')
  const inset = insetOf(of, style, { header: '<header class="sticky top-0 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true, rows: 24, nySep: 'mr-2 h-4' })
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
  const items = NAV02.slice(0, 4).map(([t]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="dropdown-menu-trigger" aria-haspopup="menu" aria-expanded="false" data-state="closed" data-slot-sidebar="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${style === 'new-york' ? of('sidebar').merge(k.button(), 'data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground') : openFill(of, style, k.button())}">${t} ${icon('ellipsis', 'ml-auto')}</button></li>`).join('')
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
/** Base's blocks write `aria-expanded:bg-muted` on an open menu's opener (the project and favourite actions, sidebar-06's rows, the user button); New York's write none there or `data-[state=open]:…` */
const openFill = (of: Of, style: PageStyle, cls: string, extra = 'aria-expanded:bg-muted') => (style === 'new-york' ? cls : of('sidebar').merge(cls, extra))
/** nav-user.tsx: New York's (and sidebar-09's) avatar is a rounded square; Base's sidebar-07, -08 and -16 write a bare <Avatar> (size-8, round) */
const userAvatar = (of: Of, style: PageStyle) => {
  const av = of('avatar')
  const own = style === 'new-york'
  return `<span data-slot="avatar" class="${own ? of('sidebar').merge(av.slot('avatar'), 'h-8 w-8 rounded-lg') : av.slot('avatar')}"><span data-slot="avatar-fallback" class="${own ? of('sidebar').merge(av.slot('avatar-fallback'), 'rounded-lg') : av.slot('avatar-fallback')}">CN</span></span>`
}
const PROJECTS: [string, LucideName][] = [['Design Engineering', 'frame'], ['Sales & Marketing', 'chart-pie'], ['Travel', 'map']]
const s07 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const logo = (n: LucideName) => `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon(n, 'size-4')}</div>`
  const lg = (inner: string, open = '') => `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${open && style !== 'new-york' ? openFill(of, style, k.button('lg'), open) : of('sidebar').merge(k.button('lg'), openSidebar(style))}">${inner}</button></li></ul>`
  const team = lg(`${logo('gallery-vertical-end')}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">Acme Inc</span><span class="truncate text-xs">Enterprise</span></div>${icon('chevrons-up-down', 'ml-auto')}`)
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, false)} class="${k.subButton}"><span>${i}</span></a></li>`).join('')}</ul>`
  const main = NAV07.map((n) => {
    const chev = icon('chevron-right', `ml-auto transition-transform duration-200 ${n.open ? 'rotate-90' : ''}`)
    const btn = `<button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} aria-expanded="${n.open ? 'true' : 'false'}" ${n.open ? 'data-state="open"' : 'data-state="closed"'} class="${k.button()}">${icon(n.i)}<span>${n.t}</span>${chev}</button>`
    return `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}">${btn}${n.open ? sub(n.items) : ''}</li>`
  }).join('')
  const nav = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Platform</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${main}</ul></div>`
  const projects = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group('group-data-[collapsible=icon]:hidden')}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Projects</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${PROJECTS.map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(i)}<span>${n}</span></a><button type="button" data-slot="sidebar-menu-action" data-sidebar="menu-action" aria-haspopup="menu" aria-expanded="false" class="${openFill(of, style, k.action)}">${icon('ellipsis')}<span class="sr-only">More</span></button></li>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${of('sidebar').merge(k.button(), 'text-sidebar-foreground/70')}">${icon('ellipsis', 'text-sidebar-foreground/70')}<span>More</span></button></li></ul></div>`
  const avatar = userAvatar(of, style)
  const user = lg(`${avatar}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">shadcn</span><span class="truncate text-xs">m@example.com</span></div>${icon('chevrons-up-down', 'ml-auto size-4')}`, 'aria-expanded:bg-muted')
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
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon(style === 'new-york' ? 'command' : 'terminal', 'size-4')}</div>`
  const header = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} class="${k.button('lg')}">${logo}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">Acme Inc</span><span class="truncate text-xs">Enterprise</span></div></a></li></ul>`
  const sub = (items: string[]) => `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, false)} class="${k.subButton}"><span>${i}</span></a></li>`).join('')}</ul>`
  const main = NAV07.map((n) => `<div data-slot="collapsible" data-state="${n.open ? 'open' : 'closed'}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(n.i)}<span>${n.t}</span></a><button type="button" data-slot="collapsible-trigger" aria-expanded="${!!n.open}" data-state="${n.open ? 'open' : 'closed'}" data-slot-sidebar="sidebar-menu-action" data-sidebar="menu-action" class="${of('sidebar').merge(k.action.replace(' md:opacity-0', ''), `${style === 'new-york' ? 'data-[state=open]' : 'aria-expanded'}:rotate-90`)}">${icon('chevron-right')}<span class="sr-only">Toggle</span></button>${n.open ? `<div data-slot="collapsible-content" data-state="open">${sub(n.items)}</div>` : ''}</li></div>`).join('')
  const nav = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Platform</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${main}</ul></div>`
  const projects = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group('group-data-[collapsible=icon]:hidden')}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Projects</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${PROJECTS.map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(i)}<span>${n}</span></a><button type="button" data-slot="sidebar-menu-action" data-sidebar="menu-action" aria-haspopup="menu" aria-expanded="false" class="${openFill(of, style, k.action)}">${icon('ellipsis')}<span class="sr-only">More</span></button></li>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon('ellipsis')}<span>More</span></button></li></ul></div>`
  const secondary = `<div data-slot="sidebar-group" data-sidebar="group" class="${of('sidebar').merge(k.group(), 'mt-auto')}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${[['Support', 'life-buoy'], ['Feedback', 'send']].map(([n, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="sm"${activeAttr(style, false)} class="${k.button('sm')}">${icon(i as LucideName)}<span>${n}</span></a></li>`).join('')}</ul></div></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2"><div class="flex items-center gap-2 px-4">{trigger}{sep}{crumbs}</div></header>', wrap: 'flex flex-1 flex-col gap-4 p-4 pt-0', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'inset', kind: 'offcanvas', collapsed }, { header, content: `${nav}${projects}${secondary}`, footer, inset }))
}
export const sidebar08: Entry = { note: `sidebar-08: the inset variant: a header link, Platform (four rows whose chevron action opens a sub-menu; Playground starts open), Projects with an action each, a secondary group pushed to the bottom, a user menu in the footer, and the placeholder boxes.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: s08(false) }
export const sidebar08Collapsed: Entry = { note: `sidebar-08 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: s08(true) }


// ---------- sidebar-04: the floating variant, 19rem wide, a header link and five groups whose sub-menus have no rule ----------
const subList = (k: ReturnType<typeof classesOf>, style: PageStyle, of: Of, items: string[], o: { cls?: string; current?: string; span?: boolean } = {}) =>
  `<ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${o.cls ? of('sidebar').merge(k.sub, o.cls) : k.sub}">${items.map((i) => `<li data-slot="sidebar-menu-sub-item" data-sidebar="menu-sub-item" class="${k.subItem}"><a href="#" data-slot="sidebar-menu-sub-button" data-sidebar="menu-sub-button" data-size="md"${activeAttr(style, i === o.current)} class="${k.subButton}">${o.span ? `<span>${i}</span>` : i}</a></li>`).join('')}</ul>`
const docLink = (k: ReturnType<typeof classesOf>, style: PageStyle) => {
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon('gallery-vertical-end', 'size-4')}</div>`
  return `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} class="${k.button('lg')}">${logo}<div class="flex flex-col gap-0.5 leading-none"><span class="font-medium">Documentation</span><span class="">v1.0.0</span></div></a></li></ul>`
}
const s04 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${of('sidebar').merge(k.menu, 'gap-2')}">${NAV03.map(([t, items]) => menuItem(of, style, t, { bold: true, sub: subList(k, style, of, items, { cls: 'ml-0 border-l-0 px-1.5', current: 'Data Fetching' }) })).join('')}</ul></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4 pt-0', body: '', ml: true })
  return page(head, shell(of, style, { variant: 'floating', kind: 'offcanvas', collapsed, width: '19rem' }, { header: docLink(k, style), content, inset }))
}
export const sidebar04: Entry = { note: `sidebar-04: variant="floating", --sidebar-width 19rem: a header link, one group of five bold links with an always-open sub-menu (ml-0 border-l-0 px-1.5, gap-2 between the links), and an inset with a header (trigger, separator, breadcrumb) and placeholder boxes with no padding above.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-04'), source: 'sidebar', css: 'sidebar-utilities.css', page: s04(false) }
export const sidebar04Collapsed: Entry = { note: `sidebar-04 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-04'), source: 'sidebar', css: 'sidebar-utilities.css', page: s04(true) }

// ---------- sidebar-14: side="right", a table of contents, the trigger at the end of the header, turned round ----------
const s14 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const content = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Table of Contents</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${NAV03.map(([t, items]) => menuItem(of, style, t, { bold: true, sub: subList(k, style, of, items, { current: 'Data Fetching' }) })).join('')}</ul></div></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">{crumbs}{trigger}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', tcls: ' -mr-1 ml-auto rotate-180' })
  const html = shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed, side: 'right' }, { header: '', content, inset })
  // the sidebar comes after the inset in this page (as in the docs' `side="right"` page)
  return page(head, html.replace(/^(<div data-slot="sidebar-wrapper"[^>]*>)(<div class="group peer.*?<\/div><\/div><\/div>)(<main.*<\/main>)(<\/div>)$/s, '$1$3$2$4'))
}
export const sidebar14: Entry = { note: `sidebar-14: side="right": a Table of Contents group of five bold links with sub-menus, and an inset whose header holds the breadcrumb and, at its end, the trigger turned 180 degrees (-mr-1 ml-auto rotate-180). The sidebar follows the inset in the page.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-14'), source: 'sidebar', css: 'sidebar-utilities.css', page: s14(false) }
export const sidebar14Collapsed: Entry = { note: `sidebar-14 with the sidebar closed (offcanvas, right).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-14'), source: 'sidebar', css: 'sidebar-utilities.css', page: s14(true) }

// ---------- sidebar-11: a file tree (Collapsible folders nested up to four deep) and the changes with their badges ----------
type Tree = string | Tree[]
const TREE11: Tree[] = [
  ['app', ['api', ['hello', ['route.ts']], 'page.tsx', 'layout.tsx', ['blog', ['page.tsx']]]],
  ['components', ['ui', 'button.tsx', 'card.tsx'], 'header.tsx', 'footer.tsx'],
  ['lib', ['util.ts']],
  ['public', 'favicon.ico', 'vercel.svg'],
  '.eslintrc.json', '.gitignore', 'next.config.js', 'tailwind.config.js', 'package.json', 'README.md',
]
const CHANGES11: [string, string][] = [['README.md', 'M'], ['api/hello/route.ts', 'U'], ['app/layout.tsx', 'M']]
const s11 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const walk = (item: Tree): string => {
    const [name, ...items] = Array.isArray(item) ? item : [item]
    if (!items.length) return `<button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, name === 'button.tsx')} class="${of('sidebar').merge(k.button(), 'data-[active=true]:bg-transparent')}">${icon('file')}${name}</button>`
    const open = name === 'components' || name === 'ui'
    const cls = 'group/collapsible [&[data-state=open]>button>svg:first-child]:rotate-90'
    return `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><div data-slot="collapsible" data-state="${open ? 'open' : 'closed'}" class="${cls}"><button type="button" data-slot="collapsible-trigger" data-state="${open ? 'open' : 'closed'}" aria-expanded="${open}" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon('chevron-right', 'transition-transform')}${icon('folder')}${name}</button>${open ? `<div data-slot="collapsible-content" data-state="open"><ul data-slot="sidebar-menu-sub" data-sidebar="menu-sub" class="${k.sub}">${items.map(walk).join('')}</ul></div>` : ''}</div></li>`
  }
  const changes = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Changes</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${CHANGES11.map(([f, st]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon('file')}${f}</button><div data-slot="sidebar-menu-badge" data-sidebar="menu-badge" class="${k.badge}">${st}</div></li>`).join('')}</ul></div></div>`
  const files = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Files</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${TREE11.map(walk).join('')}</ul></div></div>`
  const inset = insetOf(of, style, { header: '<header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true, crumbs: ['components', 'ui', 'button.tsx'] })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed }, { header: '', content: `${changes}${files}`, inset }))
}
export const sidebar11: Entry = { note: `sidebar-11: a Changes group (three files, each with a badge) and a Files group holding a tree of Collapsible folders (components and ui start open; the folders nest up to four deep when opened), and an inset with a header (trigger, separator, breadcrumb components / ui / button.tsx).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-11'), source: 'sidebar', css: 'sidebar-utilities.css', page: s11(false) }
export const sidebar11Collapsed: Entry = { note: `sidebar-11 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-11'), source: 'sidebar', css: 'sidebar-utilities.css', page: s11(true) }

// ---------- sidebar-10: a team switcher and main nav in the header, favourites with a menu each, workspaces that fold, a secondary nav pushed down; a page action row with a popover that holds a sidebar ----------
const FAVS10: [string, string][] = [['Project Management & Task Tracking', '📊'], ['Family Recipe Collection & Meal Planning', '🍳'], ['Fitness Tracker & Workout Routines', '💪'], ['Book Notes & Reading List', '📚'], ['Sustainable Gardening Tips & Plant Care', '🌱'], ['Language Learning Progress & Resources', '🗣️'], ['Home Renovation Ideas & Budget Tracker', '🏠'], ['Personal Finance & Investment Portfolio', '💰'], ['Movie & TV Show Watchlist with Reviews', '🎬'], ['Daily Habit Tracker & Goal Setting', '✅']]
const WORK10: [string, string, [string, string][]][] = [
  ['Personal Life Management', '🏠', [['Daily Journal & Reflection', '📔'], ['Health & Wellness Tracker', '🍏'], ['Personal Growth & Learning Goals', '🌟']]],
  ['Professional Development', '💼', [['Career Objectives & Milestones', '🎯'], ['Skill Acquisition & Training Log', '🧠'], ['Networking Contacts & Events', '🤝']]],
  ['Creative Projects', '🎨', [['Writing Ideas & Story Outlines', '✍️'], ['Art & Design Portfolio', '🖼️'], ['Music Composition & Practice Log', '🎵']]],
  ['Home Management', '🏡', [['Household Budget & Expense Tracking', '💰'], ['Home Maintenance Schedule & Tasks', '🔧'], ['Family Calendar & Event Planning', '📅']]],
  ['Travel & Adventure', '🧳', [['Trip Planning & Itineraries', '🗺️'], ['Travel Bucket List & Inspiration', '🌎'], ['Travel Journal & Photo Gallery', '📸']]],
]
const MAIN10: [string, LucideName, boolean?][] = [['Search', 'search'], ['Ask AI', 'sparkles'], ['Home', 'home', true], ['Inbox', 'inbox']]
const SECOND10: [string, LucideName][] = [['Calendar', 'calendar'], ['Settings', 'settings-2'], ['Templates', 'blocks'], ['Trash', 'trash-2'], ['Help', 'message-circle-question']]
const ACTIONS10: [string, LucideName][][] = [
  [['Customize Page', 'settings-2'], ['Turn into wiki', 'file-text']],
  [['Copy Link', 'link'], ['Duplicate', 'copy'], ['Move to', 'corner-up-right'], ['Move to Trash', 'trash-2']],
  [['Undo', 'corner-up-left'], ['View analytics', 'chart-line'], ['Version History', 'gallery-vertical-end'], ['Show delete pages', 'trash'], ['Notifications', 'bell']],
  [['Import', 'arrow-up'], ['Export', 'arrow-down']],
]
const s10 = (collapsed: boolean, popover = false): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const sb = of('sidebar')
  const btn = of('button')
  const ny = style === 'new-york'
  const team = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${sb.merge(k.button(), 'w-fit px-1.5')}"><div class="flex aspect-square size-5 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">${icon(ny ? 'command' : 'terminal', ny ? 'size-3' : '')}</div><span class="truncate font-medium">Acme Inc</span>${icon('chevron-down', 'opacity-50')}</button></li></ul>`
  const main = `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${MAIN10.map(([t, i, a]) => menuItem(of, style, t, { icon: i, active: a })).join('')}</ul>`
  const action = (cls: string, inner: string, extra = '') => `<button type="button" data-slot="sidebar-menu-action" data-sidebar="menu-action"${extra} class="${cls}">${inner}</button>`
  const favs = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group('group-data-[collapsible=icon]:hidden')}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Favorites</div><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${FAVS10.map(([n, e]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" title="${n.replace(/&/g, '&amp;')}" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}"><span>${e}</span><span>${n.replace(/&/g, '&amp;')}</span></a>${action(openFill(of, style, k.action), `${icon('ellipsis')}<span class="sr-only">More</span>`, ' aria-haspopup="menu" aria-expanded="false"')}</li>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${sb.merge(k.button(), 'text-sidebar-foreground/70')}">${icon('ellipsis')}<span>More</span></button></li></ul></div>`
  const work = `<div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-label" data-sidebar="group-label" class="${k.label}">Workspaces</div><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${WORK10.map(([n, e]) => `<div data-slot="collapsible" data-state="closed"><li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}"><span>${e}</span><span>${n}</span></a>${action(sb.merge(k.action, `left-2 bg-sidebar-accent text-sidebar-accent-foreground ${style === 'new-york' ? 'data-[state=open]' : 'data-open'}:rotate-90`), icon('chevron-right'), ' data-slot="collapsible-trigger" aria-expanded="false" data-state="closed"')}${action(k.action, icon('plus'))}</li></div>`).join('')}<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${sb.merge(k.button(), 'text-sidebar-foreground/70')}">${icon('ellipsis')}<span>More</span></button></li></ul></div></div>`
  const second = `<div data-slot="sidebar-group" data-sidebar="group" class="${sb.merge(k.group(), 'mt-auto')}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${SECOND10.map(([t, i]) => menuItem(of, style, t, { icon: i })).join('')}</ul></div></div>`
  const actions = `<div class="flex items-center gap-2 text-sm"><div class="hidden font-medium text-muted-foreground md:inline-block">Edit Oct 08</div><button type="button" data-slot="button" class="${btn.merge(btn.variant('ghost', 'icon'), 'h-7 w-7')}">${icon('star')}</button><button type="button" data-slot="popover-trigger" aria-haspopup="dialog" aria-expanded="${popover}" data-state="${popover ? 'open' : 'closed'}" class="${btn.merge(btn.variant('ghost', 'icon'), `h-7 w-7 ${ny ? 'data-[state=open]' : 'data-open'}:bg-accent`)}">${icon('ellipsis')}</button></div>`
  const inset = insetOf(of, style, { header: `<header class="flex h-14 shrink-0 items-center gap-2"><div class="flex flex-1 items-center gap-2 px-3">{trigger}{sep}{crumbs}</div><div class="ml-auto px-3">${actions}</div></header>`, wrap: '', body: '', crumbs: ['Project Management & Task Tracking'] }).replace(/Project Management & Task Tracking/g, 'Project Management &amp; Task Tracking').replace('class="' + of('breadcrumb').slot('breadcrumb-page') + '"', 'class="' + of('breadcrumb').merge(of('breadcrumb').slot('breadcrumb-page'), 'line-clamp-1') + '"') + `<div class="flex flex-1 flex-col gap-4 px-4 py-10"><div class="mx-auto h-24 w-full max-w-3xl rounded-xl bg-muted/50"></div><div class="mx-auto h-full w-full max-w-3xl rounded-xl bg-muted/50"></div></div>`
  let html = shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed, containerClass: 'border-r-0' }, { header: `${team}${main}`, content: `${favs}${work}${second}`, inset })
  if (popover) {
    const pc = of('popover')
    const group = (rows: [string, LucideName][], last: boolean) => `<div data-slot="sidebar-group" data-sidebar="group" class="${sb.merge(k.group(), last ? 'border-b last:border-none' : 'border-b last:border-none')}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${sb.merge(k.groupContent, 'gap-0')}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${rows.map(([t, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, false)} class="${k.button()}">${icon(i)} <span>${t}</span></button></li>`).join('')}</ul></div></div>`
    const none = sb.expand('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground')
    const inner = `<div data-slot="sidebar" class="${sb.merge(none, 'bg-transparent')}"><div data-slot="sidebar-content" data-sidebar="content" class="${k.content}">${ACTIONS10.map((g, i) => group(g, i === ACTIONS10.length - 1)).join('')}</div></div>`
    html += `<div data-slot="popover-content" data-state="open" data-side="bottom" data-align="end" role="dialog" style="position:fixed;top:16px;left:16px;--sidebar-width:16rem" class="${sb.merge(pc.slot('popover-content'), 'w-56 overflow-hidden rounded-lg p-0')}">${inner}</div>`
  }
  return page(head, html)
}
export const sidebar10: Entry = { note: `sidebar-10: a team switcher button (w-fit px-1.5) and a main nav in the header; Favorites (ten links, each with a MoreHorizontal action, and a muted More row); Workspaces (five folding items, each with a chevron and a plus action, all closed, and More); a secondary nav pushed down (mt-auto); the container has border-r-0 merged over the style's border. The inset's header (h-14) holds the trigger, a separator, the page title (line-clamp-1) and, at the end, "Edit Oct 08" and two ghost icon buttons (a star and the three dots that open the popover). Placeholder boxes below.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-10'), source: 'sidebar', css: 'sidebar-utilities.css', page: s10(false) }
export const sidebar10Collapsed: Entry = { note: `sidebar-10 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-10'), source: 'sidebar', css: 'sidebar-utilities.css', page: s10(true) }
export const sidebar10Popover: Entry = { note: `sidebar-10 with the page actions' popover open: PopoverContent w-56 overflow-hidden rounded-lg p-0 holding a Sidebar collapsible="none" bg-transparent (16rem wide, so the popover clips it at 14rem) with four groups of rows (border-b between them).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-10'), source: 'sidebar', css: 'sidebar-utilities.css', page: s10(false, true) }

// ---------- sidebar-13: a settings dialog that holds a sidebar (collapsible="none") beside the content ----------
const NAV13: [string, LucideName][] = [['Notifications', 'bell'], ['Navigation', 'menu'], ['Home', 'home'], ['Appearance', 'paintbrush'], ['Messages & media', 'message-circle'], ['Language & region', 'globe'], ['Accessibility', 'keyboard'], ['Mark as read', 'check'], ['Audio & video', 'video'], ['Connected accounts', 'link'], ['Privacy & visibility', 'lock'], ['Advanced', 'settings']]
const s13 = (open: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const sb = of('sidebar')
  const d = of('dialog')
  const b = of('breadcrumb')
  const btn = of('button')
  const chevron = `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>`
  const none = sb.merge(sb.expand('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground'), 'hidden md:flex')
  const items = NAV13.map(([t, i]) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}"><a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, t === 'Messages & media')} class="${k.button()}">${icon(i)}<span>${t.replace('&', '&amp;')}</span></a></li>`).join('')
  const sidebar = `<div data-slot="sidebar" class="${none}"><div data-slot="sidebar-content" data-sidebar="content" class="${k.content}"><div data-slot="sidebar-group" data-sidebar="group" class="${k.group()}"><div data-slot="sidebar-group-content" data-sidebar="group-content" class="${k.groupContent}"><ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${items}</ul></div></div></div></div>`
  const crumbs = `<nav aria-label="breadcrumb" data-slot="breadcrumb"><ol data-slot="breadcrumb-list" class="${b.slot('breadcrumb-list')}"><li data-slot="breadcrumb-item" class="${b.merge(b.slot('breadcrumb-item'), 'hidden md:block')}"><a data-slot="breadcrumb-link" class="${b.slot('breadcrumb-link')}" href="#">Settings</a></li><li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class="${b.merge(b.slot('breadcrumb-separator'), 'hidden md:block')}">${chevron}</li><li data-slot="breadcrumb-item" class="${b.slot('breadcrumb-item')}"><span data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" class="${b.slot('breadcrumb-page')}">Messages &amp; media</span></li></ol></nav>`
  const boxes = Array.from({ length: 10 }, () => '<div class="aspect-video max-w-3xl rounded-xl bg-muted/50"></div>').join('')
  const body = `<div data-slot="sidebar-wrapper" style="--sidebar-width:16rem;--sidebar-width-icon:3rem" class="${sb.merge(k.wrapper, 'items-start')}">${sidebar}<main class="flex h-[480px] flex-1 flex-col overflow-hidden"><header class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"><div class="flex items-center gap-2 px-4">${crumbs}</div></header><div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pt-0">${boxes}</div></main></div>`
  const X = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>'
  // DialogContent's own close button: new-york's raw `absolute top-4 right-4 rounded-xs` one, Base's ghost icon-sm Button with `cn-dialog-close` merged over it
  const close = `<button type="button" data-slot="dialog-close" class="${style === 'new-york' ? "absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4" : d.merge(btn.variant('ghost', 'icon-sm'), d.expand('cn-dialog-close'))}">${X}<span class="sr-only">Close</span></button>`
  const content = `<div role="dialog" id="content" aria-describedby="desc" aria-labelledby="title" data-${style === 'new-york' ? 'state="open"' : 'open'} data-slot="dialog-content" class="${d.merge(d.slot('dialog-content'), 'overflow-hidden p-0 md:max-h-[500px] md:max-w-[700px] lg:max-w-[800px]')}" tabindex="-1" style="pointer-events: auto;"><h2 id="title" data-slot="dialog-title" class="${d.merge(d.slot('dialog-title'), 'sr-only')}">Settings</h2><p id="desc" data-slot="dialog-description" class="${d.merge(d.slot('dialog-description'), 'sr-only')}">Customize your settings here.</p>${body}${close}</div>`
  const overlay = `<div data-${style === 'new-york' ? 'state="open"' : 'open'} data-slot="dialog-overlay" class="${d.slot('dialog-overlay')}" style="pointer-events: auto;" aria-hidden="true"></div>`
  return `${head}\n<main>\n  <div class="flex flex-col">\n    <div class="flex h-svh items-center justify-center"><button type="button" aria-haspopup="dialog" aria-expanded="${open}" data-state="${open ? 'open' : 'closed'}" aria-controls="content" data-slot="dialog-trigger" class="${btn.variant('default', 'sm')}">Open Dialog</button></div>\n  </div>\n</main>\n${open ? `    ${overlay}\n    ${content}\n` : ''}`
}
export const sidebar13: Entry = { note: `sidebar-13: the closed page: a button "Open Dialog" (size sm) centred in a page the height of the screen.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-13'), source: 'sidebar', css: 'sidebar-utilities.css', page: s13(false) }
export const sidebar13Open: Entry = { note: `sidebar-13 with the dialog open (the page opens it at load): DialogContent overflow-hidden p-0 md:max-h-[500px] md:max-w-[700px] lg:max-w-[800px] holding sr-only title and description and a SidebarProvider (items-start): a Sidebar collapsible="none" (hidden below md) with twelve links (Messages & media is the open page), and a main of 480px with a header (breadcrumb Settings / Messages & media) and ten placeholder boxes in a column that scrolls. The trigger under the overlay, then the overlay, then the content (R7: static markup with the open attributes).\n     Children of the column: 1 the trigger.`, from: from('blocks/sidebar-13'), source: 'sidebar', css: 'sidebar-utilities.css', page: s13(true) }

// ---------- sidebar-08's open menus (nav-user.tsx and nav-projects.tsx): the DropdownMenuContent alone, as the style draws it ----------
const menu08 = (user: boolean, width = 224, s07 = false, square = false): Entry['page'] => (of, head, style) => {
  const m = of('dropdown-menu')
  // Base's sidebar-07 writes its own menus: `w-fit`, and in the project's menu plain icons, an arrow to the right for Share and a destructive Delete (its other screens keep New York's)
  const own = s07 && style !== 'new-york'
  const share: LucideName = !s07 ? 'share' : own ? 'arrow-right' : 'forward'
  const row = (name: LucideName, t: string, muted = false, variant = '') => `<div role="menuitem" data-slot="dropdown-menu-item"${variant && ` data-variant="${variant}"`} tabindex="-1" class="${m.slot('dropdown-menu-item')}">${icon(name, muted && !own ? 'text-muted-foreground' : '')}${user ? t : `<span>${t}</span>`}</div>`
  const sep = `<div role="separator" data-slot="dropdown-menu-separator" class="${m.slot('dropdown-menu-separator')}"></div>`
  const group = (rows: string) => `<div role="group" data-slot="dropdown-menu-group">${rows}</div>`
  const avatar = userAvatar(of, square ? 'new-york' : style)
  const rows = user
    ? `<div data-slot="dropdown-menu-label" class="${of('sidebar').merge(m.slot('dropdown-menu-label'), 'p-0 font-normal')}"><div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">${avatar}<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">shadcn</span><span class="truncate text-xs">m@example.com</span></div></div></div>${sep}${group(row('sparkles', 'Upgrade to Pro'))}${sep}${group(row('badge-check', 'Account') + row('credit-card', 'Billing') + row('bell', 'Notifications'))}${sep}${row('log-out', 'Log out')}`
    : `${row('folder', 'View Project', true)}${row(share, 'Share Project', true)}${sep}${row('trash-2', 'Delete Project', true, own ? 'destructive' : '')}`
  // the menu is as wide as the trigger (224 px: the inset sidebar's 256 less the container's and the footer's padding) with a minimum of 14rem, 12rem for a project's menu
  const cls = of('sidebar').merge(m.slot('dropdown-menu-content'), own ? 'w-fit' : user ? 'min-w-56 rounded-lg' : s07 ? 'w-48 rounded-lg' : 'w-48')
  return `${head}\n<main>\n  <div class="flex flex-col">\n    <div class="relative p-6"><div role="menu" data-slot="dropdown-menu-content" data-${style === 'new-york' ? 'state="open"' : 'open'} tabindex="-1" class="${cls}" style="${user && !own ? `width:${width}px` : ''}">${rows}</div></div>\n  </div>\n</main>\n`
}
export const sidebar08UserMenu: Entry = { note: `sidebar-08's user menu open (nav-user.tsx): DropdownMenuContent w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg (the trigger is 224 px wide in the inset variant: width:224px here) holding a label (avatar, name and email), Upgrade to Pro, Account, Billing, Notifications and Log out between separators.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(true) }
export const sidebar08ProjectMenu: Entry = { note: `sidebar-08's project menu open (nav-projects.tsx): DropdownMenuContent w-48 (the style's own radius) holding View Project, Share Project, a separator and Delete Project, their icons muted.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-08'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(false) }

// sidebar-07's user menu is sidebar-08's (nav-user.tsx) as wide as its own trigger (239 px); its project menu shares with lucide's `forward`
export const sidebar07UserMenu: Entry = { note: `sidebar-07's user menu open (nav-user.tsx): DropdownMenuContent w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg (the trigger is 239 px wide: width:239px here). The classes named here are New York's; in nova and rhea the page carries those of the same file in bases/base.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-07'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(true, 239, true) }
export const sidebar07ProjectMenu: Entry = { note: `sidebar-07's project menu open (nav-projects.tsx): DropdownMenuContent w-48 holding View Project, Share Project (lucide's forward), a separator and Delete Project, their icons muted. The classes named here are New York's; in nova and rhea the page carries those of the same file in bases/base.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-07'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(false, 224, true) }

// ---------- sidebar-07's team menu (team-switcher.tsx): the DropdownMenuContent alone, as the style draws it ----------
const teamMenu = (ten: boolean): Entry['page'] => (of, head, style) => {
  const m = of('dropdown-menu')
  const sb = of('sidebar')
  const ny = style === 'new-york'
  const box = (n: LucideName, size: string, bg = '') => `<div class="flex size-6 items-center justify-center ${ten && !bg ? 'rounded-xs' : 'rounded-md'} border${bg}">${icon(n, size)}</div>`
  const item = (inner: string) => `<div role="menuitem" data-slot="dropdown-menu-item" tabindex="-1" class="${sb.merge(m.slot('dropdown-menu-item'), 'gap-2 p-2')}">${inner}</div>`
  // the two screens' own data (app-sidebar.tsx): 10's first team has the third's logo
  const mark: LucideName = ny ? 'command' : 'terminal'
  const teams: [string, LucideName][] = [['Acme Inc', ten ? mark : 'gallery-vertical-end'], ['Acme Corp.', ny ? 'audio-waveform' : 'audio-lines'], ['Evil Corp.', mark]]
  const rows = teams.map(([t, i], k) => item(`${box(i, ten ? (ny ? 'size-4 shrink-0' : '') : ny ? 'size-3.5 shrink-0' : '')}${t}<span data-slot="dropdown-menu-shortcut" class="${m.slot('dropdown-menu-shortcut')}">⌘${k + 1}</span>`)).join('')
  const sep = `<div role="separator" data-slot="dropdown-menu-separator" class="${m.slot('dropdown-menu-separator')}"></div>`
  const label = `<div data-slot="dropdown-menu-label" class="${sb.merge(m.slot('dropdown-menu-label'), 'text-xs text-muted-foreground')}">Teams</div>`
  const add = item(`${box('plus', 'size-4', ten ? ' bg-background' : ' bg-transparent')}<div class="font-medium text-muted-foreground">Add team</div>`)
  // the menu is as wide as the trigger (239 px: 256 less the 1 px border and the header p-2) with a minimum of 14rem
  const cls = sb.merge(m.slot('dropdown-menu-content'), ten ? 'w-64 rounded-lg' : ny ? 'w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg' : 'w-fit')
  return `${head}\n<main>\n  <div class="flex flex-col">\n    <div class="relative p-6"><div role="menu" data-slot="dropdown-menu-content" data-${style === 'new-york' ? 'state="open"' : 'open'} tabindex="-1" class="${cls}"${ny && !ten ? ' style="width:239px"' : ''}>${label}${rows}${sep}${add}</div></div>\n  </div>\n</main>\n`
}
export const sidebar07TeamMenu: Entry = { note: `sidebar-07's team menu open (team-switcher.tsx): DropdownMenuContent w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg (the trigger is 240 px wide: width:239px here) holding the label "Teams", three teams (a 24 px bordered box with a 14 px icon, the name, a shortcut), a separator and "Add team" (a box with a 16 px plus, muted medium text). The classes named here are New York's; in nova and rhea the page carries those of the same file in bases/base.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-07'), source: 'sidebar', css: 'sidebar-utilities.css', page: teamMenu(false) }
export const sidebar10TeamMenu: Entry = { note: `sidebar-10's team menu open (team-switcher.tsx): DropdownMenuContent w-64 rounded-lg holding the label "Teams", three teams (a 24 px rounded-xs bordered box with a 16 px icon, the name, a shortcut), a separator and "Add team".\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-10'), source: 'sidebar', css: 'sidebar-utilities.css', page: teamMenu(true) }
// sidebar-01's version menu (version-switcher.tsx; 02's is the same) and the first row's menu of sidebar-06 (nav-main.tsx)
const rowsMenu = (extra: string, width: number | { 'new-york': number; base: number }, rows: (item: (tag: string, inner: string) => string) => string): Entry['page'] => (of, head, style) => {
  const m = of('dropdown-menu')
  const item = (tag: string, inner: string) => `<${tag} role="menuitem" data-slot="dropdown-menu-item" tabindex="-1" class="${m.slot('dropdown-menu-item')}">${inner}</${tag}>`
  const cls = extra ? of('sidebar').merge(m.slot('dropdown-menu-content'), extra) : m.slot('dropdown-menu-content')
  return `${head}\n<main>\n  <div class="flex flex-col">\n    <div class="relative p-6"><div role="menu" data-slot="dropdown-menu-content" data-${style === 'new-york' ? 'state="open"' : 'open'} tabindex="-1" class="${cls}" style="width:${typeof width === 'number' ? width : width[style === 'new-york' ? 'new-york' : 'base']}px">${rows(item)}</div></div>\n  </div>\n</main>\n`
}
export const sidebar01VersionMenu: Entry = { note: `sidebar-01's version menu open (version-switcher.tsx): DropdownMenuContent as wide as its trigger (239 px), three versions, a check at the end of the first.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-01'), source: 'sidebar', css: 'sidebar-utilities.css', page: rowsMenu('', 239, (item) => ['1.0.1', '1.1.0-alpha', '2.0.0-beta1'].map((v, i) => item('div', `v${v} ${i ? '' : icon('check', 'ml-auto')}`)).join('')) }
export const sidebar06NavMenu: Entry = { note: `sidebar-06's first row's menu open (nav-main.tsx): DropdownMenuContent min-w-56 rounded-lg holding its links (224 px in New York; Base's is as wide as its trigger, 239).\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-06'), source: 'sidebar', css: 'sidebar-utilities.css', page: rowsMenu('min-w-56 rounded-lg', { 'new-york': 224, base: 239 }, (item) => NAV02[0][1].map((t) => item('a', t)).join('')) }
// sidebar-09's user menu: rounded-lg avatars in bases/base too, min-w-56. sidebar-16's is sidebar-07's in width, its project menu is sidebar-08's (the same nav-projects.tsx)
export const sidebar09UserMenu: Entry = { note: `sidebar-09's user menu open (nav-user.tsx): DropdownMenuContent min-w-56 rounded-lg (224 px: the trigger is narrower), a rounded-lg avatar. shadcn's Base preview breaks when this menu is opened, so its open state is checked on the New York page only.\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-09'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(true, 224, false, true) }
export const sidebar16UserMenu: Entry = { note: `sidebar-16's user menu open (nav-user.tsx): sidebar-08's, as wide as its own trigger (239 px).\n     Children of the column: 1 the menu.`, from: from('blocks/sidebar-16'), source: 'sidebar', css: 'sidebar-utilities.css', page: menu08(true, 239) }

// ---------- sidebar-09: two nested sidebars (a rail of icons and a mail list), collapsing to the rail ----------
const NAV09: [string, LucideName][] = [['Inbox', 'inbox'], ['Drafts', 'file'], ['Sent', 'send'], ['Junk', 'archive-x'], ['Trash', 'trash-2']]
export const MAILS09: [string, string, string, string][] = [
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
/** SidebarInput: New York's classes are the file's, Base's are `cn-sidebar-input` */
const sidebarInputCls = (of: Of, style: PageStyle, extra: string) => of('sidebar').merge(of('input').slot('input'), style === 'new-york' ? 'h-8 w-full bg-background shadow-none' : of('sidebar').expand('cn-sidebar-input'), extra)
const s09 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const k = classesOf(of, style)
  const av = of('avatar')
  const sw = of('switch')
  const lb = of('label')
  const none = of('sidebar').expand('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground')
  const col = (cls: string, inner: string) => `<div data-slot="sidebar" class="${of('sidebar').merge(none, cls)}">${inner}</div>`
  const slot = (name: string, cls: string, inner: string) => `<div data-slot="sidebar-${name}" data-sidebar="${name}" class="${cls}">${inner}</div>`
  const li = (inner: string) => `<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class="${k.item}">${inner}</li>`
  const menu = (inner: string) => `<ul data-slot="sidebar-menu" data-sidebar="menu" class="${k.menu}">${inner}</ul>`
  const logo = `<div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">${icon(style === 'new-york' ? 'command' : 'terminal', 'size-4')}</div>`
  const names = (a: string, b: string) => `<div class="grid flex-1 text-left text-sm leading-tight"><span class="truncate font-medium">${a}</span><span class="truncate text-xs">${b}</span></div>`
  const brand = menu(li(`<a href="#" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} class="${of('sidebar').merge(k.button('lg'), 'md:h-8 md:p-0')}">${logo}${names('Acme Inc', 'Enterprise')}</a>`))
  const nav = slot('group', k.group(), slot('group-content', of('sidebar').merge(k.groupContent, 'px-1.5 md:px-0'), menu(NAV09.map(([t, i], n) => li(`<button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="default"${activeAttr(style, n === 0)} class="${of('sidebar').merge(k.button(), 'px-2.5 md:px-2')}">${icon(i)}<span>${t}</span></button>`)).join(''))))
  const avatar = `<span data-slot="avatar" class="${of('sidebar').merge(av.slot('avatar'), 'h-8 w-8 rounded-lg')}"><span data-slot="avatar-fallback" class="${of('sidebar').merge(av.slot('avatar-fallback'), 'rounded-lg')}">CN</span></span>`
  const user = menu(li(`<button type="button" data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size="lg"${activeAttr(style, false)} aria-haspopup="menu" aria-expanded="false" class="${of('sidebar').merge(k.button('lg'), `${openSidebar(style)} md:h-8 md:p-0`)}">${avatar}${names('shadcn', 'm@example.com')}${icon('chevrons-up-down', 'ml-auto size-4')}</button>`))
  const rail = col('w-[calc(var(--sidebar-width-icon)+1px)]! border-r', `${slot('header', k.header, brand)}${slot('content', k.content, nav)}${slot('footer', k.footer, user)}`)
  const unread = `<label data-slot="label" class="${of('sidebar').merge(lb.slot('label'), 'flex items-center gap-2 text-sm')}"><span>Unreads</span><button type="button" role="switch" data-slot="switch" data-size="default" ${style === 'new-york' ? 'data-state="unchecked"' : 'data-unchecked=""'} class="${of('sidebar').merge(sw.slot('switch'), 'shadow-none')}"><span data-slot="switch-thumb" data-size="default" ${style === 'new-york' ? 'data-state="unchecked"' : 'data-unchecked=""'} class="${sw.slot('switch-thumb')}"></span></button></label>`
  const search = `<input data-slot="sidebar-input" data-sidebar="input" placeholder="Type to search..." class="${sidebarInputCls(of, style, '')}">`
  const head9 = slot('header', of('sidebar').merge(k.header, 'gap-3.5 border-b p-4'), `<div class="flex w-full items-center justify-between"><div class="text-base font-medium text-foreground">Inbox</div>${unread}</div>${search}`)
  const mails = MAILS09.map(([n, d, sub, t]) => `<a href="#" class="flex flex-col items-start gap-2 border-b p-4 text-sm leading-tight whitespace-nowrap last:border-b-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"><div class="flex w-full items-center gap-2"><span>${n}</span> <span class="ml-auto text-xs">${d}</span></div><span class="font-medium">${sub}</span><span class="line-clamp-2 w-[260px] text-xs whitespace-break-spaces">${t.replace('\n', '&#10;')}</span></a>`).join('')
  const list = col('hidden flex-1 md:flex', `${head9}${slot('content', k.content, slot('group', of('sidebar').merge(k.group(), 'px-0'), slot('group-content', k.groupContent, mails)))}`)
  const inset = insetOf(of, style, { header: '<header class="sticky top-0 flex shrink-0 items-center gap-2 border-b bg-background p-4">{trigger}{sep}{crumbs}</header>', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '', ml: true, rows: 24, crumbs: ['All Inboxes', 'Inbox'] })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'icon', collapsed, width: '350px', containerClass: 'overflow-hidden *:data-[sidebar=sidebar]:flex-row', inner: `${rail}${list}`, noRail: true }, { header: '', content: '', inset }))
}
export const sidebar09: Entry = { note: `sidebar-09: two nested sidebars (--sidebar-width 350px): a 49 px rail with the logo, five folders (Inbox active) and a user, and a mail list with a header (title, Unreads switch, search) and ten mails; the inset has a sticky header and 24 rows.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-09'), source: 'sidebar', css: 'sidebar-utilities.css', page: s09(false) }
export const sidebar09Collapsed: Entry = { note: `sidebar-09 collapsed to the rail: data-state="collapsed" data-collapsible="icon".\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-09'), source: 'sidebar', css: 'sidebar-utilities.css', page: s09(true) }

// ---------- sidebar-16: a site header above the sidebar, with a search form ----------
const s16 = (collapsed: boolean): Entry['page'] => (of, head, style) => {
  const b = of('breadcrumb')
  const sep = of('separator')
  const btn = of('button')
  const lb = of('label')
  // the sidebar's own content is sidebar-08's (header link, Platform, Projects, the bottom group, the user)
  const s8 = s08(false)(of, head, style)
  const between = (from: string, to: string) => s8.slice(s8.indexOf('>', s8.indexOf(from)) + 1, s8.indexOf(to))
  const header = between('<div data-slot="sidebar-header"', '</div><div data-slot="sidebar-content"')
  const content = between('<div data-slot="sidebar-content"', '</div><div data-slot="sidebar-footer"')
  const footer = between('<div data-slot="sidebar-footer"', '</div><button data-sidebar="rail"')
  const trigger = `<button data-slot="button" class="${btn.merge(btn.variant('ghost', 'icon'), 'h-8 w-8')}">${icon('panel-left')}</button>`
  const vsep = `<div data-slot="separator" role="none" data-orientation="vertical" data-vertical class="${sep.merge(sep.slot('separator'), style === 'new-york' ? 'mr-2 h-4' : 'mr-2 data-vertical:h-4 data-vertical:self-auto')}"></div>`
  const chevron = `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>`
  const crumbs = `<nav aria-label="breadcrumb" data-slot="breadcrumb" class="hidden sm:block"><ol data-slot="breadcrumb-list" class="${b.slot('breadcrumb-list')}"><li data-slot="breadcrumb-item" class="${b.slot('breadcrumb-item')}"><a data-slot="breadcrumb-link" class="${b.slot('breadcrumb-link')}" href="#">Build Your Application</a></li><li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" class="${b.slot('breadcrumb-separator')}">${chevron}</li><li data-slot="breadcrumb-item" class="${b.slot('breadcrumb-item')}"><span data-slot="breadcrumb-page" role="link" aria-disabled="true" aria-current="page" class="${b.slot('breadcrumb-page')}">Data Fetching</span></li></ol></nav>`
  const search = `<form class="w-full sm:ml-auto sm:w-auto"><div class="relative"><label data-slot="label" for="search" class="${lb.slot('label')} sr-only">Search</label><input data-slot="sidebar-input" data-sidebar="input" id="search" placeholder="Type to search..." class="${sidebarInputCls(of, style, 'h-8 pl-7')}">${icon('search', 'pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none')}</div></form>`
  const above = `<header class="sticky top-0 z-50 flex w-full items-center border-b bg-background"><div class="flex h-(--header-height) w-full items-center gap-2 px-4">${trigger}${vsep}${crumbs}${search}</div></header>`
  const inset = insetOf(of, style, { header: '', wrap: 'flex flex-1 flex-col gap-4 p-4', body: '' })
  return page(head, shell(of, style, { variant: 'sidebar', kind: 'offcanvas', collapsed, containerClass: 'top-(--header-height) h-[calc(100svh-var(--header-height))]!', above, wrapperClass: 'flex-col [--header-height:calc(--spacing(14))]', noRail: true }, { header, content, footer, inset }))
}
export const sidebar16: Entry = { note: `sidebar-16: a sticky site header (trigger, separator, breadcrumb, search) 56 px tall above a sidebar with a header link, Platform, Projects, a bottom group and a user menu.\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-16'), source: 'sidebar', css: 'sidebar-utilities.css', page: s16(false) }
export const sidebar16Collapsed: Entry = { note: `sidebar-16 with the sidebar closed (offcanvas).\n     Children of the column: 1 the screen.`, from: from('blocks/sidebar-16'), source: 'sidebar', css: 'sidebar-utilities.css', page: s16(true) }

const variantPage = (name: string, what: string, collapsed: boolean, v: Variant, k: Kind, side: 'left' | 'right' = 'left'): [string, Entry] => [name, { note: `sidebar-demo with ${what}.\n     Children of the column: 1 the screen.`, from: from('internal/sidebar-demo.tsx'), source: 'sidebar', css: 'sidebar-utilities.css', page: demo(collapsed, v, k, side) }]
const PAGES: Record<string, Entry> = {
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
  'sidebar-04': sidebar04,
  'sidebar-04-collapsed': sidebar04Collapsed,
  'sidebar-10': sidebar10,
  'sidebar-10-collapsed': sidebar10Collapsed,
  'sidebar-10-popover': sidebar10Popover,
  'sidebar-11': sidebar11,
  'sidebar-11-collapsed': sidebar11Collapsed,
  'sidebar-13': sidebar13,
  'sidebar-13-open': sidebar13Open,
  'sidebar-14': sidebar14,
  'sidebar-14-collapsed': sidebar14Collapsed,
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
  'sidebar-01-version-menu': sidebar01VersionMenu,
  'sidebar-06-nav-menu': sidebar06NavMenu,
  'sidebar-07-team-menu': sidebar07TeamMenu,
  'sidebar-09-user-menu': sidebar09UserMenu,
  'sidebar-10-team-menu': sidebar10TeamMenu,
  'sidebar-16-user-menu': sidebar16UserMenu,
  'sidebar-09': sidebar09,
  'sidebar-09-collapsed': sidebar09Collapsed,
  'sidebar-16': sidebar16,
  'sidebar-16-collapsed': sidebar16Collapsed,
  'sidebar-07-user-menu': sidebar07UserMenu,
  'sidebar-07-project-menu': sidebar07ProjectMenu,
  'sidebar-08-user-menu': sidebar08UserMenu,
  'sidebar-08-project-menu': sidebar08ProjectMenu,
}

/**
 * Nova and Rhea are Base: its parts write other state attributes than the Radix strings above (measured on ui.shadcn.com/preview/base, 2026-12-27).
 * A collapsible and its content: `data-open` / `data-closed`. A collapsible's button: `data-panel-open` while open, nothing while closed. A menu's button: nothing while closed.
 * A popover's or dialog's button: `data-popup-open` while open; its content `data-open`. The sidebar's own `data-state` (expanded, collapsed) is the same on both.
 */
const baseState = (html: string) =>
  html.replace(/<[a-z]+(?:\s+[\w-]+(?:="[^"]*")?)*\s*>/g, (tag) =>
    tag.replace(/ data-state="(open|closed)"/g, (_m, state: string) => {
      const open = state === 'open'
      if (/data-slot="(collapsible|collapsible-content|popover-content)"/.test(tag)) return open ? ' data-open=""' : ' data-closed=""'
      if (!open) return ''
      return /data-slot="(popover|dialog)-trigger"/.test(tag) ? ' data-popup-open=""' : ' data-panel-open=""'
    }),
  )

export const SIDEBAR_PAGES: Record<string, Entry> = Object.fromEntries(
  Object.entries(PAGES).map(([name, e]) => [name, { ...e, page: (of: Of, head: string, style: PageStyle) => {
    // a Radix menu's button rests with `data-state="closed"`
    if (style === 'new-york') return e.page(of, head, style).replace(/<button(?:\s+[\w-]+(?:="[^"]*")?)*\s*>/g, (tag) => (tag.includes('aria-haspopup="menu"') && !tag.includes('data-state=') ? tag.replace('<button', '<button data-state="closed"') : tag))
    const html = baseState(e.page(of, head, style))
    // Base's 01, 08, 11 and 16 write the tall box as `min-h-screen`
    return /^sidebar-(01|08|11|16)/.test(name) ? html.replace('min-h-[100vh] flex-1', 'min-h-screen flex-1') : html
  } }]),
)
