// The parity site (scripts/parity-site.mts): shadcn's routes; every row of parity/names.json has one cell on its page; the sidebar is shadcn's order; every built example has a frame in each style; the counts are the map's.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HAVE } from '../../../scripts/parity-have.mts'
import ui from '../src/index.ts'

const ROOT = join(import.meta.dirname, '../../..')
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as {
  counts: { byStatus: Record<string, number> }
  nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]
  rows: { shadcn: string; kind: string; section: string; page: string; heading: string; order: number; status: string; kitId: string | null; look: string | null; needs?: string[]; style: string | null; builtIn?: string[] }[]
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
/** shadcn's routes, said again here (not read from the generator): the page a row's cell is on. */
const route = (r: R) =>
  r.section === 'components' ? `docs/components/${r.page}/`
  : r.section === 'ai-elements' ? `docs/ai-elements/${r.page}/`
  : r.section === 'other-docs' ? `docs/${r.page}/`
  : r.section === 'blocks' ? `blocks/${slug(r.heading)}/`
  : r.section === 'charts' ? `charts/${slug(r.heading)}/`
  : r.section === 'themes' ? 'themes/'
  : `create/${r.page}/`
const OWN = ['docs/', 'docs/installation/', 'docs/theming/', 'docs/dark-mode/']
const INDEXES = ['docs/components/', 'docs/ai-elements/', 'blocks/', 'charts/', 'examples/', 'create/']
const EXTRA = ['colors/', ...['dashboard', 'tasks', 'playground', 'authentication', 'rtl'].map((a) => `examples/${a}/`)]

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
  const expected = ['', ...new Set([...names.rows.map(route), ...OWN, ...INDEXES, ...EXTRA])].sort()
  assert.deepEqual(await pagesOf(dist), expected)

  const seen = new Map<number, string>()
  for (const f of expected.filter((x) => x !== '')) {
    const html = await readFile(join(dist, f, 'index.html'), 'utf8')
    assert.match(html, /MIT/, `${f} has the MIT notice`)
    assert.ok(html.includes('Not affiliated with shadcn.'), `${f} says it is not affiliated`)
    assert.ok(!/[^\s]·/.test(html), `${f} has a "·" with no space before it: ${/.{20}[^\s]·.{10}/.exec(html)?.[0]}`)
    const mine = names.rows.filter((r) => route(r) === f)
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
      assert.ok(!seen.has(n), `row ${n} (${names.rows[n]?.shadcn}) is a cell on both ${seen.get(n)} and ${f}`)
      seen.set(n, f)
      const r = names.rows[n]
      assert.equal(m[3], r.status, `row ${n} "${r.shadcn}" has another status in its cell`)
      assert.equal(f, route(r), `row ${n} "${r.shadcn}" is a cell on ${f}, not on ${route(r)}`)
      const cell = html.slice(html.indexOf(m[0]), html.indexOf('</article>', html.indexOf(m[0])))
      // a built cell draws a frame; a missing one holds a placeholder and no frame
      if (r.status === 'have') assert.ok(cell.includes('<iframe data-src="'), `row ${n} "${r.shadcn}" is built and draws no frame`)
      if (r.status === 'missing') {
        assert.ok(cell.includes('class=ph') && !cell.includes('<iframe'), `row ${n} "${r.shadcn}" is not built and draws a frame`)
        assert.ok(cell.includes('Not built. '), `row ${n} "${r.shadcn}" does not say not built`)
        for (const id of r.needs ?? []) assert.ok(cell.includes(id), `row ${n} "${r.shadcn}" does not list ${id} under "uses:"`)
      }
      if (r.status === 'not-applicable') assert.ok(cell.includes('Nothing to draw. '), `row ${n} "${r.shadcn}" is not applicable and does not say nothing to draw`)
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
      if (r.kitId === null) {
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
  for (let i = 0; i < names.rows.length; i++) assert.ok(seen.has(i), `row ${i} ("${names.rows[i].shadcn}") has no cell`)

  // the pages shadcn's site has that names.json has no rows for are cells that say not built
  const colors = await readFile(join(dist, 'colors/index.html'), 'utf8')
  assert.equal(colors.match(/<article class=cell data-extra=/g)?.length, 26, '/colors has the 26 Tailwind palettes')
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
  const bySection: Record<string, (r: R) => boolean> = { components: (r) => r.section === 'components', 'ai-elements': (r) => r.section === 'ai-elements', 'other-docs': (r) => r.section === 'other-docs', blocks: (r) => r.section === 'blocks', charts: (r) => r.section === 'charts', themes: (r) => r.section === 'themes', colors: () => false, examples: () => false, create: (r) => r.section === 'styles' }
  assert.deepEqual(sections.map((m) => m[1]), Object.keys(bySection), 'the overview lists the sections in the sidebar\'s order')
  for (const m of sections) for (const s of STATUSES) assert.equal(Number(new RegExp(`data-${s}="(\\d+)"`).exec(m[2])?.[1]), tallyOf(names.rows.filter(bySection[m[1]]))[s], `index.html ${m[1]} ${s}`)
})

test('parity site: the sidebar lists shadcn\'s pages in shadcn\'s order (meta.json), and every page is in it', async () => {
  const html = await readFile(join(dist, 'docs/components/button/index.html'), 'utf8')
  const groups = [...html.matchAll(/<ul data-group="([^"]+)">(.*?)<\/ul>(?=<h2>|<\/nav>)/gs)].map((m) => ({ id: m[1], hrefs: [...m[2].matchAll(/href="((?:\.\.\/)*)([^"]+)"/g)].map((h) => h[2]) }))
  const ids = groups.map((g) => g.id)
  assert.deepEqual(ids.slice(0, 3), ['get-started', 'components', 'ai-elements'])
  // the folders after them are in meta.json's order
  const folders = order.groups.filter((g) => ['changelog', 'react', 'helpers', 'forms', 'dark-mode', 'utils'].includes(g))
  assert.deepEqual(ids.slice(3, 3 + folders.length), folders)
  assert.deepEqual(ids.slice(3 + folders.length), ['blocks', 'charts', 'themes', 'examples', 'create'])
  const hrefs = (id: string) => groups.find((g) => g.id === id)!.hrefs
  assert.deepEqual(hrefs('components').filter((h) => h !== 'docs/components/'), order.components.map((c) => `docs/components/${c}/`))
  assert.deepEqual(hrefs('components')[0], 'docs/components/')
  assert.deepEqual(hrefs('ai-elements').filter((h) => h !== 'docs/ai-elements/'), order['ai-elements'].map((c) => `docs/ai-elements/${c}/`))
  // a folder lists the pages meta.json names first, in its order, then the others by name
  for (const f of ['forms', 'helpers', 'utils']) {
    const listed = order[f].filter((p) => p !== 'index')
    const got = hrefs(f).map((h) => h.slice(`docs/${f}/`.length, -1))
    assert.deepEqual(got.slice(0, listed.length), listed.filter((p) => got.includes(p)), `the ${f} pages come in meta.json's order`)
  }
  // the order of the components is also names.json's nav
  assert.deepEqual(order.components, names.nav[0].pages.map((p) => p.slug))
  // every page is linked from the sidebar, once
  const all = groups.flatMap((g) => g.hrefs)
  assert.equal(new Set(all).size, all.length, 'a page is in the sidebar twice')
  const pages = (await pagesOf(dist)).filter((p) => p !== '' && !EXTRA.includes(p) || p === 'colors/')
  for (const p of pages) assert.ok(all.includes(p), `${p} is not in the sidebar`)
  // the same sidebar on every page
  assert.equal((await readFile(join(dist, 'blocks/index.html'), 'utf8')).match(/<ul data-group="components">.*?<\/ul>/s)?.[0].replace(/(\.\.\/)+| aria-current=page/g, ''), html.match(/<ul data-group="components">.*?<\/ul>/s)?.[0].replace(/(\.\.\/)+| aria-current=page/g, ''))
  // docs-order.json is shadcn's meta.json: checked against the checkout when SHADCN_DOCS (apps/v4/content/docs) is set
  if (process.env.SHADCN_DOCS) {
    const meta = (p: string) => (JSON.parse(readFileSync(join(process.env.SHADCN_DOCS!, p, 'meta.json'), 'utf8')) as { pages: string[] }).pages
    assert.deepEqual(order.components, meta('components/radix').filter((p) => p !== 'form'))
    assert.deepEqual(order['ai-elements'], meta('ai-elements/radix'))
    assert.deepEqual(order.groups, meta('.').filter((p) => p !== '(root)'))
    for (const f of ['forms', 'helpers', 'utils', 'react', 'dark-mode']) assert.deepEqual(order[f], meta(f))
  }
})

test('parity site: every frame of a built row is built in all three styles, and the picker lists the styles and every Look', async () => {
  const built = new Set(names.rows.filter((r) => r.status === 'have').map((r) => (r.kind === 'component' ? names.rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0].shadcn : r.shadcn)))
  for (const style of STYLES) for (const name of built) {
    const html = await readFile(join(dist, 'view', style, name, 'index.html'), 'utf8').catch(() => assert.fail(`/view/${style}/${name}/ was not built`))
    assert.ok(html.includes('<main'), `/view/${style}/${name}/ is not a Culm page`)
  }
  // the style is in the markup: a Nova button is shorter than a New York one
  const height = async (style: string) => Number([...(await readFile(join(dist, 'view', style, 'button-default/index.html'), 'utf8')).matchAll(/(?<![-\w])height:(\d+)px/g)].map((m) => Number(m[1])).find((n) => n > 20 && n < 60))
  assert.notEqual(await readFile(join(dist, 'view/nova/button-default/index.html'), 'utf8'), await readFile(join(dist, 'view/new-york/button-default/index.html'), 'utf8'), 'the Nova frame is the New York one')
  assert.ok((await height('nova')) < (await height('new-york')), 'a Nova button is not shorter than a New York one')

  const html = await readFile(join(dist, 'docs/components/button/index.html'), 'utf8')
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
