// `culm check` on the chart blocks as inserted (round 3, I9): every composition of every chart (a look, and its data table shown), measured in Chrome at the cells the CLI uses. No class 1 or 2 finding fails; each allowed finding names the plug-in; what the plug-in does not allow must be a recorded gap (GAPS).
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { blocksSite, CULM, everyComposition, removeSite } from '../__tests__/fixture.ts'

const ALLOWED = / \(allowed by @culmjs\/ui-shadcn\)$/
/** What no allow can cover. Empty on purpose: the charts' contrast, overlap, overflow and raw-colour findings are each allowed per part (src/index.ts, `chartAllows`), one rule per part. */
const GAPS: { name: string; line: RegExp }[] = [{ name: 'contrast-chart-grid', line: /contrast Text "Value \d+" has text at [\d.]+:1 in the dark scheme \(sampled over a picture or gradient\)/ }] // the value labels over a grid line (check.spec.ts, SOURCE.md chart-label-contrast)
const findingLines = (stderr: string) => stderr.split('\n').filter((l) => l.startsWith('pages/'))

test('every composition of every chart block: no finding the plug-in does not allow or record', { timeout: 1_800_000 }, async () => {
  const blocks = everyComposition().filter((c) => String(c.block).startsWith('shadcn.chart-'))
  assert.ok(blocks.length >= 19, String(blocks.length))
  // a page holds 2,000 nodes: a few charts to a page (each is a few hundred nodes with its data table and hover columns)
  for (let k = 0; k < blocks.length; k += 6) {
    const site = await blocksSite(blocks.slice(k, k + 6))
    try {
      const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 600_000 })
      assert.match(r.stdout, /Measured 6 cells: \d+ findings( \(\d+ allowed\))?, 0 not measured\./, r.stdout + r.stderr)
      const lines = findingLines(r.stderr)
      if (process.env.CULM_FINDINGS) for (const l of lines) console.log(`FINDING ${l}`)
      const unallowed = lines.filter((l) => !ALLOWED.test(l)).filter((l) => !GAPS.some((g) => g.line.test(l)))
      assert.deepEqual(unallowed, [], `page ${k / 6}`)
      assert.equal(r.status, lines.some((l) => !ALLOWED.test(l)) ? 1 : 0, r.stdout + r.stderr) // 1: the findings of a recorded gap
    } finally {
      await removeSite(site)
    }
  }
})
