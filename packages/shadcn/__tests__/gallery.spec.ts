import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ui from '../src/index.ts'
import { CULM, everyComposition } from './fixture.ts'

const SCRIPT = join(import.meta.dirname, '../../../scripts/gallery.mts')
const ALL = join(import.meta.dirname, '../../../scripts/gallery-all.sh')
const ROOT = join(import.meta.dirname, '../../..')

type N = { id?: string; props?: { runs?: { text: string }[] }; children?: N[] }
const nodes = (n: N, out: N[] = []): N[] => (out.push(n), (n.children ?? []).forEach((c) => nodes(c, out)), out)

test('gallery: every block has a page, every composition a labelled cell, the site builds', { timeout: 600_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-gallery-'))
  const site = join(dir, 'site')
  try {
    execFileSync('node', ['--import', 'tsx', SCRIPT, site], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } })
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' }) // throws on a non-zero exit

    const pages: string[] = JSON.parse(await readFile(join(site, 'site.json'), 'utf8')).pages
    const trees: N[] = await Promise.all(pages.map(async (p) => JSON.parse(await readFile(join(site, 'pages', p), 'utf8')).root))
    const all = trees.flatMap((t) => nodes(t))
    const home = JSON.stringify(trees[0])

    // one page per block, each linked from home
    for (const b of ui.blocks ?? []) {
      const short = b.id.replace('shadcn.', '')
      assert.ok(pages.includes(`${short}.json`), `a page for ${b.id}`)
      assert.ok(home.includes(`"page":"/${short}"`), `home links ${b.id}`)
    }
    // one labelled cell per composition (extra sample cells are allowed)
    const byId = new Map(all.map((n) => [n.id, n]))
    for (const c of everyComposition()) {
      const cell = byId.get(`w${c.id}`)
      assert.ok(cell, `a cell for ${c.id} (${c.block} ${c.look})`)
      assert.ok(cell.children?.[0]?.props?.runs?.[0]?.text.startsWith(c.look as string), `the cell for ${c.id} is labelled with its look`)
    }
    // every other cell is labelled as a sample, and there is at least one
    const own = new Set(everyComposition().map((c) => `w${c.id}`))
    const extra = all.filter((n) => n.id?.startsWith('w') && !own.has(n.id))
    assert.ok(extra.length > 0, 'the gallery has sample cells')
    for (const n of extra) assert.ok(n.children?.[0]?.props?.runs?.[0]?.text.startsWith('sample:'), `the extra cell ${n.id} is labelled as a sample`)
    // the built site has an html file per page
    for (const p of pages.slice(1)) assert.ok(existsSync(join(site, 'dist', p.replace('.json', ''), 'index.html')), `${p} is built`)
    // the overlays and the disclosure are also drawn open: a collapsible of each look, a dialog, and an alert dialog with each variant setting
    const opens = extra.map((n) => n.children![0].props!.runs![0].text).filter((t) => t.startsWith('sample: open'))
    for (const want of ['sample: open (default)', 'sample: open (still)', 'sample: open, actionVariant=destructive', 'sample: open, cancelVariant=secondary'])
      assert.ok(opens.some((t) => t.startsWith(want)), `an open cell: ${want}`)
    assert.ok(opens.filter((t) => t.includes('opened by the gallery')).length >= 4, 'the dialogs say the gallery opened them')
    // all.html: one iframe per built page, each src there
    execFileSync('bash', [ALL, site], { stdio: 'pipe' })
    const srcs = [...(await readFile(join(site, 'dist/all.html'), 'utf8')).matchAll(/<iframe src="([^"]+)"/g)].map((m) => m[1])
    assert.deepEqual(srcs.sort(), pages.slice(1).map((p) => `${p.replace('.json', '')}/index.html`).sort())
    for (const src of srcs) assert.ok(existsSync(join(site, 'dist', src)), `${src} exists`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
