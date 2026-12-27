import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ui from '../src/index.ts'
import { CULM, everyComposition } from './fixture.ts'

const SCRIPT = join(import.meta.dirname, '../../../scripts/gallery.mts')
const ALL = join(import.meta.dirname, '../../../scripts/gallery-all.sh')
const ROOT = join(import.meta.dirname, '../../..')

type N = { id?: string; props?: { runs?: { text: string }[] }; children?: N[] }
const nodes = (n: N, out: N[] = []): N[] => (out.push(n), (n.children ?? []).forEach((c) => nodes(c, out)), out)

// the script deletes its out folder before it builds: a folder it did not make must survive
test('gallery: refuses an out folder that is not empty and has no marker, and leaves it as it was', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-gallery-keep-'))
  try {
    await writeFile(join(dir, 'mine.txt'), 'keep me')
    assert.throws(() => execFileSync('node', ['--import', 'tsx', SCRIPT, dir], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } }), (e: { status: number; stderr: Buffer }) => e.status !== 0 && /refusing to delete/.test(String(e.stderr)))
    assert.equal(await readFile(join(dir, 'mine.txt'), 'utf8'), 'keep me')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('gallery: every block has a page, every composition a labelled cell, the site builds', { timeout: 1_800_000 }, async () => { // the build of some 680 pages takes 450 s alone on a quiet machine and three times that on a loaded one
  const dir = await mkdtemp(join(tmpdir(), 'culm-gallery-'))
  const site = join(dir, 'site')
  try {
    execFileSync('node', ['--import', 'tsx', SCRIPT, site], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } })
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' }) // throws on a non-zero exit

    const pages: string[] = JSON.parse(await readFile(join(site, 'site.json'), 'utf8')).pages
    const trees: N[] = await Promise.all(pages.map(async (p) => JSON.parse(await readFile(join(site, 'pages', p), 'utf8')).root))
    const all = trees.flatMap((t) => nodes(t))
    const home = JSON.stringify(trees[0])

    assert.ok(existsSync(join(site, '.culm-gallery')), 'the marker that lets a later run replace this folder')
    // one page per block, each linked from home
    for (const b of ui.blocks ?? []) {
      const short = b.id.replace('shadcn.', '').replace(/\./g, '-') // a page slug has no dot: shadcn.ai.tool is ai-tool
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
    // The collapsible is also drawn open, each look: the cell's tree really starts with its state on (a closed one would pass a label check).
    const collapsible: N[] = nodes(JSON.parse(await readFile(join(site, 'pages/collapsible.json'), 'utf8')).root)
    for (const look of ['default', 'still']) {
      const cell = collapsible.find((n) => n.children?.[0]?.props?.runs?.[0]?.text === `sample: open (${look})`)
      assert.ok(cell, `a collapsible open cell, look ${look}`)
      assert.equal((cell.children![1] as N & { state: { name: string; initial: string }[] }).state?.[0]?.initial, 'on', `the open ${look} collapsible starts on`)
    }
    // shadcn's docs demo draws the progress bar at 66: the default look at 66 is a sample cell (it grows on load)
    const bars: N[] = nodes(JSON.parse(await readFile(join(site, 'pages/progress.json'), 'utf8')).root)
    const demo = bars.find((n) => n.children?.[0]?.props?.runs?.[0]?.text === 'sample: value=66 (default)')
    assert.ok(demo, 'a progress cell at 66')
    assert.deepEqual(demo.children![1], { block: 'shadcn.progress', look: 'default', value: 66, id: (demo.children![1] as N).id })
    // A closed dialog draws only its trigger. So on a closed page every cell is the plain one or changes the trigger (its label); every other setting is drawn on an open page,
    // each open page says the gallery opened it, and every value of the alert dialog's two variant settings has one.
    for (const [id, nonTrigger, variants] of [
      ['shadcn.dialog', ['title', 'description', 'cancelLabel', 'saveLabel', 'showClose', 'footerClose', 'fields', 'footerCloseLabel'], []],
      ['shadcn.alert-dialog', ['title', 'description', 'cancelLabel', 'actionLabel', 'size', 'media', 'icon', 'actionLink'], ['actionVariant', 'cancelVariant']],
    ] as const) {
      const short = id.replace('shadcn.', '')
      const label = (n: N) => n.children?.[0]?.props?.runs?.[0]?.text ?? ''
      const cellsOf = (p: string) => nodes(JSON.parse(readFileSync(join(site, 'pages', p), 'utf8')).root).filter((n) => n.id?.startsWith('w'))
      const closed = pages.filter((p) => p === `${short}.json` || /^.+-\d+\.json$/.test(p) && p.startsWith(`${short}-`) && !p.startsWith(`${short}-open-`)).flatMap(cellsOf)
      assert.ok(closed.length > 0, `${short} has closed cells`)
      for (const n of closed) for (const [, key] of label(n).matchAll(/(\w+)=/g)) assert.equal(key, 'label', `closed ${short} cell "${label(n)}" shows only what changes the trigger`)
      const open = pages.filter((p) => p.startsWith(`${short}-open-`)).flatMap(cellsOf).map(label)
      assert.ok(open.length > 0 && open.every((t) => t.includes('opened by the gallery')), `${short}: every open page says the gallery opened it`)
      assert.ok(open.some((t) => t.startsWith('sample: open (default)')), `${short}: the plain open cell`)
      for (const key of nonTrigger) assert.ok(open.some((t) => t.includes(`${key}=`)), `${short}: an open cell for ${key}`)
      for (const key of variants)
        for (const o of (ui.blocks!.find((b) => b.id === id) as { settings: { key: string; options: { value: string }[] }[] }).settings.find((s) => s.key === key)!.options)
          assert.ok(open.some((t) => t.includes(`${key}=${o.value} `) || t.includes(`${key}=${o.value})`)), `${short}: an open cell for ${key}=${o.value}`)
    }
    // all.html: one iframe per built page, each data-src there
    execFileSync('bash', [ALL, site], { stdio: 'pipe' })
    const srcs = [...(await readFile(join(site, 'dist/all.html'), 'utf8')).matchAll(/<iframe data-src="([^"]+)"/g)].map((m) => m[1])
    assert.deepEqual(srcs.sort(), pages.slice(1).map((p) => `${p.replace('.json', '')}/index.html`).sort())
    for (const src of srcs) assert.ok(existsSync(join(site, 'dist', src)), `${src} exists`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
