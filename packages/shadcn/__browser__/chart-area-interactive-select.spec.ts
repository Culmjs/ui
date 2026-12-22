// chart-area-interactive (round 7): the Select under 640 px of card is not there (shadcn: `hidden sm:flex`) and the 90 days are shown; from 640 px its button opens a popover of the three ranges, and choosing one shows that range's panel at once (the x labels are the range's: recharts' first label is Apr 3 at 90 days, May 31 at 30 and Jun 23 at 7 on a 1230 px chart, read live).
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { interactivePage } from './chart-interactive.ts'

const LABELS = `[...document.querySelectorAll('main p')].filter((e) => /^[A-Z][a-z]{2} \\d+$/.test(e.textContent) && e.getBoundingClientRect().width > 0).map((e) => e.textContent)`
test('chart-area-interactive: no Select on a phone; from 640 px it chooses 90, 30 or 7 days', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-area-select-'))
  writeFileSync(join(dir, 'p.html'), interactivePage('r1', undefined, 'area'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: false })
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 500))
    const phone = JSON.parse(await page.eval<string>(`JSON.stringify({ select: [...document.querySelectorAll('button')].some((b) => b.textContent === 'Choose the days' && b.getBoundingClientRect().width > 0), labels: ${LABELS} })`)) as { select: boolean; labels: string[] }
    assert.equal(phone.select, false, 'no Select under 640 px')
    assert.deepEqual(phone.labels, ['Apr 17', 'May 4', 'May 22', 'Jun 8', 'Jun 29'], 'the 90 days, as recharts draws them at 372 px')
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 500))
    const first = async () => JSON.parse(await page.eval<string>(`JSON.stringify(${LABELS})`)) as string[]
    assert.equal((await first())[0], 'Apr 3')
    for (const [text, label, n] of [['Last 7 days', 'Jun 23', 7], ['Last 30 days', 'May 31', 15], ['Last 3 months', 'Apr 3', 17]] as const) {
      await page.eval(`[...document.querySelectorAll('button')].find((b) => b.textContent === 'Choose the days').click()`)
      await new Promise((r) => setTimeout(r, 250))
      const items = JSON.parse(await page.eval<string>(`JSON.stringify([...document.querySelectorAll(':popover-open button')].map((b) => b.textContent))`)) as string[]
      assert.deepEqual(items, ['Last 3 months', 'Last 30 days', 'Last 7 days'])
      await page.eval(`[...document.querySelectorAll(':popover-open button')].find((b) => b.textContent === ${JSON.stringify(text)}).click()`)
      await new Promise((r) => setTimeout(r, 250))
      const l = await first()
      assert.equal(l[0], label, `${text}: the labels start at ${label}`)
      assert.equal(l.length, n, `${text}: ${n} labels at 1230 px`)
    }
  } finally {
    await page.close()
  }
})
