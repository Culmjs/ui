// The parity site (scripts/parity-site.mts): shadcn's routes; every row of parity/names.json has one cell on its page; the sidebar is shadcn's order; every built example has a frame in each style; the counts are the map's.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'
import { HAVE } from '../../../scripts/parity-have.mts'
import { boxOf } from '../../../scripts/parity-boxes.mts'
import ui from '../src/index.ts'

const ROOT = join(import.meta.dirname, '../../..')
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as {
  counts: { byStatus: Record<string, number> }
  nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]
  blockCategories: { slug: string; name: string; hidden: boolean }[]
  rows: { categories?: string[]; shadcn: string; kind: string; section: string; page: string; heading: string; order: number; status: string; kitId: string | null; look: string | null; needs?: string[]; style: string | null; builtIn?: string[] }[]
}
const STATUSES = ['have', 'have-other', 'partial', 'missing', 'not-applicable']
type R = (typeof names.rows)[number]
// a built row counts as built only when the kit draws it in the style shadcn shows (or shadcn shows no style)
const matches = (r: R) => r.style === null || (r.builtIn ?? []).includes(r.style)
const key = (r: R) => (r.status === 'have' && !matches(r) ? 'have-other' : r.status)
const WORDS: Record<string, string> = { nova: 'Nova', rhea: 'Rhea', 'new-york': 'New York' }
const STYLES = ['new-york', 'nova', 'rhea']
const order = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/docs-order.json'), 'utf8')) as Record<string, string[]>
const slug = (s: string) => s.replace(/\s+/g, '-')
/** shadcn's routes, said again here (not read from the generator): the pages a row's cell is on. A block is on every category it has (lib/blocks.ts), or on /blocks/ with none. */
const routes = (r: R): string[] =>
  r.kind === 'block' ? (r.categories?.length ? r.categories.map((c) => `blocks/${c}/`) : ['blocks/'])
  : r.section === 'components' ? [`docs/components/${r.page}/`]
  : r.section === 'ai-elements' ? [`docs/ai-elements/${r.page}/`]
  : r.section === 'other-docs' ? [`docs/${r.page}/`]
  : r.section === 'charts' ? [`charts/${slug(r.heading)}/`]
  : r.section === 'themes' ? ['themes/']
  : r.section === 'colors' ? ['colors/']
  : [`create/${r.page}/`]
const OWN = ['docs/', 'docs/installation/', 'docs/theming/', 'docs/dark-mode/']
const INDEXES = ['docs/components/', 'docs/ai-elements/', 'docs/changelog/', 'blocks/', 'charts/', 'examples/', 'create/']
const EXTRA = [...['dashboard', 'tasks', 'playground', 'authentication', 'rtl'].map((a) => `examples/${a}/`)]

/** Every page of the docs (not a frame, not an asset): its path with a trailing slash, '' for the overview. */
async function pagesOf(dir: string, rel = ''): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...(['view', 'assets'].includes(e.name) && !rel ? [] : await pagesOf(dir, r)))
    else if (e.name === 'index.html') out.push(rel ? `${rel}/` : '')
  }
  return out.sort()
}
const tallyOf = (list: R[]) => Object.fromEntries(STATUSES.map((s) => [s, list.filter((r) => key(r) === s).length])) as Record<string, number>

let dir = ''
let dist = ''
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-parity-'))
  execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), join(dir, 'site')], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } }) // throws on a non-zero exit
  dist = join(dir, 'site', 'dist')
}, { timeout: 600_000 })
after(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

test('parity site: the pages are shadcn\'s routes, every row has one cell on its page, the counts are names.json\'s', async () => {
  const expected = ['', ...new Set([...names.rows.flatMap(routes), ...names.blockCategories.map((c) => `blocks/${c.slug}/`), ...OWN, ...INDEXES, ...EXTRA])].sort()
  assert.deepEqual(await pagesOf(dist), expected)
  assert.deepEqual(names.nav.map((s) => s.title).slice(0, 7), ['Components', 'AI Elements', 'Blocks', 'Charts', 'Themes', 'Colors', 'Styles'], 'the sections are in the site\'s order')

  const seen = new Map<number, string[]>()
  for (const f of expected.filter((x) => x !== '')) {
    const html = await readFile(join(dist, f, 'index.html'), 'utf8')
    assert.match(html, /MIT/, `${f} has the MIT notice`)
    assert.ok(html.includes('Not affiliated with shadcn.'), `${f} says it is not affiliated`)
    assert.ok(!/[^\s]·/.test(html), `${f} has a "·" with no space before it: ${/.{20}[^\s]·.{10}/.exec(html)?.[0]}`)
    const mine = names.rows.filter((r) => routes(r).includes(f))
    // the header counts what is on the page
    const sum = /<p class=sum data-page="([^"]*)"([^>]*)>/.exec(html)
    if (OWN.includes(f)) assert.equal(sum, null)
    else {
      assert.ok(sum, `${f} has a count in its header`)
      if (!INDEXES.includes(f) && !EXTRA.includes(f)) for (const s of STATUSES) assert.equal(Number(new RegExp(`data-${s}="(\\d+)"`).exec(sum[2])?.[1]), tallyOf(mine)[s], `${f} header ${s}`)
    }
    for (const m of html.matchAll(/<article class=cell id="r(\d+)" data-row="(\d+)" data-status="([^"]+)"/g)) {
      const n = Number(m[2])
      assert.equal(m[1], m[2])
      assert.ok(!seen.get(n)?.includes(f), `row ${n} (${names.rows[n]?.shadcn}) is two cells on ${f}`)
      seen.set(n, [...(seen.get(n) ?? []), f])
      const r = names.rows[n]
      assert.equal(m[3], r.status, `row ${n} "${r.shadcn}" has another status in its cell`)
      assert.ok(routes(r).includes(f), `row ${n} "${r.shadcn}" is a cell on ${f}, not on ${routes(r).join(' or ')}`)
      const cell = html.slice(html.indexOf(m[0]), html.indexOf('</article>', html.indexOf(m[0])))
      // a built cell draws a frame; a missing one holds a placeholder and no frame
      if (r.status === 'have' && r.kind !== 'theme') assert.ok(cell.includes('<iframe data-src="'), `row ${n} "${r.shadcn}" is built and draws no frame`)
      if (r.status === 'missing') {
        assert.ok(cell.includes('class=ph') && !cell.includes('<iframe'), `row ${n} "${r.shadcn}" is not built and draws a frame`)
        assert.ok(cell.includes('Not built. '), `row ${n} "${r.shadcn}" does not say not built`)
        for (const id of r.needs ?? []) assert.ok(cell.includes(id), `row ${n} "${r.shadcn}" does not list ${id} under "uses:"`)
      }
      if (r.status === 'not-applicable' && r.kind !== 'palette') assert.ok(cell.includes('Nothing to draw. '), `row ${n} "${r.shadcn}" is not applicable and does not say nothing to draw`)
      if (r.kind === 'palette') assert.ok(cell.includes('<div class=pal>') && !cell.includes('<iframe'), `row ${n} "${r.shadcn}" is a palette and draws no swatches`)
      if (r.status === 'have') {
        const plain = cell.includes('<span class="tag have">built</span>')
        if (matches(r)) assert.ok(plain, `row ${n} "${r.shadcn}" matches the style shadcn shows and does not carry the plain "built" chip`)
        else {
          assert.ok(!plain, `row ${n} "${r.shadcn}" is built in another style and carries the plain "built" chip`)
          assert.ok(cell.includes(`built in ${r.builtIn!.map((x) => WORDS[x]).join(' / ')}</span>`), `row ${n} "${r.shadcn}" does not say which style the kit built it in`)
        }
      }
      if (r.style) assert.ok(cell.includes(`shadcn shows: ${WORDS[r.style]}</span>`), `row ${n} "${r.shadcn}" does not say which style shadcn shows it in`)
      if (r.status === 'partial' && cell.includes('<iframe')) {
        if (r.look) assert.ok(cell.includes('Nearest the kit has:'), `row ${n} "${r.shadcn}" names the look ${r.look}, so its caption says nearest`)
        else assert.ok(/Shown: <code>[^<]+<\/code> in its default look/.test(cell) && !cell.includes('Nearest'), `row ${n} "${r.shadcn}" names no look, so its caption says "in its default look", not nearest`)
      }
      if (r.kitId === null && r.kind !== 'palette') { // a palette has swatches, not a placeholder
        assert.ok(cell.includes('class=ph') && !cell.includes('<iframe'), `row ${n} "${r.shadcn}" has no kitId and draws a frame`)
        assert.ok(!r.needs?.length || cell.includes('uses: '), `row ${n} "${r.shadcn}" has needs and no "uses:" line`)
      }
      if (r.status === 'partial' && cell.includes('class=ph')) {
        for (const id of r.needs ?? []) assert.equal(cell.split(`<code>${id}</code>`).length - 1, 1, `row ${n} "${r.shadcn}" names ${id} more than once in its placeholder`)
        if (r.needs?.length) assert.ok(cell.includes('the kit has every block this uses, not this arrangement.'), `row ${n} "${r.shadcn}" is a part placeholder with needs and not the wording for that`)
      }
      if (r.status === 'have' && r.kind === 'component') assert.match(cell, /Drawn as its first example, <code>[^<]+<\/code>/, `row ${n} "${r.shadcn}" is a page drawn from its first example and does not say so`)
      // a frame is /view/<style>/<name>/, in the style shadcn shows the row in
      for (const src of cell.matchAll(/data-src="((?:\.\.\/)*)view\/([^/"]+)\/([^/"]+)\/"/g)) {
        assert.equal(src[1], '../'.repeat(f.split('/').filter(Boolean).length), `the frame of row ${n} is not relative to its page`)
        assert.equal(src[2], r.style ?? 'new-york', `the frame of row ${n} "${r.shadcn}" is not in the style shadcn shows it in`)
        assert.ok(existsSync(join(dist, 'view', src[2], src[3], 'index.html')), `the frame ${src[2]}/${src[3]} of row ${n} was not built`)
        assert.ok(cell.includes(`data-frame="${src[3]}"`) && cell.includes(`data-shows="${src[2]}"`), `the cell of row ${n} does not name its frame for the picker`)
      }
    }
  }
  assert.equal(seen.size, names.rows.length, 'every row has a cell')
  for (const [n, fs] of seen) assert.deepEqual([...fs].sort(), [...routes(names.rows[n])].sort(), `row ${n} "${names.rows[names.rows[n] ? n : 0].shadcn}" is not a cell on each of its pages`)
  for (let i = 0; i < names.rows.length; i++) assert.ok(seen.has(i), `row ${i} ("${names.rows[i].shadcn}") has no cell`)

  // /colors is built from the map's palette rows: one cell each, in shadcn's order, every swatch in its own colour with its class and hex (the data of scripts/parity/tailwind-colors.json)
  const colors = await readFile(join(dist, 'colors/index.html'), 'utf8')
  const palettes = names.rows.filter((r) => r.section === 'colors')
  assert.equal(palettes.length, 26)
  assert.equal(colors.match(/<article class=cell id="r\d+"/g)?.length, palettes.length, '/colors has a cell per palette row')
  assert.ok(!colors.includes('data-extra='), '/colors has no cell of its own that is not a row')
  const tw: { palettes: { name: string; swatches: { id: string; className: string; hex: string; oklch: string }[] }[] } = JSON.parse(readFileSync(join(import.meta.dirname, '../../../scripts/parity/tailwind-colors.json'), 'utf8'))
  assert.deepEqual(palettes.map((r) => r.shadcn), tw.palettes.map((p) => p.name), 'the palette rows are in the order of the data')
  for (const p of tw.palettes) {
    const cell = colors.slice(colors.indexOf(`<h3>${p.name}</h3>`), colors.indexOf('</article>', colors.indexOf(`<h3>${p.name}</h3>`)))
    assert.deepEqual([...cell.matchAll(/data-swatch="([^"]+)"/g)].map((m) => m[1]), p.swatches.map((s) => s.id), `${p.name} swatches`)
    for (const s of p.swatches) assert.ok(cell.includes(`<figure data-swatch="${s.id}"><div class=chip style="background:${s.oklch}"></div><figcaption><span>${s.className}</span><span>${s.hex}</span></figcaption></figure>`), `${s.id} is drawn in its colour with its class and hex`)
  }
  for (const a of ['dashboard', 'tasks', 'playground', 'authentication', 'rtl']) assert.ok((await readFile(join(dist, `examples/${a}/index.html`), 'utf8')).includes(`data-extra="${a}" data-status="missing"`), `/examples/${a} is a not-built cell`)

  // the overview: the totals, and each section's counts, are the map's
  const index = await readFile(join(dist, 'index.html'), 'utf8')
  assert.ok(!/[^\s]·/.test(index), `index.html has a "·" with no space before it: ${/.{20}[^\s]·.{10}/.exec(index)?.[0]}`)
  assert.ok(/MIT/.test(index) && index.includes('Not affiliated with shadcn.'), 'index.html has the MIT notice and says it is not affiliated')
  for (const s of STATUSES) assert.equal(Number(new RegExp(`data-total="${s}">(\\d+)<`).exec(index)?.[1]), names.rows.filter((r) => key(r) === s).length, `index.html total ${s}`)
  assert.equal(names.rows.filter((r) => key(r) === 'have' || key(r) === 'have-other').length, names.counts.byStatus.have, 'the two built tallies add up to the map\'s have')
  assert.ok(/counted as built only when the kit draws them in the style shadcn shows/.test(index), 'index.html says built means the style shadcn shows')
  assert.equal(Number(/data-total="all">(\d+)</.exec(index)?.[1]), names.rows.length)
  const sections = [...index.matchAll(/<small class=sum data-section="([^"]+)" ([^>]*)>/g)]
  const bySection: Record<string, (r: R) => boolean> = { components: (r) => r.section === 'components', 'ai-elements': (r) => r.section === 'ai-elements', 'other-docs': (r) => r.section === 'other-docs', blocks: (r) => r.section === 'blocks', charts: (r) => r.section === 'charts', themes: (r) => r.section === 'themes', colors: (r) => r.section === 'colors', examples: () => false, create: (r) => r.section === 'styles' }
  assert.deepEqual(sections.map((m) => m[1]), Object.keys(bySection), 'the overview lists the sections in the sidebar\'s order')
  for (const m of sections) for (const s of STATUSES) assert.equal(Number(new RegExp(`data-${s}="(\\d+)"`).exec(m[2])?.[1]), tallyOf(names.rows.filter(bySection[m[1]]))[s], `index.html ${m[1]} ${s}`)
})

test('parity site: a frame opens light whatever the reader\'s scheme, and holds the dark-only rules the Mode switch needs', async () => {
  const frames = (await Promise.all(STYLES.map(async (st) => (await readdir(join(dist, 'view', st))).map((n) => join(dist, 'view', st, n, 'index.html'))))).flat()
  for (const f of frames) assert.ok((await readFile(f, 'utf8')).includes('class="s-site s-scheme-light'), `${f} does not open light`)
  // the shimmer's brighter band is the rule core leaves out of a page compiled light only
  for (const st of STYLES) assert.match(await readFile(join(dist, 'view', st, 'tool-states', 'index.html'), 'utf8'), /:where\(\.s-site\.s-scheme-dark\) \.[\w-]+\{background-image/)
})

test('parity site: the trace Status frame has shadcn\'s four lines, not one line four times', async () => {
  const html = await readFile(join(dist, 'view/rhea/trace-status/index.html'), 'utf8')
  for (const title of ['Searched for minimumReleaseAge', 'Running pnpm build', 'Failed to run pnpm lint', 'Run pnpm test']) assert.ok(html.includes(title), `no line "${title}"`)
})

test('parity site: the sidebar is the one docs-sidebar.tsx draws, in meta.json\'s order; the other pages stay reachable', async () => {
  const html = await readFile(join(dist, 'docs/components/button/index.html'), 'utf8')
  const groups = [...html.matchAll(/<ul data-group="([^"]+)">(.*?)<\/ul>(?=<h2>|<\/nav>)/gs)].map((m) => ({ id: m[1], hrefs: [...m[2].matchAll(/href="((?:\.\.\/)*)([^"]+)"/g)].map((h) => h[2]) }))
  // a Sections group, then the folders of the root meta.json in its order; the excluded folders (installation, dark-mode, changelog, rtl) and the gallery routes are not in it
  const FOLDERS: Record<string, string> = { components: 'components', 'ai-elements': 'ai-elements', '(root)': 'get-started', react: 'react', helpers: 'helpers', forms: 'forms', utils: 'utils' }
  assert.deepEqual(order.groups.filter((g) => ['changelog', 'installation', 'dark-mode', 'rtl', 'registry'].includes(g)), ['changelog', 'installation', 'dark-mode', 'rtl', 'registry'], 'docs-order.json holds the whole root meta.json')
  assert.deepEqual(groups.map((g) => g.id), ['sections', ...order.groups.filter((g) => FOLDERS[g]).map((g) => FOLDERS[g])])
  const hrefs = (id: string) => groups.find((g) => g.id === id)!.hrefs
  assert.deepEqual(hrefs('sections'), ['docs/', 'docs/components/', 'docs/ai-elements/', 'docs/installation/', 'docs/theming/', 'docs/changelog/'])
  assert.deepEqual(hrefs('components'), order.components.map((c) => `docs/components/${c}/`), 'Base lists no sonner: its page redirects to toast')
  assert.ok(!hrefs('components').includes('docs/components/sonner/'))
  assert.deepEqual(hrefs('ai-elements'), order['ai-elements'].map((c) => `docs/ai-elements/${c}/`))
  assert.deepEqual(hrefs('get-started'), ['docs/installation/', 'docs/theming/', 'docs/dark-mode/'])
  // a folder lists the pages meta.json names first, in its order, then the others by name
  for (const f of ['forms', 'helpers', 'utils', 'react']) {
    const listed = order[f].filter((p) => p !== 'index')
    const got = hrefs(f).map((h) => h.slice(`docs/${f}/`.length, -1))
    assert.deepEqual(got.slice(0, listed.filter((p) => got.includes(p)).length), listed.filter((p) => got.includes(p)), `the ${f} pages come in meta.json's order`)
  }
  // Base is the reference: the page list is nav's (every component page, sonner included) in Base order, sonner off the sidebar
  assert.deepEqual(names.nav[0].pages.map((p) => p.slug).filter((x) => x !== 'sonner'), order.components)
  assert.ok(!all(groups).some((h) => h.startsWith('blocks/') || h.startsWith('charts/') || h.startsWith('examples/') || h.startsWith('create/') || h === 'themes/' || h === 'colors/'), 'a gallery route is in the docs sidebar')
  // docs pages share one sidebar; a gallery page has none, only its own nav
  assert.equal((await readFile(join(dist, 'docs/theming/index.html'), 'utf8')).match(/<ul data-group="components">.*?<\/ul>/s)?.[0].replace(/(\.\.\/)+| aria-current=page/g, ''), html.match(/<ul data-group="components">.*?<\/ul>/s)?.[0].replace(/(\.\.\/)+| aria-current=page/g, ''))
  const blocks = await readFile(join(dist, 'blocks/sidebar/index.html'), 'utf8')
  assert.ok(!blocks.includes('data-group=') && blocks.includes('<nav class=subnav'), 'a blocks page has the docs sidebar or no nav of its own')
  assert.ok(!blocks.includes('href="../dashboard/"') && !blocks.includes('href="../authentication/"'), 'shadcn\'s blocks nav leaves out the hidden categories')

  // every page is reachable: some page links to it
  const linked = new Set<string>()
  for (const p of await pagesOf(dist)) {
    const page = await readFile(join(dist, p, 'index.html'), 'utf8')
    for (const m of page.matchAll(/href="([^"#]+)(?:#[^"]*)?"/g)) if (!/^(https?:|mailto:)/.test(m[1])) linked.add(posix.normalize(posix.join(p, m[1])).replace(/index\.html$/, '').replace(/^\.$/, ''))
  }
  for (const p of await pagesOf(dist)) if (p !== '') assert.ok(linked.has(p), `${p} is not linked from any page`)
  // docs-order.json is shadcn's meta.json: checked against the checkout when SHADCN_DOCS (apps/v4/content/docs) is set
  if (process.env.SHADCN_DOCS) {
    const meta = (p: string) => (JSON.parse(readFileSync(join(process.env.SHADCN_DOCS!, p, 'meta.json'), 'utf8')) as { pages: string[] }).pages
    assert.deepEqual(order.components, meta('components/base').filter((p) => p !== 'form'))
    assert.deepEqual(order['ai-elements'], meta('ai-elements/base'))
    assert.deepEqual(order.groups, meta('.'))
    assert.deepEqual(order.rootPages, meta('(root)'))
    for (const f of ['changelog', 'forms', 'helpers', 'utils', 'react', 'dark-mode', 'rtl']) assert.deepEqual(order[f], meta(f))
  }
})
const all = (groups: { hrefs: string[] }[]) => groups.flatMap((g) => g.hrefs)

test('parity site: a block is under every category it has, the categories are shadcn\'s, the previews of the base registries are on /blocks/', async () => {
  assert.deepEqual(names.blockCategories.map((c) => c.slug), ['sidebar', 'dashboard', 'authentication', 'login', 'signup'])
  const cells = async (path: string) => [...(await readFile(join(dist, path, 'index.html'), 'utf8')).matchAll(/<article class=cell id="r\d+" data-row="(\d+)"/g)].map((m) => names.rows[Number(m[1])].shadcn)
  assert.equal((await cells('blocks/dashboard/')).length, 17, 'dashboard-01 and the 16 sidebar blocks')
  assert.ok((await cells('blocks/dashboard/')).includes('sidebar-07') && (await cells('blocks/sidebar/')).includes('sidebar-07'))
  assert.equal((await cells('blocks/authentication/')).length, 10)
  assert.deepEqual([await cells('blocks/login/').then((x) => x.length), await cells('blocks/signup/').then((x) => x.length), await cells('blocks/sidebar/').then((x) => x.length)], [5, 5, 16])
  assert.ok(!existsSync(join(dist, 'blocks/base-only')), 'there is a base-only category')
  const index = await readFile(join(dist, 'blocks/index.html'), 'utf8')
  assert.equal((await cells('blocks/')).length, 9)
  assert.equal(index.match(/data-status="not-applicable"/g)?.length, 9, 'the nine previews are not applicable cells on /blocks/')
  for (const f of ['dashboard-01', 'sidebar-07', 'sidebar-03', 'login-03', 'login-04']) assert.ok(index.includes(`>${f}</a>`), `${f} is featured`)
})

test('parity site: the Installation page teaches only what core accepts today, and the notices are served and linked', async () => {
  const inst = await readFile(join(dist, 'docs/installation/index.html'), 'utf8')
  assert.ok(inst.includes('{ "plugins": ["@culmjs/ui-shadcn"] }'))
  assert.ok(!/ui-shadcn\/(nova|rhea)/.test(inst), 'the Installation page shows a plug-in name core refuses')
  assert.ok(inst.includes('Nova and Rhea need a core change (tracked).'))
  assert.ok(inst.includes('href="../../THIRD_PARTY_NOTICES.txt"'))
  assert.match(await readFile(join(dist, 'THIRD_PARTY_NOTICES.txt'), 'utf8'), /MIT/)
  assert.ok((await readFile(join(dist, 'examples/rtl/index.html'), 'utf8')).includes('<h1>RTL</h1>'), 'RTL is written RTL')
  assert.ok((await readFile(join(dist, 'docs/utils/shimmer/index.html'), 'utf8')).includes('<h1>Shimmer</h1>'))
})

test('parity site: every frame of a built row is built in all three styles, and the picker lists the styles and every Look', async () => {
  const built = new Set(names.rows.filter((r) => r.status === 'have' && r.kind !== 'theme').map((r) => (r.kind === 'component' ? names.rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0].shadcn : r.shadcn)))
  for (const style of STYLES) for (const name of built) {
    const html = await readFile(join(dist, 'view', style, name, 'index.html'), 'utf8').catch(() => assert.fail(`/view/${style}/${name}/ was not built`))
    assert.ok(html.includes('<main'), `/view/${style}/${name}/ is not a Culm page`)
  }
  // the style is in the markup: a Nova button is shorter than a New York one
  const height = async (style: string) => Number([...(await readFile(join(dist, 'view', style, 'button-default/index.html'), 'utf8')).matchAll(/(?<![-\w])height:(\d+)px/g)].map((m) => Number(m[1])).find((n) => n > 20 && n < 60))
  assert.notEqual(await readFile(join(dist, 'view/nova/button-default/index.html'), 'utf8'), await readFile(join(dist, 'view/new-york/button-default/index.html'), 'utf8'), 'the Nova frame is the New York one')
  assert.ok((await height('nova')) < (await height('new-york')), 'a Nova button is not shorter than a New York one')

  // a frame says which styles it really draws in: the styles the map lists for its block (builtIn)
  const buttonPage = await readFile(join(dist, 'docs/components/button/index.html'), 'utf8')
  assert.ok(/data-frame="button-default"[^>]*data-drawn="new-york nova rhea"/.test(buttonPage))
  let frames = 0
  for (const r of names.rows.filter((x) => x.kind === 'preview' && x.section === 'components' && x.status === 'have')) {
    const drawn = new RegExp(`data-frame="${r.shadcn}"[^>]*data-drawn="([^"]*)"`).exec(await readFile(join(dist, 'docs/components', r.page, 'index.html'), 'utf8'))?.[1]
    assert.deepEqual(drawn?.split(' ').sort(), [...(r.builtIn ?? [])].sort(), `${r.page} ${r.shadcn}`)
    frames++
  }
  assert.ok(frames > 50, `${frames} frames`)
  const html = buttonPage
  const options = (id: string) => [...(new RegExp(`<select id=${id}>(.*?)</select>`, 's').exec(html)?.[1] ?? '').matchAll(/<option value="?([^">]+)"?>/g)].map((m) => m[1])
  assert.deepEqual(options('pick-style'), ['shows', ...STYLES])
  assert.deepEqual(options('pick-theme'), (ui.looks ?? []).map((l) => l.id))
  assert.ok((ui.looks ?? []).length >= 5)
  const themes = JSON.parse(/<script type="application\/json" id=themes>(.*?)<\/script>/s.exec(html)![1]) as Record<string, { light: Record<string, string>; dark: Record<string, string> }>
  assert.deepEqual(Object.keys(themes), (ui.looks ?? []).map((l) => l.id))
  for (const l of ui.looks ?? []) assert.equal(themes[l.id].light['--s-c-shadcn-primary'], l.styles?.colors?.find((c) => c.id === 'shadcn-primary')?.value)
  assert.ok(options('pick-scheme').join() === 'light,dark')
})

test('parity site: refuses an out folder that is not empty and has no marker, and leaves it as it was', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-parity-keep-'))
  try {
    execFileSync('node', ['-e', `require('fs').writeFileSync(${JSON.stringify(join(dir, 'mine.txt'))}, 'keep me')`])
    assert.throws(() => execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), dir], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } }), (e: { status: number; stderr: Buffer }) => e.status !== 0 && /refusing to delete/.test(String(e.stderr)))
    assert.equal(await readFile(join(dir, 'mine.txt'), 'utf8'), 'keep me')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('parity site: a built example is data, so two entries that differ only in their options do not share a frame', () => {
  const functions: string[] = []
  JSON.stringify(HAVE, (k, v) => (typeof v === 'function' && functions.push(k), v))
  assert.deepEqual(functions, [], 'an entry of scripts/parity-have.mts holds a function; the frame key could not see what it does')
  assert.ok(JSON.stringify(HAVE['native-select-demo']).includes('In Progress'), 'the options of a native select are in the entry')
})

// An entry of HAVE can name any registered block, so a wrong arrangement would still build. Every block an entry draws must be the row's own kitId or one its `settings` sentence names (the sentences name each `shadcn.x` they use).
test('parity site: every block of a built example is its row\'s kitId or is named in its settings sentence', () => {
  const blocksOf = (p: unknown): string[] => (p && typeof p === 'object' && 'block' in p ? [(p as { block: string }).block] : p && typeof p === 'object' && 'parts' in p ? (p as { parts: unknown[] }).parts.flatMap(blocksOf) : [])
  const full = names.rows as (R & { settings: string | null })[]
  let checked = 0
  for (const r of full.filter((x) => x.status === 'have' && x.kind === 'preview')) {
    for (const id of new Set(blocksOf(HAVE[r.shadcn]))) {
      assert.ok(id === r.kitId || (r.settings ?? '').includes(id), `"${r.shadcn}" draws ${id}, which is neither its kitId (${r.kitId}) nor named in its settings sentence`)
      checked++
    }
  }
  assert.ok(checked > 50, 'the guard looked at the blocks of the built examples')
})

// Each frame's box is its preview's in shadcn's docs. The values below are read from the pinned source, not from the build: component-preview-tabs.tsx (`flex h-72 w-full justify-center p-10`, align "center") and the named mdx tag.
const PREVIEWS = [
  // [example, its mdx page, the tag's own attributes, min-height, justify-content, child cap]
  ['tooltip-demo', 'components/base/tooltip', [], 288, 'center', undefined],
  ['accordion-demo', 'components/base/accordion', ['align="start"', 'previewClassName="*:data-[slot=accordion]:max-w-sm h-[300px]"'], 300, 'flex-start', 384],
  ['code-block-basic', 'components/base/code-block', ['previewClassName="h-auto"'], 0, 'center', undefined],
  ['input-demo', 'components/base/input', ['previewClassName="*:max-w-xs"'], 288, 'center', 320],
] as const

test('parity site: a frame has its preview\'s box from shadcn\'s docs; a chart or a whole screen has none', async () => {
  for (const [name, , , height, justify, cap] of PREVIEWS) {
    const html = await readFile(join(dist, 'view/new-york', name, 'index.html'), 'utf8')
    const css = /<style data-box>(.*?)<\/style>/.exec(html)?.[1] ?? assert.fail(`${name} has no box: its block is at the top left`)
    assert.ok(css.includes(`main>div[class]{min-height:${height}px;padding-top:40px;padding-bottom:40px;justify-content:${justify}}`), `${name}: ${css}`)
    assert.equal(/max-width:(\d+)px/.exec(css)?.[1], cap && String(cap), `${name}: its child cap`)
    // a capped part is a box that CSS centres; the others fill the width, and the frame's script centres what they draw
    assert.ok(cap ? css.includes('align-self:center;width:100%') : html.includes('<script data-box>'), `${name} is not centred across`)
  }
  for (const name of ['login-01', 'sidebar-07', 'chart-area-default']) assert.ok(!(await readFile(join(dist, 'view/new-york', name, 'index.html'), 'utf8')).includes('data-box'), `${name} is not a preview and keeps its form`)
})

test('parity site: the box\'s classes are read as Tailwind reads them in a wide window, and a class it does not know stops the build', () => {
  assert.equal(boxOf({ previewClassName: 'h-96 md:h-80' }).height, 320)
  assert.equal(boxOf({ previewClassName: 'min-h-[520px] p-4 sm:p-8', align: 'end' }).height, 520)
  assert.deepEqual(boxOf({ previewClassName: 'h-auto sm:pt-16 sm:pb-8 p-4' }), { height: 0, top: 64, bottom: 32, justify: 'center' })
  assert.equal(boxOf({ previewClassName: 'items-start h-auto' }).justify, 'flex-start')
  assert.throws(() => boxOf({ previewClassName: 'w-full' }), /does not know "w-full"/)
})

// with SHADCN_SRC set, the literals above are checked against the checkout itself
test('parity site: the pinned source still says what these boxes are tested against', { skip: !process.env.SHADCN_SRC }, () => {
  const show = (p: string) => execFileSync('git', ['-C', process.env.SHADCN_SRC!, 'cat-file', '-p', `HEAD:apps/v4/${p}`], { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })
  const tabs = show('components/component-preview-tabs.tsx')
  assert.ok(tabs.includes('preview relative flex h-72 w-full justify-center p-10 data-[align=center]:items-center') && tabs.includes('align = "center"'))
  for (const [name, page, attrs] of PREVIEWS) {
    const tag = [...show(`content/docs/${page}.mdx`).matchAll(/<ComponentPreview\b[^>]*?\/>/g)].map((m) => m[0]).find((t) => t.includes(`name="${name}"`)) ?? assert.fail(`${page} has no ${name}`)
    assert.deepEqual([...tag.matchAll(/(?:align|previewClassName)="[^"]*"/g)].map((m) => m[0]).sort(), [...attrs].sort(), name)
  }
})
