// shadcn.chart (the `chart` component page's previews) against the live site's own chart boxes (reference/shadcn/chart-page-<look>.html), 1280/834/390, light and dark, at rest. `rtl` on a right-to-left page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { gate, MAX_OVER } from '@culmjs/ui-base'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const theme = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)

/** The pixels over the gate's noise floor left, the most of any cell, rounded up. `default` to `legend`: the edges of bars stretched from a design (gap chart-stroke-stretch) and text on whole pixels. `rtl`: its bars are boxes whose edges fall on fractions of a pixel where recharts takes whole ones (with the bars hidden 7 px are left). */
const PINS: Record<string, number> = { default: 140, grid: 140, axis: 155, tooltip: 155, legend: 165, rtl: 2900 }

for (const look of ['default', 'grid', 'axis', 'tooltip', 'legend', 'rtl'])
  test(`shadcn.chart ${look} matches shadcn's preview in every cell`, { timeout: 240_000 }, async () => {
    const site = emptySite('Ada', theme)
    if (look === 'rtl') site.languages = [{ code: 'ar', dir: 'rtl' }]
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16 } }
    const r = insertBlock(registry, 'shadcn.chart', look, 'c1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    r.root.style = { ...r.root.style, base: { ...r.root.style!.base, width: 'fill', maxWidth: { n: 448, unit: 'px' } } }
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry, ...(look === 'rtl' ? { lang: 'ar' } : {}) })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    // past the bars' 0.4 s rise: the reference is the finished svg
    const cells = await gate({ reference: readFileSync(new URL(`chart-page-${look}.html`, REF), 'utf8'), culm: compiled.html, selector: 'main > div > :nth-child(1)', states: ['rest'], pause: 5000 })
    assert.equal(cells.length, 6)
    if (process.env.CULM_PINS) for (const c of cells) console.log(`PIN ${look} ${c.scheme} ${c.width} ${c.over}`)
    assert.deepEqual(cells.filter((c) => c.over > (PINS[look] ?? MAX_OVER)).map((c) => `${c.width}px ${c.scheme}: ${c.over} px over`), [])
  })
