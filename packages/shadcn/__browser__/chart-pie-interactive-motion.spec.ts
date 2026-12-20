// chart-pie-interactive (round 7): the Select under the title chooses the month. recharts draws the pie in once and moving the month animates nothing; the kit's first month's panel sweeps the wedges in on load (1.5 s) and the other months' panels are drawn finished; the sweep belongs to the panel, so choosing the first month again plays it again (gap chart-interactive-pie-replay). Asserted: at load only the first panel moves, the Select's button opens a popover of one button for each month, choosing a month swaps the panels at once with nothing moving and the centre says that month's number, and choosing the first month again moves its wedges again.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { interactivePage } from './chart-interactive.ts'

test('chart-pie-interactive: the first month sweeps on load, the Select swaps months with nothing moving, the first month again sweeps again', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-pie-motion-'))
  writeFileSync(join(dir, 'p.html'), interactivePage('row1', undefined, 'pie'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 400))
    const read = async () => JSON.parse(await page.eval<string>(`(() => { const ps = [...document.querySelectorAll('[aria-label^="Donut chart of Visitors by month"]')].map((r) => r.parentElement); return JSON.stringify({ shown: ps.map((p) => [p.className, getComputedStyle(p).display !== 'none', p.getAnimations({ subtree: true }).length]) }) })()`))
    const s0 = await read()
    assert.ok(s0.shown.length === 5, `five panels: ${JSON.stringify(s0.shown)}`)
    assert.deepEqual(s0.shown.map((x: [string, boolean, number]) => x[1]), [true, false, false, false, false])
    assert.ok(s0.shown[0][2] > 0, 'the first month sweeps on load')
    // the popover: the button at no opacity opens it, its buttons are the five months
    await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Select a value').click()`)
    await new Promise((r) => setTimeout(r, 300))
    const open = JSON.parse(await page.eval<string>(`JSON.stringify({ open: !!document.querySelector(':popover-open'), items: [...document.querySelectorAll(':popover-open button')].map((b) => b.textContent) })`)) as { open: boolean; items: string[] }
    assert.equal(open.open, true, 'the Select opens its popover')
    assert.deepEqual(open.items, ['January', 'February', 'March', 'April', 'May'])
    await page.eval(`[...document.querySelectorAll(':popover-open button')].find((b) => b.textContent === 'March').click()`)
    await new Promise((r) => setTimeout(r, 300))
    const s2 = await read()
    assert.deepEqual(s2.shown.map((x: [string, boolean, number]) => x[1]), [false, false, true, false, false], 'March is shown at once')
    assert.equal(s2.shown[2][2], 0, 'and nothing moves: recharts animates nothing on a month')
    const words = await page.eval<string>(`JSON.stringify({ closed: !document.querySelector(':popover-open'), value: [...document.querySelectorAll('main p')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent).filter((t) => /^(January|February|March|April|May)$/.test(t)) })`)
    assert.deepEqual(JSON.parse(words), { closed: true, value: ['March'] }, 'the popover closes and the trigger says March')
    // the first month again: its panel is shown again and its sweep plays again (the gap)
    await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Select a value').click()`)
    await new Promise((r) => setTimeout(r, 300))
    await page.eval(`[...document.querySelectorAll(':popover-open button')].find((b) => b.textContent === 'January').click()`)
    await new Promise((r) => setTimeout(r, 200))
    const s3 = await read()
    assert.equal(s3.shown[0][1], true)
    assert.ok(s3.shown[0][2] > 0, 'the first month sweeps again')
  } finally {
    await page.close()
  }
})
