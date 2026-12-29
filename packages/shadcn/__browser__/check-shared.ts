import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Node } from '@culmjs/core'
import { openProject, runMeasure } from '@culmjs/tools'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { blocksSite, compositionPages, CULM, REPO, removeSite } from '../__tests__/fixture.ts'

// Task 11 (one style per spec file, so that they run side by side: check.spec.ts New York, check.nova.spec.ts, check.rhea.spec.ts): what `culm check` finds on shadcn's own blocks as inserted, and which of it the plug-in allows. The page of every composition is `compositionPages()` (fixture.ts): 1,900 elements to a page, css ceiling lifted.
// The CLI has no machine-readable output (cli/main.ts:338 lists `check`'s options: --chrome and --classes), so the CLI tests read its text. shortcut: a finding is told by its line (rule, label, size), not by node id; upgrade when check prints node ids or JSON.
const ALLOWED = / \(allowed by @culmjs\/ui-shadcn\)$/

// The findings no allow can cover, each a gap (packages/base/gate/reference/SOURCE.md, Gaps). Core's floors: a tap target's smaller side 16 px (an entry without `floor` keeps 24; checks.ts meetsFloor), a contrast of 3:1.
// A line that is not allowed must be one of these: the recorded gap, still true. `test.todo` below names each.
const gapsOf = (disabledAddon: string) => [
  // A setting written by a function (the toggle's and the group's size, variant and icons, the badge's icon) leaves a block not "as inserted", so no entry covers it (gap edited-allows; the list is __tests__/as-inserted.spec.ts). The raw-colour line is New York's blue-500 icon fill (shadcn.toggle icf). shortcut: told by label, not node id, until check prints node ids.
  { name: 'edited-allows', line: /(tap-target Button "(Toggle|Item [123])" is [\d.]+ x [\d.]+ px on phone|tap-target Button "Badge link" is [\d.]+ x (20|22) px on phone|contrast Button "Toggle" has text at 3\.6:1 in the (light|dark) scheme|raw-colour Shape "Icon" is painted with a # colour)/ },
  // shadcn's disabled tab is `text-foreground/60` at `disabled:opacity-50`: 2:1 light, 2.5:1 dark, under the 3:1 floor no allow goes below (core has no exemption for a disabled control, WCAG 1.4.3 has one)
  { name: 'contrast-disabled-tab', line: /contrast Text "Disabled tab text" has text at (2|2\.5):1 in the (light|dark) scheme; body text/ },
  { name: 'contrast-disabled-addon', line: new RegExp(`contrast (Text "Addon"|Button "Action") has text at (${disabledAddon}):1 in the (light|dark) scheme; body text`) },
  { name: 'contrast-pending-step', line: /contrast Text "(Title|Description)" has text at (1\.7|2\.2|2\.6|3\.3|4):1 in the (light|dark) scheme; body text/ },
  // a chart's value label (bar-label, line-label) over a grid line: shadcn draws the same (fill-foreground over recharts' grid), `check` samples the line behind the text as a picture
  { name: 'contrast-chart-grid', line: /contrast (Shape "Chart"|Text "(Value [^"]+|Lg\dt)") has text at [1-3](\.\d)?:1 in the (dark|light) scheme \(sampled over a picture or gradient\); body text/ }, // a bound, not a list (re-review): which pixels lie behind a label moves with the page it is on; the todo below says what they are
]
// the disabled input group's ratios, light and dark: Nova dims the group and its addon both (shadcn's own, `has-disabled:opacity-50` over `group-data-[disabled=true]:opacity-50`), Rhea's sits on a filled field
const DISABLED_ADDON: Record<StyleName, string> = { 'new-york': '1\\.9|2\\.6', nova: '1\\.3|1\\.5', rhea: '1\\.8|2\\.5' }
const findingLines = (stderr: string) => stderr.split('\n').filter((l) => l.startsWith('pages/'))
// a page of every block holds every module: more script than one site's default
const ALL = { css: false, appScripts: 48_000 }
const check = (site: string) => spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 300_000 })

// SOURCE.md's "Check exceptions": one table for New York, then "### Nova" and "### Rhea" with only the rows that differ. One row per (rule, block, part). Status `allowed` (read by check, over its floor), `allowed, not read` (a part check never draws: the closed dialog's close X), `gap <name>` (read, under its floor: no entry), `gap <name>, not read`, `allowed, gap <name>` (over the floor in one composition and under it in another: the entry covers the first alone), and in a style's table `not here` (the New York row does not hold).
const SOURCE = readFileSync(join(REPO, '../base/gate/reference/SOURCE.md'), 'utf8')
type Row = { rule: string; block: string; part: string; status: string; measured: string }
const keyOf = (r: { rule: string; block: string; part: string }) => `${r.rule} ${r.block} ${r.part}`
const sections = () => {
  const body = SOURCE.split('\n## Check exceptions')[1]?.split('\n## ')[0]
  assert.ok(body, 'SOURCE.md has no "Check exceptions" section')
  return body.split('\n### ')
}
const tableRows = (text: string): Row[] =>
  text.split('\n').filter((l) => /^\| (?!rule |---)/.test(l)).map((l) => {
    const [rule, block, part, status, measured] = l.split('|').slice(1, 6).map((c) => c.trim())
    return { rule, block, part, status, measured }
  })
const rowsOf = (style: StyleName): Row[] => {
  const [shared, ...own] = sections()
  const by = new Map(tableRows(shared).map((r) => [keyOf(r), r]))
  assert.equal(by.size, tableRows(shared).length, 'a row twice')
  if (style !== 'new-york') {
    const head = style === 'nova' ? 'Nova' : 'Rhea'
    const delta = tableRows(own.find((t) => t.startsWith(head)) ?? assert.fail(`no "### ${head}" table`))
    assert.equal(new Set(delta.map(keyOf)).size, delta.length, 'a row twice')
    for (const r of delta) {
      if (r.status !== 'not here') by.set(keyOf(r), r)
      else assert.ok(by.delete(keyOf(r)), `${keyOf(r)} is "not here" and has no New York row`)
    }
  }
  return [...by.values()]
}
// what check reports, as (rule, block, part) with its floor: a contrast of 3:1 or a tap target of 16 px each way (with the entry's `floor`) can be allowed; anything under it cannot (core measure/checks.ts meetsFloor)
const side = (observed: number | string) => Math.min(...String(observed).split(' x ').map(Number))
const underFloor = (check: string, observed: number | string) => (check === 'contrast' ? Number(observed) < 3 : check === 'tap-target' ? side(observed) < 16 : false)

export function checkStyle(style: StyleName) {
  const ui = makePlugin(style)
  const name = style === 'new-york' ? '@culmjs/ui-shadcn' : `@culmjs/ui-shadcn/${style}`
  const GAPS = gapsOf(DISABLED_ADDON[style])

  test('a page holding every shadcn.* block in every composition, as inserted: no class 1/2 finding fails; each allowed finding names @culmjs/ui-shadcn', { timeout: 1_800_000 }, async () => {
    const pages = compositionPages(ui)
    assert.ok(pages.length >= 2, 'every composition does not fit on one page of 2,000 elements')
    const seen = new Map<string, number>(GAPS.map((g) => [g.name, 0]))
    const stray: string[] = []
    let allowed = 0
    for (const [i, blocks] of pages.entries()) {
      const site = await blocksSite(blocks, ALL, name)
      try {
        const r = check(site)
        assert.match(r.stdout, /Measured 6 cells: \d+ findings( \(\d+ allowed\))?, 0 not measured\./, `${r.status} ${r.signal} ${r.stdout}${r.stderr.slice(-1500)}`)
        const unallowed = findingLines(r.stderr).filter((l) => !ALLOWED.test(l))
        allowed += findingLines(r.stderr).length - unallowed.length
        for (const l of unallowed) {
          const gap = GAPS.find((g) => g.line.test(l))
          if (!gap) { stray.push(`page ${i}: ${l}`); continue } // all of them, not the first
          seen.set(gap.name, seen.get(gap.name)! + 1)
        }
        // exit 1 is the findings no allow covers (all gaps here); any other finding of class 1 or 2 would have failed above
        assert.equal(r.status, unallowed.length ? 1 : 0, r.stdout + r.stderr)
      } finally {
        await removeSite(site)
      }
    }
    assert.deepEqual(stray, [], 'findings the plug-in neither allows nor records as a gap')
    assert.ok(allowed > 0)
    // a gap that is no longer found is fixed: its todo and its SOURCE.md bullet go
    for (const [name, n] of seen) assert.ok(n > 0, `gap ${name} is not found on any page any more`)
  })


  // gap chart-rtl: the site says its language runs right to left, and `culm check` names the chart that would read wrong
  test('on a right-to-left site culm check reports a cartesian chart (shadcn.chart-rtl) and no pie', { timeout: 300_000 }, async () => {
    const site = await blocksSite([{ block: 'shadcn.chart-area-default', id: 'a1' }, { block: 'shadcn.chart-pie-simple', id: 'p1' }], undefined, name)
    try {
      const rtl = () => findingLines(check(site).stderr).filter((l) => l.includes('shadcn.chart-rtl'))
      assert.deepEqual(rtl(), [])
      const file = join(site, 'site.json')
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '')), languages: [{ code: 'ar', dir: 'rtl' }] }, null, 1))
      const lines = rtl()
      // two charts on the page, one finding: the area chart's
      assert.equal(lines.length, 1, lines.join('\n'))
      assert.equal(check(site).status, 1)
    } finally {
      await removeSite(site)
    }
  })

  test('after the owner sets an inserted button\'s base bg, its tap-target finding fails', { timeout: 300_000 }, async () => {
    const site = await blocksSite([{ block: 'shadcn.button', id: 'b1', label: 'Go' }, { block: 'shadcn.button', id: 'b2', label: 'Stay' }], undefined, name)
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
    const rows = rowsOf(style)
    for (const r of rows) assert.ok(r.measured, `${keyOf(r)} has no size or ratio`)
    const rowsWith = (re: RegExp) => rows.filter((r) => re.test(r.status)).map(keyOf).sort()
    assert.deepEqual(entries.slice().sort(), rowsWith(/^allowed/), 'the allow list is not the table\'s allowed rows')
    // a gap has no entry (an allow under the floor does nothing)
    for (const k of rowsWith(/^gap /)) assert.ok(!entries.includes(k), `${k} is a gap and has an entry`)

    // what check reads, on every page
    const read = new Map<string, { under: boolean; over: boolean }>()
    const smallest = new Map<string, number>() // tap targets: the least smaller side read
    for (const blocks of compositionPages(ui)) {
      const site = await blocksSite(blocks, ALL, name)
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
            if (f.check === 'tap-target') smallest.set(k, Math.min(smallest.get(k) ?? Infinity, side(f.observed)))
          read.set(k, { under: under || !!read.get(k)?.under, over: !under || !!read.get(k)?.over }) // a part under its floor in any reading (scheme, state) is a gap
          }
        }
      } finally {
        await removeSite(site)
      }
    }
    const readKeys = (under: boolean) => [...read].filter(([, v]) => v.under === under).map(([k]) => k).sort()
    if (process.env.CHECK_OUT) writeFileSync(process.env.CHECK_OUT, JSON.stringify({ allowed: readKeys(false), under: readKeys(true) }))
    assert.deepEqual(readKeys(false), rowsWith(/^allowed$/), 'the findings check reads over their floor are not the allowed rows')
    assert.deepEqual(readKeys(true), rows.filter((r) => /gap [\w-]+$/.test(r.status)).map(keyOf).sort(), 'the findings check reads under their floor are not the gap rows')
    // and a row that is both has a reading over its floor too, or the entry does nothing
    for (const k of rowsWith(/^allowed, gap /)) assert.ok(read.get(k)?.over, `${k} is never over its floor`)
    // a `floor` is the exact size read, so that a smaller control is still reported; no entry without one covers a target under 24 px
    for (const a of ui.allow!.filter((a) => a.rule === 'tap-target')) {
      const k = keyOf({ rule: a.rule, block: a.block!, part: a.part! })
      if (!smallest.has(k)) continue
      const least = Math.floor(smallest.get(k)!)
      assert.equal(a.floor ?? 24, Math.min(least, 24), `${k}: floor ${a.floor ?? 24}, smallest read ${least} px`)
    }
    // the parts check does not read are New York's two closed close Xs; and the x labels of bar-interactive's other label rows (a row of labels is shown for a range of widths, and check's three cells see three of the seven: the others are allowed for a card of another width); and the posting calendar's date field, which these pages (looks alone) do not draw: calendar-site.spec runs check on it
    assert.deepEqual(rows.filter((r) => /not read/.test(r.status) && !(/^shadcn\.chart-(bar|line)-interactive$/.test(r.block) && /^plot[1246]t\d+$/.test(r.part)) && !(r.block === 'shadcn.calendar' && /^(date|isl)$/.test(r.part))).map((r) => `${keyOf(r)} ${r.status}`), style === 'new-york' ? ['tap-target shadcn.dialog close allowed, not read', 'tap-target shadcn.sheet close allowed, not read'] : [])
  })
}
