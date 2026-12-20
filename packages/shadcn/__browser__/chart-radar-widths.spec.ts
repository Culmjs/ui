// A radar or a radial chart at the nine card widths, read from the kit's DOM and compared with the numbers ui.shadcn.com drew (the live capture; see chart-radar-capture.ts): the chart is `aspect-square max-h-[250px]`, so at every one of the nine content widths (250 to 640 px, all at least 250) it is a 250 px square centred in the card, and every ring, polygon, dots (a path of circles, its box), bar, track, grid circle and disc is where the capture has it, every label at its anchor and 12 px. Not the kit's rule against itself: the expected numbers come from the capture's svg. (Under 250 px of content recharts lays the chart out again at the card's size, with 12 px text and 4 px dots; the kit scales the drawing: not read, see the lane report.)
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { CONTENT_WIDTHS, pageAt } from './chart-widths.ts'
import { RADAR_PROBE, expected, expectedRadial, problems, type Got } from './chart-radar-capture.ts'
import { RADIAL_ROWS } from '../src/blocks/chart-radial-rows.ts'
import { RADAR_ROWS } from '../src/blocks/chart-radar-rows.ts'

for (const row of [...RADAR_ROWS, ...RADIAL_ROWS]) {
  test(`${row.name} at the nine card widths is what recharts drew (${CONTENT_WIDTHS.join(', ')})`, { timeout: 180_000 }, async () => {
    const want = row.type === 'radial' ? expectedRadial(row.name) : expected(row.name)
    const dir = mkdtempSync(join(tmpdir(), 'radar-widths-'))
    const page = await openPage('about:blank', 1280, 900)
    const wrong: string[] = []
    try {
      for (const w of CONTENT_WIDTHS) {
        writeFileSync(join(dir, 'p.html'), pageAt(`shadcn.${row.name}`, 'default', w))
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
        await new Promise((r) => setTimeout(r, 500))
        await page.eval('document.getAnimations().forEach((a) => a.finish())')
        wrong.push(...problems(want, JSON.parse(await page.eval<string>(RADAR_PROBE)) as Got, `${w}px`))
      }
    } finally {
      await page.close()
    }
    assert.deepEqual(wrong, [])
  })
}
