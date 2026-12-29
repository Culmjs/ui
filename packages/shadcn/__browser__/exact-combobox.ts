// shadcn.combobox's popup look, closed, against combobox.html of a style. The gate shoots a page string, where no module loads: the control as it is drawn is what the module leaves.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { buildReference, gate } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { fails, figures, line } from './pins.ts'

export function comboboxExact(style: StyleName, expected: number[] = [0, 0, 0, 0, 0, 0]) {
  const plugin = makePlugin(style)
  const registry = createRegistry()
  registry.use(plugin)
  const REF = new URL(`../../base/gate/reference/shadcn${style === 'new-york' ? '' : `-${style}`}/`, import.meta.url)
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL('combobox.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  })
  const culm = () => {
    const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    const r = insertBlock(registry, 'shadcn.combobox', 'popup', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  test(`shadcn.combobox ${style}: the closed control matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culm(), selector: 'main button', states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    if (expected.every((n) => !n)) assert.deepEqual(fails(cells), [])
    else figures(cells, expected)
  })
}
