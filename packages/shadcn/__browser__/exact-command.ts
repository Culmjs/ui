// shadcn.command's default look against command.html of a style: the docs' inline demo at rest, its first item selected.
// The gate shoots a page string, where no module loads: the selected item is drawn by putting its `on` declarations in its base style.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { buildReference, gate } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { fails, figures, line } from './pins.ts'

const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))

export function commandExact(style: StyleName, expected: number[] = [0, 0, 0, 0, 0, 0]) {
  const plugin = makePlugin(style)
  const registry = createRegistry()
  registry.use(plugin)
  const REF = new URL(`../../base/gate/reference/shadcn${style === 'new-york' ? '' : `-${style}`}/`, import.meta.url)
  let reference: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL('command.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
  })
  const culm = () => {
    const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
    const root = site.pages[0].root
    root.style = { base: { padding: 24, gap: 16, align: 'start' } }
    const r = insertBlock(registry, 'shadcn.command', 'default', 'x1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const first = find(r.root, 'x1.g1i1')!
    Object.assign(first.style!.base as object, (first.style!.when![0] as { decl: object }).decl)
    root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return compiled.html
  }
  test(`shadcn.command ${style}: the inline command matches shadcn at rest in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culm(), selector: 'main > div > :nth-child(1)', states: ['rest'] })
    assert.equal(cells.length, 6)
    t.diagnostic(line(cells))
    if (expected.every((n) => !n)) assert.deepEqual(fails(cells), [])
    else figures(cells, expected)
  })
}
