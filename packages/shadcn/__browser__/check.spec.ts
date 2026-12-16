import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Node } from '@culmjs/core'
import { openProject, runMeasure } from '@culmjs/tools'
import ui from '../src/index.ts'
import { blocksSite, compositionPages, CULM, REPO, removeSite } from '../__tests__/fixture.ts'

// Task 11: what `culm check` finds on shadcn's own blocks as inserted, and which of it the plug-in allows. The page of every composition is `compositionPages()` (fixture.ts): 1,900 elements to a page, css ceiling lifted.
// The CLI has no machine-readable output (cli/main.ts:338 lists `check`'s options: --chrome and --classes), so the CLI tests read its text. shortcut: a finding is told by its line (rule, label, size), not by node id; upgrade when check prints node ids or JSON.
const ALLOWED = / \(allowed by @culmjs\/ui-shadcn\)$/

// The findings no allow can cover, each a gap (packages/base/gate/reference/SOURCE.md, Gaps). Core's floors: a tap target's smaller side 24 px (checks.ts:79, :84-100), a contrast of 3:1.
// A line that is not allowed must be one of these: the recorded gap, still true. `test.todo` below names each.
const GAPS = [
  { name: 'tap-floor', line: /tap-target Button "(Badge link|Link|Marker link)" is [\d.]+ x (20|22) px on phone/ },
  { name: 'contrast-hidden-label', line: /contrast Button "(Trigger|Link)" has text at 1:1 in the (light|dark) scheme( \(sampled over a picture or gradient\))?; body text/ },
  { name: 'contrast-shimmer', line: /contrast Text "Title" has text at 1:1 in the (light|dark) scheme \(sampled over a picture or gradient\)/ },
  { name: 'contrast-disabled-addon', line: /contrast (Text "Addon"|Button "Action") has text at (1\.9|2\.6):1 in the (light|dark) scheme; body text/ },
]
const findingLines = (stderr: string) => stderr.split('\n').filter((l) => l.startsWith('pages/'))
const check = (site: string) => spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 300_000 })

test('a page holding every shadcn.* block in every composition, as inserted: no class 1/2 finding fails; each allowed finding names @culmjs/ui-shadcn', { timeout: 1_800_000 }, async () => {
  const pages = compositionPages()
  assert.ok(pages.length >= 2, 'every composition does not fit on one page of 2,000 elements')
  const seen = new Map<string, number>(GAPS.map((g) => [g.name, 0]))
  let allowed = 0
  for (const [i, blocks] of pages.entries()) {
    const site = await blocksSite(blocks)
    try {
      const r = check(site)
      console.log(`SPIKE culm check page ${i} (${blocks.length} compositions): exit ${r.status}; ${r.stdout.split('\n').find((l) => l.startsWith('Measured'))}`)
      assert.match(r.stdout, /Measured 6 cells: \d+ findings( \(\d+ allowed\))?, 0 not measured\./, r.stdout + r.stderr)
      const unallowed = findingLines(r.stderr).filter((l) => !ALLOWED.test(l))
      allowed += findingLines(r.stderr).length - unallowed.length
      for (const l of unallowed) {
        const gap = GAPS.find((g) => g.line.test(l))
        assert.ok(gap, `a finding the plug-in neither allows nor records as a gap (page ${i}): ${l}`)
        seen.set(gap.name, seen.get(gap.name)! + 1)
      }
      // exit 1 is the findings no allow covers (all gaps here); any other finding of class 1 or 2 would have failed above
      assert.equal(r.status, unallowed.length ? 1 : 0, r.stdout + r.stderr)
    } finally {
      await removeSite(site)
    }
  }
  assert.ok(allowed > 0)
  // a gap that is no longer found is fixed: its todo and its SOURCE.md bullet go
  for (const [name, n] of seen) assert.ok(n > 0, `gap ${name} is not found on any page any more`)
})

test.todo('gap tap-floor: the badge as an <a> (22 px), the marker as an <a> (20 px), the breadcrumb links (20 px) and the dialog close X (16 px, not drawn while the dialog is closed) are under the 24 px floor of a tap-target allow (core measure/checks.ts:79, :84-100), so culm check reports them (the todo of the same name in kit.spec.ts, exact-marker.spec.ts, exact-breadcrumb.spec.ts and exact-dialog.spec.ts)')
test.todo('gap contrast-hidden-label: the attachment trigger and the item cover are links over their card whose label is drawn transparent (the accessible name), and check reads the label as text at 1:1 (tools measure/contrast.ts:174-180 skips only a :disabled control and a missing colour, not alpha 0); shadcn has no text there. Kit-fix candidate: an icon with iconOnly puts the label in a visually hidden span (core compile/elementsText.ts:339-345)')
test.todo('gap contrast-shimmer: the attachment title while uploading or processing is a gradient clipped to the letters (the shimmer, kept as a flat gradient of the ink), and check samples the pixels behind a clipped gradient and reads 1:1 (tools measure/contrast.ts:187-191); the trade is gate exactness against two findings per card')
test.todo('gap contrast-disabled-addon: the disabled input group draws shadcn\'s 50% opacity on its addon text and button (1.9:1 light, 2.6:1 dark); check leaves out only a :disabled control (tools measure/contrast.ts:171-172) and core has no disabled prop on a text or a field (gap disabled-attribute)')

test('after the owner sets an inserted button\'s base bg, its tap-target finding fails', { timeout: 300_000 }, async () => {
  const site = await blocksSite([{ block: 'shadcn.button', id: 'b1', label: 'Go' }, { block: 'shadcn.button', id: 'b2', label: 'Stay' }])
  try {
    const taps = () => findingLines(check(site).stderr).filter((l) => l.includes(' tap-target '))
    // as inserted: both 36 px buttons are allowed
    const before = taps()
    assert.equal(before.length, 2, before.join('\n'))
    for (const l of before) assert.match(l, ALLOWED)
    const size = (l: string) => /is (\d+ x \d+) px/.exec(l)![1]
    // "Go" is the narrower button
    const goSize = before.map(size).sort((a, b) => Number(a.split(' x ')[0]) - Number(b.split(' x ')[0]))[0]
    // the owner expands the first button into its nodes and sets its base background: it is no longer as inserted
    assert.equal(spawnSync('node', [CULM, 'expand', 'pages/home.json', 'b1'], { cwd: site, encoding: 'utf8' }).status, 0)
    const file = join(site, 'pages/home.json')
    const page = JSON.parse(readFileSync(file, 'utf8'))
    const b1 = (page.root.children[0].children as Node[]).find((n) => n.id === 'b1')!
    assert.equal(b1.origin?.block, 'shadcn.button')
    b1.style!.base!.bg = { style: 'shadcn-destructive' }
    writeFileSync(file, JSON.stringify(page, null, 1))
    const after = taps()
    assert.equal(after.length, 2, after.join('\n'))
    const failing = after.filter((l) => !ALLOWED.test(l))
    assert.equal(failing.length, 1, after.join('\n'))
    assert.equal(size(failing[0]), goSize, 'the edited button is the one that fails')
    assert.equal(after.filter((l) => ALLOWED.test(l)).length, 1, 'the untouched button stays allowed')
  } finally {
    await removeSite(site)
  }
})

// SOURCE.md's "Check exceptions" table: one row per (rule, block, part). Status `allowed` (read by check, over its floor), `allowed, not read` (a part check never draws: a closed dialog), `gap <name>` (read, under its floor: no entry), `gap <name>, not read`.
const SOURCE = readFileSync(join(REPO, '../base/gate/reference/SOURCE.md'), 'utf8')
const rows = (() => {
  const body = SOURCE.split('\n## Check exceptions')[1]?.split('\n## ')[0]
  assert.ok(body, 'SOURCE.md has no "Check exceptions" section')
  return body.split('\n').filter((l) => /^\| (?!rule |---)/.test(l)).map((l) => {
    const [rule, block, part, status, measured] = l.split('|').slice(1, 6).map((c) => c.trim())
    return { rule, block, part, status, measured }
  })
})()
const keyOf = (r: { rule: string; block: string; part: string }) => `${r.rule} ${r.block} ${r.part}`
// what check reports, as (rule, block, part) with its floor: a contrast of 3:1 or a tap target of 24 px each way is allowed; anything under it is not (measure/checks.ts:79, :84-100)
const underFloor = (check: string, observed: number | string) =>
  check === 'contrast' ? Number(observed) < 3 : check === 'tap-target' ? Math.min(...String(observed).split(' x ').map(Number)) < 24 : false

test('the allow list equals the measured list in SOURCE.md: one entry per (rule, block, part), no class-1 rule, no entry without a block', { timeout: 1_800_000 }, async () => {
  // the allow list
  const entries = ui.allow!.map((a) => keyOf({ rule: a.rule, block: a.block!, part: a.part! }))
  assert.equal(new Set(entries).size, entries.length, 'an entry twice')
  const ids = new Set(ui.blocks!.map((b) => b.id))
  for (const a of ui.allow!) {
    assert.ok(a.block && ids.has(a.block), `${a.rule} names no block of the kit: ${a.block}`)
    assert.ok(a.part, `${a.rule} ${a.block} has no part`)
    // class 1 is `invalid` alone (core measure/checks.ts:110); no exception covers it
    assert.notEqual(a.rule, 'invalid')
  }
  // SOURCE.md
  assert.equal(new Set(rows.map(keyOf)).size, rows.length, 'a row twice')
  for (const r of rows) assert.ok(r.measured, `${keyOf(r)} has no size or ratio`)
  const rowsWith = (re: RegExp) => rows.filter((r) => re.test(r.status)).map(keyOf).sort()
  assert.deepEqual(entries.slice().sort(), rowsWith(/^allowed/), 'the allow list is not the table\'s allowed rows')
  // a gap has no entry (an allow under the floor does nothing)
  for (const k of rowsWith(/^gap /)) assert.ok(!entries.includes(k), `${k} is a gap and has an entry`)

  // what check reads, on every page
  const read = new Map<string, { under: boolean }>()
  for (const blocks of compositionPages()) {
    const site = await blocksSite(blocks)
    try {
      const project = await openProject(site)
      assert.deepEqual(project.loaded.problems, [])
      const doc = project.loaded.doc!
      const rootOf = new Map<string, Node>()
      const mark = (n: Node, root?: Node) => {
        const r = n.origin ? n : root
        if (r) rootOf.set(n.id, r)
        for (const c of n.children ?? []) mark(c, r)
      }
      mark(doc.pages[0].root)
      const report = await runMeasure({ doc, registry: project.registry, data: project.loaded.data, revision: 0, ...(project.config.limits ? { limits: project.config.limits } : {}) })
      assert.deepEqual(report.incomplete, [])
      for (const f of report.findings) {
        assert.notEqual(f.class, 1, `a class 1 finding: ${f.message}`)
        for (const id of f.nodes) {
          const root = rootOf.get(id)
          assert.ok(root, `${f.check} names ${id}, which is in no block`)
          const k = keyOf({ rule: f.check, block: root.origin!.block, part: id === root.id ? '$root' : id.slice(root.id.length + 1) })
          const under = underFloor(f.check, f.observed)
          assert.ok(!(read.get(k) && read.get(k)!.under !== under), `${k} is both under and over its floor`)
          read.set(k, { under })
        }
      }
    } finally {
      await removeSite(site)
    }
  }
  const readKeys = (under: boolean) => [...read].filter(([, v]) => v.under === under).map(([k]) => k).sort()
  assert.deepEqual(readKeys(false), rowsWith(/^allowed$/), 'the findings check reads over their floor are not the allowed rows')
  assert.deepEqual(readKeys(true), rows.filter((r) => /^gap [\w-]+$/.test(r.status)).map(keyOf).sort(), 'the findings check reads under their floor are not the gap rows')
  // a part check does not read is a closed dialog's: no other
  for (const r of rows.filter((r) => /not read/.test(r.status))) assert.match(r.block, /^shadcn\.(dialog|alert-dialog)$/, keyOf(r))
})
