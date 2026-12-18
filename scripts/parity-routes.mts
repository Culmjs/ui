// The routes of the parity site, shaped like ui.shadcn.com's: where each page of names.json lives, which pages the sidebar lists and in what order.
// Everything comes from names.json and parity/docs-order.json (shadcn's meta.json order); the few pages names.json has no rows for (Colors, Examples, the kit's own docs) are listed here.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export type Row = { categories?: string[]; shadcn: string; kind: string; section: string; page: string; order: number; heading: string | null; flavours: string[]; onlyIn: string | null; styleNames: Record<string, string>; kitId: string | null; status: string; style: string | null; builtIn?: string[]; look: string | null; settings: string | null; note: string; needs?: string[] }
export type Names = { source: string; counts: { byStatus: Record<string, number>; total: number }; blockCategories: { slug: string; name: string; hidden: boolean }[]; nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]; rows: Row[] }
/** A cell with no row in names.json: a Tailwind palette on /colors, an app on /examples. It is always not built. */
export type Extra = Row & { extra: true }
export type PageDef = { path: string; title: string; kind: 'rows' | 'own' | 'index'; group: string; rows: (Row | Extra)[] }
export type NavItem = { path: string; title: string; children?: NavItem[] }
export type NavGroup = { id: string; title: string; items: NavItem[] }

export const STYLES = ['new-york', 'nova', 'rhea'] as const
export const STYLE_WORDS: Record<string, string> = { nova: 'Nova', rhea: 'Rhea', 'new-york': 'New York' }

export const loadOrder = (repo: string): Record<string, string[]> => JSON.parse(readFileSync(join(repo, 'parity/docs-order.json'), 'utf8'))

const slugify = (s: string) => s.replace(/\s+/g, '-')
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** The pages a row's cell is on: one, except a block, which is on every category it has (shadcn's /blocks/<category>), or on /blocks/ when it has none. */
export const rowPaths = (r: Row): string[] =>
  r.kind === 'block' ? (r.categories?.length ? r.categories.map((c) => `blocks/${c}/`) : ['blocks/'])
  : r.section === 'components' ? [`docs/components/${r.page}/`]
  : r.section === 'ai-elements' ? [`docs/ai-elements/${r.page}/`]
  : r.section === 'other-docs' ? [`docs/${r.page}/`]
  : r.section === 'charts' ? [`charts/${slugify(r.heading!)}/`]
  : r.section === 'themes' ? ['themes/']
  : [`create/${r.page}/`]

const extra = (name: string, kind: string, section: string, page: string, order: number, note: string, needs?: string[]): Extra => ({ extra: true, shadcn: name, kind, section, page, order, heading: null, flavours: [], onlyIn: null, styleNames: {}, kitId: null, status: 'missing', style: null, look: null, settings: null, note, ...(needs ? { needs } : {}) })

// shadcn's /colors lists the Tailwind palettes: 26 of 11 steps each. The values are not here: the themes lane draws the swatches.
const PALETTES = ['neutral', 'stone', 'zinc', 'slate', 'gray', 'mauve', 'olive', 'mist', 'taupe', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
const COLORS = PALETTES.map((p, i) => extra(p, 'palette', 'colors', 'colors', i + 1, 'a Tailwind palette of 11 steps (50 to 950), each with its hex, rgb, hsl and oklch values and its class; the kit has no page of swatches yet'))
// shadcn's /examples apps. The notes are the kit's own words; `needs` are the blocks the kit lacks for each.
const EXAMPLES = [
  extra('dashboard', 'app', 'examples', 'examples', 1, 'a dashboard: a sidebar, summary cards, a chart and a table of rows', ['shadcn.sidebar', 'shadcn.chart', 'shadcn.data-table', 'shadcn.tabs']),
  extra('tasks', 'app', 'examples', 'examples', 2, 'a task list: a table with filters, a menu on every row, and a form in a dialog', ['shadcn.data-table', 'shadcn.dropdown-menu', 'shadcn.select']),
  extra('playground', 'app', 'examples', 'examples', 3, 'a playground: a prompt box with sliders, a model picker and tabs of settings', ['shadcn.slider', 'shadcn.select', 'shadcn.tabs', 'shadcn.popover']),
  extra('authentication', 'app', 'examples', 'examples', 4, 'a sign-in and sign-up page of two columns: a form beside a quote', ['shadcn.login-01', 'shadcn.signup-01']),
  extra('rtl', 'app', 'examples', 'examples', 5, 'a sampler of components written right to left; it needs the direction setting on every block', ['shadcn.direction']),
]

/** The kit's own pages (own words): see parity-html.mts for their text. */
export const OWN = [
  { path: 'docs/', title: 'Introduction' },
  { path: 'docs/installation/', title: 'Installation' },
  { path: 'docs/theming/', title: 'Theming' },
  { path: 'docs/dark-mode/', title: 'Dark mode' },
]

const ACRONYMS: Record<string, string> = { rtl: 'RTL' }
/** A page title: names.json's, with a bare slug (`scroll-fade`) turned into words. */
const titleCase = (t: string) => ACRONYMS[t] ?? (t === t.toLowerCase() && /[a-z]/.test(t) ? t.split('-').map(capital).join(' ') : t)

export function buildRoutes(names: Names, order: Record<string, string[]>): { pages: PageDef[]; groups: NavGroup[] } {
  const pages: PageDef[] = []
  const byPath = new Map<string, PageDef>()
  const add = (p: PageDef) => (pages.push(p), byPath.set(p.path, p), p)
  const titleOf = (section: string, slug: string) => titleCase(names.nav.find((s) => s.id === section)?.pages.find((p) => p.slug === slug)?.title ?? slug)
  const sorted = (slugs: string[], first: string[]) => [...slugs].sort((a, b) => (first.includes(a) ? first.indexOf(a) : 1e6) - (first.includes(b) ? first.indexOf(b) : 1e6) || a.localeCompare(b))

  for (const o of OWN) add({ ...o, kind: 'own', group: 'Get started', rows: [] })

  // the pages names.json has rows for, in nav order
  const slugsOf = (id: string) => names.nav.find((s) => s.id === id)!.pages.map((p) => p.slug)
  const rowsOn = (path: string) => names.rows.filter((r) => rowPaths(r).includes(path)).sort((a, b) => a.order - b.order)
  const rowsPage = (path: string, title: string, group: string) => add({ path, title, kind: 'rows', group, rows: rowsOn(path) })

  for (const slug of slugsOf('components')) rowsPage(`docs/components/${slug}/`, titleOf('components', slug), 'Components')
  for (const slug of slugsOf('ai-elements')) rowsPage(`docs/ai-elements/${slug}/`, titleOf('ai-elements', slug), 'AI Elements')
  const folderOf = (slug: string) => slug.split('/')[0]
  const GROUP_TITLES: Record<string, string> = { changelog: 'Changelog', react: 'React', helpers: 'Helpers', forms: 'Forms', 'dark-mode': 'Dark mode', rtl: 'Get Started', utils: 'Utilities' }
  for (const slug of slugsOf('other-docs')) rowsPage(`docs/${slug}/`, titleOf('other-docs', slug), GROUP_TITLES[folderOf(slug)] ?? 'Docs')
  // /blocks/<category>: a block is on every category it has; the five categories are shadcn's (lib/categories.ts)
  for (const c of names.blockCategories) rowsPage(`blocks/${c.slug}/`, c.name, 'Blocks')
  for (const h of [...new Set(names.rows.filter((r) => r.section === 'charts').sort((a, b) => a.order - b.order).map((r) => r.heading!))]) rowsPage(`charts/${slugify(h)}/`, `${capital(h)} charts`, 'Charts')
  rowsPage('themes/', 'Themes', 'Themes')
  add({ path: 'colors/', title: 'Colors', kind: 'rows', group: 'Colors', rows: COLORS })
  for (const e of EXAMPLES) add({ path: `examples/${e.shadcn}/`, title: e.shadcn === 'rtl' ? 'RTL' : capital(e.shadcn), kind: 'rows', group: 'Examples', rows: [e] })
  for (const slug of slugsOf('styles')) rowsPage(`create/${slug}/`, titleOf('styles', slug), 'Create')

  // index pages: a list of the pages under them. /blocks/ also holds the blocks that have no category (the previews of the base registries).
  for (const [path, title, group] of [['docs/components/', 'Components', 'Components'], ['docs/ai-elements/', 'AI Elements', 'AI Elements'], ['docs/changelog/', 'Changelog', 'Changelog'], ['charts/', 'Charts', 'Charts'], ['examples/', 'Examples', 'Examples'], ['create/', 'Create', 'Create']] as const) add({ path, title, kind: 'index', group, rows: [] })
  add({ path: 'blocks/', title: 'Blocks', kind: 'index', group: 'Blocks', rows: rowsOn('blocks/') })

  // ---- the sidebar, as docs-sidebar.tsx draws it: a Sections group, then the folders of the root meta.json in its order.
  // It leaves out the excluded folders (installation, dark-mode, changelog, rtl) and the excluded pages (/docs, changelog, rtl); those stay reachable by their routes.
  // The gallery routes (blocks, charts, themes, colors, examples, create) have their own navs, not this sidebar.
  const item = (path: string): NavItem => ({ path, title: byPath.get(path)!.title })
  const folderItems = (folder: string): NavItem[] => sorted(slugsOf('other-docs').filter((s) => folderOf(s) === folder), (order[folder] ?? []).map((s) => `${folder}/${s}`)).map((s) => item(`docs/${s}/`))
  const FOLDER: Record<string, () => NavGroup> = {
    components: () => ({ id: 'components', title: 'Components', items: order.components.map((s) => item(`docs/components/${s}/`)) }), // Base has no sonner page (it redirects to toast)
    'ai-elements': () => ({ id: 'ai-elements', title: 'AI Elements', items: order['ai-elements'].map((s) => item(`docs/ai-elements/${s}/`)) }),
    '(root)': () => ({ id: 'get-started', title: 'Get Started', items: [item('docs/installation/'), item('docs/theming/'), item('docs/dark-mode/')] }),
    react: () => ({ id: 'react', title: 'React', items: folderItems('react') }),
    helpers: () => ({ id: 'helpers', title: 'Helpers', items: folderItems('helpers') }),
    forms: () => ({ id: 'forms', title: 'Forms', items: folderItems('forms') }),
    utils: () => ({ id: 'utils', title: 'Utilities', items: folderItems('utils') }),
  }
  const groups: NavGroup[] = [{ id: 'sections', title: 'Sections', items: ['docs/', 'docs/components/', 'docs/ai-elements/', 'docs/installation/', 'docs/theming/', 'docs/changelog/'].map(item) }]
  for (const f of order.groups) if (FOLDER[f]) groups.push(FOLDER[f]())
  return { pages, groups }
}
