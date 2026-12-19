// A cartesian chart in a card of any width: labels on their points and bands, nothing cut, grid and plot on the same edges, 12 px text (chart-widths.ts). Round 2 of the charts pilot: written before the fluid recipe, failing on the first one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { CONTENT_WIDTHS, KINDS, PROBE, pageAt, problems } from './chart-widths.ts'

for (const [name, k] of Object.entries(KINDS)) {
  test(`${k.block}: right at every card width (${CONTENT_WIDTHS.join(', ')} px of content)`, { timeout: 240_000 }, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'chart-widths-'))
    const page = await openPage('about:blank', 1280, 900)
    const wrong: string[] = []
    try {
      for (const w of CONTENT_WIDTHS) {
        writeFileSync(join(dir, `${name}-${w}.html`), pageAt(k.block, k.look, w))
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, `${name}-${w}.html`)).href })
        await new Promise((r) => setTimeout(r, 450))
        await page.eval('document.getAnimations().forEach((a) => a.finish())') // the reveal's clip is mid-way at 450 ms: the drawing is read finished
        const p = JSON.parse(await page.eval<string>(PROBE(k)))
        for (const m of problems(k, p)) wrong.push(`${w}px: ${m}`)
      }
    } finally {
      await page.close()
    }
    assert.deepEqual(wrong, [])
  })
}
