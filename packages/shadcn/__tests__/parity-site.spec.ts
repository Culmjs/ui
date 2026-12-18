// The parity site (scripts/parity-site.mts): every row of parity/names.json has one cell, on the page nav gives it; the counts on index.html are the map's.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../../..')
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as {
  counts: { byStatus: Record<string, number> }
  nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]
  rows: { shadcn: string; kind: string; section: string; page: string; status: string }[]
}
const STATUSES = ['have', 'partial', 'missing', 'not-applicable']
const file = (section: string, slug: string) => (section === 'components' ? `components/${slug}.html` : section === 'ai-elements' ? `ai-elements/${slug}.html` : section === 'other-docs' ? `docs/${slug}.html` : `${slug}.html`)

/** Every .html under dist that is not a frame (the frames are pages of the Culm site, in the `f-*` folders). */
async function htmlFiles(dir: string, rel = ''): Promise<string[]> {
  const out: string[] = []
  for (const e of await readdir(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...(e.name.startsWith('f-') || e.name === 'assets' ? [] : await htmlFiles(dir, r)))
    else if (e.name.endsWith('.html')) out.push(r)
  }
  return out.sort()
}

test('parity site: pages equal nav, every row has one cell on its page, the counts on index.html are names.json\'s', { timeout: 600_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-parity-'))
  const site = join(dir, 'site')
  try {
    execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), site], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } }) // throws on a non-zero exit
    const dist = join(site, 'dist')

    // the page list is nav's, no more and no less
    const expected = ['index.html', ...names.nav.flatMap((s) => s.pages.map((p) => file(s.id, p.slug)))].sort()
    assert.deepEqual(await htmlFiles(dist), expected)
    assert.deepEqual(names.nav.map((s) => s.title).slice(0, 6), ['Components', 'AI Elements', 'Blocks', 'Charts', 'Themes', 'Styles'], 'the sections are in the site\'s order')

    // every row is one cell, on its own page
    const seen = new Map<number, string>()
    for (const f of expected.filter((x) => x !== 'index.html')) {
      const html = await readFile(join(dist, f), 'utf8')
      assert.match(html, /MIT/, `${f} has the MIT notice`)
      assert.ok(html.includes('Not affiliated with shadcn.'), `${f} says it is not affiliated`)
      for (const m of html.matchAll(/<article class=cell id="r(\d+)" data-row="(\d+)" data-status="([^"]+)"/g)) {
        const n = Number(m[2])
        assert.equal(m[1], m[2])
        assert.ok(!seen.has(n), `row ${n} (${names.rows[n]?.shadcn}) is a cell on both ${seen.get(n)} and ${f}`)
        seen.set(n, f)
        const r = names.rows[n]
        assert.equal(m[3], r.status, `row ${n} "${r.shadcn}" has another status in its cell`)
        assert.equal(f, file(r.section, r.page), `row ${n} "${r.shadcn}" is a cell on ${f}, not on ${file(r.section, r.page)}`)
        // a built cell draws a frame; a missing one holds a placeholder and no frame
        const cell = html.slice(html.indexOf(m[0]), html.indexOf('</article>', html.indexOf(m[0])))
        if (r.status === 'have') assert.ok(cell.includes('<iframe data-src="'), `row ${n} "${r.shadcn}" is built and draws no frame`)
        if (r.status === 'missing') assert.ok(cell.includes('class=ph') && !cell.includes('<iframe'), `row ${n} "${r.shadcn}" is not built and draws a frame`)
        for (const src of cell.matchAll(/data-src="((?:\.\.\/)*)(f-[^"]+)"/g)) assert.ok(existsSync(join(dist, src[2])), `the frame ${src[2]} of row ${n} was not built`)
      }
    }
    assert.equal(seen.size, names.rows.length, 'every row has a cell')
    for (let i = 0; i < names.rows.length; i++) assert.ok(seen.has(i), `row ${i} ("${names.rows[i].shadcn}") has no cell`)

    // index.html: the totals, and each section's counts, are the map's
    const index = await readFile(join(dist, 'index.html'), 'utf8')
    for (const s of STATUSES) assert.equal(Number(new RegExp(`data-total="${s}">(\\d+)<`).exec(index)?.[1]), names.counts.byStatus[s], `index.html total ${s}`)
    assert.equal(Number(/data-total="all">(\d+)</.exec(index)?.[1]), names.rows.length)
    const ids = [...index.matchAll(/<small class=sum data-section="([^"]+)" ([^>]*)>/g)]
    assert.deepEqual(ids.map((m) => m[1]), names.nav.map((s) => s.id), 'index.html lists the sections in nav order')
    for (const m of ids) for (const s of STATUSES) assert.equal(Number(new RegExp(`data-${s}="(\\d+)"`).exec(m[2])?.[1]), names.rows.filter((r) => r.section === m[1] && r.status === s).length, `index.html ${m[1]} ${s}`)
    for (const s of names.nav) for (const p of s.pages) assert.ok(index.includes(`href="${file(s.id, p.slug)}"`), `index.html links ${file(s.id, p.slug)}`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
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
