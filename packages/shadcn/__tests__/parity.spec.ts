// The parity map (parity/names.json): every name on shadcn's site, with what the kit draws of it.
// The map is made by scripts/parity/build-map.mjs. A change to it shows here as a diff someone must accept.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ui, { makePlugin } from '../src/index.ts'
import { previewNames } from '../../../scripts/parity/base-order.mjs'
import { stylesBuilt } from '../../../scripts/parity/styles-built.mjs'
import { GAPS, KNOWN } from '../__browser__/text-parity-known.ts'
import { GAPS2, KNOWN2 } from '../__browser__/text-parity-known2.ts'

type Row = { shadcn: string; kind: string; section: string; page: string; order: number; heading: string | null; flavours: string[]; kitId: string | null; status: string; style: string | null; builtIn?: string[]; look: string | null; settings: string | null; note: string; needs?: string[] }
const names: { source: string; counts: unknown; nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]; rows: Row[] } = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8'))
const REFERENCE = join(import.meta.dirname, '../../base/gate/reference/SOURCE.md')

const blocks = new Map((ui.blocks ?? []).map((b) => [b.id, b]))
const who = (r: Row) => `row ${r.kind} "${r.shadcn}" (${r.section}/${r.page}, order ${r.order})`
const STATUS = ['have', 'partial', 'missing', 'not-applicable']

// Registered blocks with no row of their own, each with its reason (from the map's kitOnly).
const KIT_ONLY: Record<string, string> = {
  'shadcn.field-layout': "the containers of shadcn's Field: not a page of their own",
  'shadcn.field-separator': 'FieldSeparator, an export of the `field` page',
  'shadcn.field-text': 'the text parts of a Field',
  'shadcn.form': 'new-york-v4/ui/form.tsx (react-hook-form wrapper): the docs have no `form` page',
  'shadcn.item-group': 'ItemGroup and ItemSeparator, exports of the `item` page',
}

test('parity: the map holds 935 rows', () => {
  assert.equal(names.rows.length, 935)
})

test('parity: every row has a status, and every row that is not `have` has a note', () => {
  for (const r of names.rows) {
    assert.ok(STATUS.includes(r.status), `${who(r)} has the status "${r.status}"; use ${STATUS.join(', ')}`)
    if (r.status !== 'have') assert.ok(((r.note as string | null) ?? '').trim(), `${who(r)} is ${r.status} and has no note`)
  }
})

test('parity: no two rows are the same cell', () => {
  const seen = new Map<string, Row>()
  for (const r of names.rows) {
    const key = [r.kind, r.section, r.page, r.shadcn, r.order].join('|')
    assert.ok(!seen.has(key), `${who(r)} repeats an earlier row: same kind, section, page, name and order`)
    seen.set(key, r)
  }
})

test('parity: a `have` row names a registered block and, when it names a look, a look that block has', () => {
  for (const r of names.rows.filter((x) => x.status === 'have' && x.kind !== 'theme')) { // a theme is a Look, not a block
    assert.ok(blocks.get(r.kitId ?? ''), `${who(r)} is have, but the plug-in registers no block "${r.kitId}"`)
    // the look is the one the block has in the style shadcn shows the row in (the toggle group's vertical look is Nova's and Rhea's: New York's toggle-group has no orientation)
    const b = (r.style === 'nova' || r.style === 'rhea' ? makePlugin(r.style).blocks! : ui.blocks!).find((x) => x.id === r.kitId)!
    if (r.look) assert.ok(b.looks.some((l) => l.id === r.look), `${who(r)} is have with look "${r.look}", but ${r.kitId} has only ${b.looks.map((l) => l.id).join(', ')} in ${r.style ?? 'new-york'}`)
  }
})

test('parity: every registered block is some row\'s kitId, or is in KIT_ONLY with its reason', () => {
  const used = new Set(names.rows.map((r) => r.kitId))
  used.delete(null)
  for (const id of blocks.keys()) {
    assert.ok(used.has(id) || id in KIT_ONLY, `the plug-in registers ${id}, but no row names it and KIT_ONLY gives no reason`)
    assert.ok(!(used.has(id) && id in KIT_ONLY), `${id} is in KIT_ONLY but a row names it: remove it from KIT_ONLY`)
  }
  for (const id of Object.keys(KIT_ONLY)) assert.ok(blocks.has(id), `KIT_ONLY lists ${id}, which the plug-in no longer registers`)
})

test('parity: a row that names a registered block is at least partial', () => {
  for (const r of names.rows) if (r.kitId && blocks.has(r.kitId)) assert.notEqual(r.status, 'missing', `${who(r)} names the block ${r.kitId}, which exists, so it is not missing`)
})

// A row's kitId is the block that owns the row, or null for an example no page owns (a form, a helper demo).
// A null must not hide a planned block: an example whose name starts with a component, AI Element or utils page slug and a dash belongs to that page.
const pageSlugs = names.nav.flatMap((s) => (['components', 'ai-elements'].includes(s.id) ? s.pages.map((p) => p.slug) : s.id === 'other-docs' ? s.pages.filter((p) => p.slug.startsWith('utils/')).map((p) => p.slug.slice('utils/'.length)) : []))
test('parity: a null kitId is only on an example of another docs page that no component, AI Element or utils page owns, and it lists the registered blocks it needs', () => {
  for (const r of names.rows) {
    if (r.kitId === null && r.kind === 'palette') continue // a Tailwind palette of /colors: data, not a block
    if (r.kitId === null) {
      assert.equal(r.section, 'other-docs', `${who(r)} has no kitId, but only an example on another docs page may have none`)
      assert.equal(r.kind, 'preview', `${who(r)} has no kitId and is not an example`)
      assert.ok(Array.isArray(r.needs), `${who(r)} has no kitId and no needs list`)
      const slug = pageSlugs.find((p) => r.shadcn === p || r.shadcn.startsWith(`${p}-`))
      assert.ok(!slug, `${who(r)} has no kitId, but its name starts with the page "${slug}", so the page's block owns it`)
    }
    if (r.needs) {
      assert.equal(r.section, 'other-docs', `${who(r)} has a needs list, but only an example on another docs page may have one`)
      for (const id of r.needs) assert.ok(blocks.has(id), `${who(r)} needs ${id}, which the plug-in does not register`)
    }
  }
})

test('parity: one example name has one status and one kitId on every page it is on', () => {
  const byName = new Map<string, Row[]>()
  for (const r of names.rows) if (r.kind === 'preview') byName.set(r.shadcn, [...(byName.get(r.shadcn) ?? []), r])
  for (const [name, rows] of byName) {
    const same = rows.every((r) => r.status === rows[0].status && r.kitId === rows[0].kitId)
    assert.ok(same, `the example "${name}" is on ${rows.length} pages with different status or kitId: ${rows.map((r) => `${r.section}/${r.page} ${r.status} ${r.kitId}`).join('; ')}`)
  }
})

// The names themselves, not only how many: a name that is renamed, dropped, duplicated at another order or moved to another page changes this.
// To see what moved, regenerate (scripts/parity/README.md) and read `git diff packages/shadcn/parity/names.json`. Change the hash on purpose only.
// Round 6 (charts, radar lane): moved because the 13 radar demos (8 grids, 5 more) and the 5 radials (grid, label, text, shape, stacked) went from missing to partial (the hover tooltip is not drawn: chart-hover-polar).
// Wave 2 n3: moved because the status of the drawer's, menubar's and navigation menu's rows moved (3 have, 18 partial: the drawer's six examples, the menubar's, the navigation menu's; missing to built) on top of t1's, s3's and n4's rows
// Wave 2 t1: moved because the status of the slider's 8 rows (the page, demo and disabled to have, the other five to partial) and of the radio group's and the switch's 7 rows (partial to have) moved, on top of s3's and n4's rows
// n3: the drawer's, menubar's and navigation menu's rows (missing to partial; the Rhea drawer demo is another drawer, so it is not have), on top of n5's: the trace, code-block and questionnaire rows, and questionnaire-animated, on top of e1's tabs, toggle and toggle-group
// charts merged with parity: chart-bar-interactive is partial too; and the sheet: the status of the sheet's page row and its four examples moved (missing to partial: the demo's field values are the dialog's gap, the other three are other arrangements)
const NAMES_SHA256 = '57bba5e1e29898021860c7ebd12cf772ca7b2e34d47029356bd931298c36077f'
test('parity: the sorted names (kind, section, page, name, order, status, style) are pinned', () => {
  const lines = names.rows.map((r) => [r.kind, r.section, r.page, r.shadcn, r.order, r.status, r.style].join('|')).sort()
  const sha = createHash('sha256').update(lines.join('\n') + '\n').digest('hex')
  assert.equal(sha, NAMES_SHA256, `the names of parity/names.json changed (sha256 ${sha}). Read \`git diff packages/shadcn/parity/names.json\` to see which rows moved, and change NAMES_SHA256 only if that is meant.`)
})

// Pinned: when the map changes, change these numbers on purpose.
const BY_STATUS = { have: 358, partial: 491, missing: 50, 'not-applicable': 36 }
const BY_KIND = { preview: 652, component: 67, 'ai-element': 21, block: 36, chart: 70, theme: 24, palette: 26, style: 8, font: 26, 'icon-library': 5 }
const BY_KIND_STATUS: Record<string, Record<string, number>> = {
  preview: { have: 233, partial: 411, missing: 8 }, // AI elements: the previews of its pages
  component: { have: 30, partial: 35, missing: 1, 'not-applicable': 1 },
  'ai-element': { have: 14, partial: 7 }, // a page takes its first preview's status
  block: { have: 24, missing: 3, 'not-applicable': 9 }, // screens lane: login-01 to signup-05 are have
  chart: { have: 33, partial: 37 }, // all 70 chart demos built (the area-interactive: partial like the other interactive ones); before it: the 69 chart demos built (the pie-interactive: partial, no hover and its Select is a menu of buttons) (radar and radial merged from the radar lane: 13 radars and 6 radials, partial until their hover tooltip is drawn, gap chart-hover-polar); the two missing are area-interactive and pie-interactive; before that: the 50 chart demos built (round 3: 19; round 4: 15 more; round 5 batch (a): 7 more; round 6: 7 more; round 7: bar-interactive and line-interactive, partial until its 91 bars have a hover tooltip, gap chart-hover-long; none of them a radar or radial): the cartesian ones have, the pies, radar and radial are partial until their hover tooltip is drawn (gap chart-hover-polar)
  theme: { have: 24 }, // the 24 themes are Looks since W1.B; they were partial while the palette held no chart or sidebar colour (gap theme-chart-sidebar, closed by the opacity refs)
  palette: { 'not-applicable': 26 }, // the Tailwind palettes of /colors: no kit block, the parity site draws them from scripts/parity/tailwind-colors.json
  style: { missing: 8 },
  font: { missing: 26 },
  'icon-library': { partial: 1, missing: 4 },
}

test('parity: the counts by status, by kind and by both are pinned', () => {
  const count = (key: (r: Row) => string) => names.rows.reduce<Record<string, number>>((m, r) => ((m[key(r)] = (m[key(r)] ?? 0) + 1), m), {})
  assert.deepEqual(count((r) => r.status), BY_STATUS)
  assert.deepEqual(count((r) => r.kind), BY_KIND)
  const both = count((r) => `${r.kind}/${r.status}`)
  assert.deepEqual(both, Object.fromEntries(Object.entries(BY_KIND_STATUS).flatMap(([k, m]) => Object.entries(m).map(([s, n]) => [`${k}/${s}`, n]))))
})

test('parity: `source` is the shadcn commit that SOURCE.md names', () => {
  const commit = /^Commit: `([0-9a-f]{40})`/m.exec(readFileSync(REFERENCE, 'utf8'))?.[1]
  assert.ok(commit, 'SOURCE.md names no commit')
  assert.equal(names.source, commit)
})

test('parity: every row has a place in nav (its section and page), and every page of nav has a row', () => {
  const pages = new Set(names.nav.flatMap((s) => s.pages.map((p) => `${s.id}/${p.slug}`)))
  for (const r of names.rows) assert.ok(pages.has(`${r.section}/${r.page}`), `${who(r)} is on a page that nav does not list`)
  const used = new Set(names.rows.map((r) => `${r.section}/${r.page}`))
  for (const p of pages) assert.ok(used.has(p), `nav lists ${p}, which no row is on`)
})

// The style shadcn shows a row in (nova, rhea, new-york) against the styles the kit draws its block in (scripts/parity/styles-built.mjs).
// A built example counts as built only when the kit draws it in the style shadcn shows. These numbers move on purpose: when a block gains a style, or a page changes its style.
const HAVE_BY_STYLE = { preview: { nova: 166, rhea: 58, 'new-york': 9 }, component: { nova: 30 } }
const HAVE_MATCHING = 328 // utils: Scroll Fade's seven previews, Shimmer's nine and the two of the June changelog; calendar: seven previews and its page row; small-scripts: input OTP (nine previews and its page row), resizable, the context menu (ten previews and its page row); islands lane: combobox's six previews; command's six previews and its page row; AI elements: tool-states and nine threads with their page rows; model-selector and prompt-input (previews and page rows), test-results-suites, subagent-running and subagent-details, context, inline-citation, message, file-tree-demo and its page row, reasoning-duration; screens lane: login-01 to signup-05 (block rows, style null); the built rows whose block is converted in the style shadcn shows (W1.A: input, textarea, native-select, field, label, kbd, accordion join button and card; W2 s3: typography, whose 13 examples are the same classes in every style; W2 n4: carousel, sonner and toast (15 rows); W3 e3: attachment, attachment-group, bubble, message; W2 t1: checkbox, radio-group, switch, slider), plus the New York rows; the chart page's six examples (shadcn.chart)
const HAVE_OTHER_STYLE = 6 // the chart page's six examples: shadcn shows them in nova, the chart blocks are New York's
const have = names.rows.filter((r) => r.status === 'have' && r.kind !== 'theme') // the 24 theme rows are have too (a Look each), counted by status below
const matches = (r: Row) => r.style === null || (r.builtIn ?? []).includes(r.style)
test('parity: every row has a style, and a built row lists the styles the kit draws it in', () => {
  for (const r of names.rows) {
    assert.ok(r.style === null || ['nova', 'rhea', 'new-york'].includes(r.style), `${who(r)} has the style ${r.style}, which is not nova, rhea, new-york or null`)
    if (r.status === 'have') assert.ok(Array.isArray(r.builtIn) && r.builtIn.length > 0, `${who(r)} is have and lists no style the kit draws it in`)
    else assert.ok(!('builtIn' in r), `${who(r)} is not have and has a builtIn list`)
  }
})
// names.json is generated: a block that gains a style leaves its `builtIn` lists stale and nothing else fails. Regenerate with scripts/parity/build-map.mjs (SHADCN_SRC=$S/pinned SHADCN_APP=$S/app-files) after converting a block.
test('parity: every built row lists the styles the kit draws its block in (a stale map fails here: rerun build-map)', () => {
  for (const r of have) assert.deepEqual(r.builtIn, stylesBuilt(r.kitId), `${who(r)} (${r.kitId}) lists ${JSON.stringify(r.builtIn)}: run scripts/parity/build-map.mjs and move HAVE_MATCHING and HAVE_OTHER_STYLE`)
})
test('parity: the built rows by style, and how many match the style shadcn shows, are pinned', () => {
  const by = (kind: string) => Object.fromEntries([...new Set(have.filter((r) => r.kind === kind).map((r) => String(r.style)))].sort().map((k) => [k, have.filter((r) => r.kind === kind && String(r.style) === k).length]))
  assert.deepEqual(by('preview'), HAVE_BY_STYLE.preview, 'built examples by the style shadcn shows them in; this moves on purpose')
  assert.deepEqual(by('component'), HAVE_BY_STYLE.component, 'built page rows by the style of their first example; this moves on purpose')
  assert.equal(have.filter(matches).length, HAVE_MATCHING, 'built rows the kit draws in the style shadcn shows: this moves on purpose when a block gains a style')
  assert.equal(have.filter((r) => !matches(r)).length, HAVE_OTHER_STYLE, 'built rows the kit draws only in another style: this moves on purpose when a block gains a style')
})

// Example order (ruling 4: the Base page is the reference). parity/base-order.json is each Base page's ComponentPreview names in page order (scripts/parity/base-order.mjs reads the mdx on its own).
const baseOrder = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/base-order.json'), 'utf8')) as Record<string, Record<string, string[]>>
test('parity: the examples of a page are in the Base page\'s order, then what only radix or aria shows', () => {
  for (const section of ['components', 'ai-elements']) for (const [page, want] of Object.entries(baseOrder[section])) {
    const rows = names.rows.filter((r) => r.kind === 'preview' && r.section === section && r.page === page).sort((a, b) => a.order - b.order)
    assert.equal(new Set(rows.map((r) => r.order)).size, rows.length, `${section}/${page}: two examples have the same order`)
    const first = [...new Set(rows.map((r) => r.shadcn))]
    assert.deepEqual(first.filter((n) => want.includes(n)), want, `${section}/${page}: its examples are not in the order of the Base page`)
    const lastBase = Math.max(...want.map((n) => first.indexOf(n)))
    assert.deepEqual(first.slice(lastBase + 1).filter((n) => want.includes(n)), [], `${section}/${page}: a Base example comes after one only radix or aria show`)
    assert.ok(rows.slice(want.length).every((r) => !r.flavours.includes('base') || want.includes(r.shadcn)), `${section}/${page}: an example of the Base page is placed after the others`)
  }
})
test('parity: base-order.json is the Base mdx (SHADCN_DOCS: apps/v4/content/docs of the checkout)', { skip: !process.env.SHADCN_DOCS }, () => {
  for (const section of ['components', 'ai-elements']) for (const [page, want] of Object.entries(baseOrder[section])) assert.deepEqual(previewNames(readFileSync(join(process.env.SHADCN_DOCS!, section, 'base', `${page}.mdx`), 'utf8')), want, `${section}/${page}`)
})

// Blocks: a block is under every category it has (shadcn's /blocks/<category> lists it so); one with none is a base-registry preview.
test('parity: blocks carry their categories, as shadcn\'s lib/blocks.ts keeps them', () => {
  const n = names as unknown as { blockCategories: { slug: string; name: string; hidden: boolean }[] }
  assert.deepEqual(n.blockCategories.map((c) => c.slug), ['sidebar', 'dashboard', 'authentication', 'login', 'signup'])
  const blocksRows = names.rows.filter((r) => r.kind === 'block') as (Row & { categories: string[] })[]
  const under = (c: string) => blocksRows.filter((r) => r.categories.includes(c)).length
  assert.deepEqual(Object.fromEntries(n.blockCategories.map((c) => [c.slug, under(c.slug)])), { sidebar: 16, dashboard: 17, authentication: 10, login: 5, signup: 5 })
  assert.deepEqual(blocksRows.filter((r) => !r.categories.length).map((r) => r.status), Array(9).fill('not-applicable'))
  assert.ok(blocksRows.every((r) => r.categories.length || r.heading === null), 'a block with no category has a heading')
})

test('parity: every gap a rule or a note names is in the gap list of SOURCE.md', () => {
  const listed = new Set([...readFileSync(REFERENCE, 'utf8').split('## Gaps')[1].matchAll(/^- \*\*([a-z0-9-]+)\.\*\*/gm)].map((m) => m[1]))
  const rules = readFileSync(join(import.meta.dirname, '../../../scripts/parity/rules.mjs'), 'utf8')
  const named = new Set([...rules.matchAll(/\(gap ([a-z][a-z0-9-]+)\)|; gap ([a-z][a-z0-9-]+)\b|\bgap ([a-z][a-z0-9-]+):/g)].map((m) => m[1] ?? m[2] ?? m[3]))
  assert.ok(named.size > 15, `only ${named.size} gap names read from rules.mjs`)
  assert.deepEqual([...named].filter((n) => !listed.has(n)).sort(), [], 'gaps named in rules.mjs that SOURCE.md does not list (closed or misspelt): remove them from the note')
})

test('parity: every gap of the text parity lists is in the gap list of SOURCE.md', () => {
  const listed = new Set([...readFileSync(REFERENCE, 'utf8').split('## Gaps')[1].matchAll(/^- \*\*([^*]+)\.\*\*/gm)].map((m) => m[1]))
  const named = new Set([...Object.values({ ...KNOWN, nova2: KNOWN2.nova, rhea2: KNOWN2.rhea, ny2: KNOWN2['new-york'] }).flat().map((k) => k.gap), ...Object.keys(GAPS), ...Object.keys(GAPS2)])
  assert.deepEqual([...named].filter((n) => !listed.has(n)).sort(), [], 'gaps of __browser__/text-parity-known*.ts that SOURCE.md does not list')
})
