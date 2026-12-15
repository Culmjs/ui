import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate, MAX_OVER, type Cell } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
// label.html: label 1, a disabled sr-only peer, label 2 (faded by peer-disabled)
const nth = (n: number) => `main > div > label:nth-of-type(${n}), main > div > p:nth-of-type(${n})`

let reference: string
before(async () => {
  reference = await buildReference(readFileSync(new URL('label.html', REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
})

function label(id: string, disabled: boolean): Node {
  const r = insertBlock(registry, 'shadcn.label', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const s = applySetting(registry, r.root, 'disabled', disabled)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  return s.root
}

function culmPage(): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = [label('l1', false), label('l2', true)]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const fails = (cells: Cell[]) => cells.filter((c) => c.over > MAX_OVER).map((c) => `${c.width}px ${c.scheme} ${c.state}: ${c.over} px over`)

for (const [i, name] of [[1, 'rest'], [2, 'disabled (peer-disabled:opacity-50)']] as const)
  test(`shadcn.label ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
    const cells = await gate({ reference, culm: culmPage(), selector: nth(i), states: ['rest'] })
    assert.equal(cells.length, 6) // 3 widths x 2 schemes
    t.diagnostic(cells.map((c) => `${c.width} ${c.scheme}: ${c.over}`).join(', '))
    assert.deepEqual(fails(cells), [])
  })

