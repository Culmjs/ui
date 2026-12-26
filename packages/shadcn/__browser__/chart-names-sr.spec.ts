// Review I7: the accessibility tree gives a chart one name, however many drawings the card holds (ranges, months, widths); the Select is named for what it chooses; an icon is decoration.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'

test('one image name a chart, the pie Select named for what it chooses, no icon read, at 1280 and 390', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-ax-'))
  for (const width of [1280, 390]) for (const b of ['chart-area-interactive', 'chart-pie-interactive', 'chart-bar-multiple', 'chart-area-legend', 'chart-radar-icons']) {
    writeFileSync(join(dir, 'p.html'), chartPage(`shadcn.${b}`, 'default'))
    const page = await openPage(pathToFileURL(join(dir, 'p.html')).href, width, 900)
    try {
      type AX = { ignored?: boolean; role?: { value: string }; name?: { value: string } }
      let nodes: AX[] = []
      // the tree is built after the load: ask until the chart is in it
      for (let i = 0; i < 40 && !nodes.some((n) => /chart/i.test(n.name?.value ?? '')); i++) {
        await new Promise((r) => setTimeout(r, 250))
        ;({ nodes } = await page.send('Accessibility.getFullAXTree', {}) as { nodes: AX[] })
      }
      const named = (roles: string[]) => nodes.filter((n) => !n.ignored && roles.includes(n.role?.value ?? '')).map((n) => n.name?.value ?? '')
      const images = named(['image', 'img']).filter((n) => !/^Trending /.test(n))
      assert.equal(images.length, 1, `${b} @${width}: ${images.join(' | ')}`)
      assert.match(images[0], /[Cc]hart/, `${b} @${width}`)
      // the area card's Select is not there under 640 px of card (chart-area-interactive-select.spec names it)
      if (b === 'chart-pie-interactive') assert.ok(named(['button']).includes('Choose the month'), `${b} @${width}: ${named(['button']).join(' | ')}`)
    } finally {
      await page.close()
    }
  }
})
