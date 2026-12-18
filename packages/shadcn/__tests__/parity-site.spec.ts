// The parity site (scripts/parity-site.mts): every row of parity/names.json has one cell, on the page nav gives it; the counts on index.html are the map's.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HAVE } from '../../../scripts/parity-have.mts'

const ROOT = join(import.meta.dirname, '../../..')
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as {
  counts: { byStatus: Record<string, number> }
  nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]
  rows: { shadcn: string; kind: string; section: string; page: string; status: string; kitId: string | null; look: string | null; needs?: string[]; style: string | null; builtIn?: string[] }[]
}
const STATUSES = ['have', 'have-other', 'partial', 'missing', 'not-applicable']
type R = (typeof names.rows)[number]
// a built row counts as built only when the kit draws it in the style shadcn shows (or shadcn shows no style)
const matches = (r: R) => r.style === null || (r.builtIn ?? []).includes(r.style)
const key = (r: R) => (r.status === 'have' && !matches(r) ? 'have-other' : r.status)
const WORDS: Record<string, string> = { nova: 'Nova', rhea: 'Rhea', 'new-york': 'New York' }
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
    assert.deepEqual(names.nav.map((s) => s.title).slice(0, 7), ['Components', 'AI Elements', 'Blocks', 'Charts', 'Themes', 'Colors', 'Styles'], 'the sections are in the site\'s order')

    // every row is one cell, on its own page
    const seen = new Map<number, string>()
    for (const f of expected.filter((x) => x !== 'index.html')) {
      const html = await readFile(join(dist, f), 'utf8')
      assert.match(html, /MIT/, `${f} has the MIT notice`)
      assert.ok(html.includes('Not affiliated with shadcn.'), `${f} says it is not affiliated`)
      assert.ok(!/[^\s]·/.test(html), `${f} has a "·" with no space before it: ${/.{20}[^\s]·.{10}/.exec(html)?.[0]}`)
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
          if (r.needs?.length) for (const id of r.needs) assert.ok(cell.includes(id), `row ${n} "${r.shadcn}" does not list ${id} under "uses:"`)
          assert.ok(!r.needs?.length || cell.includes('uses: '), `row ${n} "${r.shadcn}" has needs and no "uses:" line`)
        }
        if (r.status === 'partial' && cell.includes('class=ph')) {
          assert.ok(!cell.includes('its pieces'), `row ${n} "${r.shadcn}" is a part placeholder with the old "its pieces" wording`)
          for (const id of r.needs ?? []) assert.equal(cell.split(`<code>${id}</code>`).length - 1, 1, `row ${n} "${r.shadcn}" names ${id} more than once in its placeholder`)
          if (r.needs?.length) assert.ok(cell.includes('the kit has every block this uses, not this arrangement.'), `row ${n} "${r.shadcn}" is a part placeholder with needs and not the wording for that`)
        }
        if (r.status === 'have' && r.kind === 'component') assert.match(cell, /Drawn as its first example, <code>[^<]+<\/code>/, `row ${n} "${r.shadcn}" is a page drawn from its first example and does not say so`)
        for (const src of cell.matchAll(/data-src="((?:\.\.\/)*)(f-[^"]+)"/g)) assert.ok(existsSync(join(dist, src[2])), `the frame ${src[2]} of row ${n} was not built`)
      }
    }
    assert.equal(seen.size, names.rows.length, 'every row has a cell')
    for (let i = 0; i < names.rows.length; i++) assert.ok(seen.has(i), `row ${i} ("${names.rows[i].shadcn}") has no cell`)

    // index.html: the totals, and each section's counts, are the map's
    const index = await readFile(join(dist, 'index.html'), 'utf8')
    assert.ok(!/[^\s]·/.test(index), `index.html has a "·" with no space before it: ${/.{20}[^\s]·.{10}/.exec(index)?.[0]}`)
    assert.ok(/MIT/.test(index) && index.includes('Not affiliated with shadcn.'), 'index.html has the MIT notice and says it is not affiliated')
    for (const s of STATUSES) assert.equal(Number(new RegExp(`data-total="${s}">(\\d+)<`).exec(index)?.[1]), names.rows.filter((r) => key(r) === s).length, `index.html total ${s}`)
    assert.equal(names.rows.filter((r) => key(r) === 'have' || key(r) === 'have-other').length, names.counts.byStatus.have, 'the two built tallies add up to the map\'s have')
    assert.ok(/counted as built only when the kit draws them in the style shadcn shows/.test(index), 'index.html says built means the style shadcn shows')
    assert.equal(Number(/data-total="all">(\d+)</.exec(index)?.[1]), names.rows.length)
    const ids = [...index.matchAll(/<small class=sum data-section="([^"]+)" ([^>]*)>/g)]
    assert.deepEqual(ids.map((m) => m[1]), names.nav.map((s) => s.id), 'index.html lists the sections in nav order')
    for (const m of ids) for (const s of STATUSES) assert.equal(Number(new RegExp(`data-${s}="(\\d+)"`).exec(m[2])?.[1]), names.rows.filter((r) => r.section === m[1] && key(r) === s).length, `index.html ${m[1]} ${s}`)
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
