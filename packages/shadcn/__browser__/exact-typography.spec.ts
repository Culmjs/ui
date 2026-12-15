import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { buildReference, gate } from '@culmjs/ui-base'
import { fails, line } from './pins.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const theme = readFileSync(new URL('theme.css', REF), 'utf8')
const nth = (n: number) => `main > div > :nth-child(${n})`

const block = (id: string, lookId: string, settings: [string, string][] = []): Node => {
  const r = insertBlock(registry, 'shadcn.typography', lookId, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let n: Node = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, n, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    n = s.root
  }
  return n
}

/** The page of a reference file: a column with padding 24 and gap 16, one child per example; `kids` is each child's blocks. */
export function culmPage(kids: Node[][]): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = kids.map((blocks, i) => (blocks.length === 1 ? blocks[0] : { id: `h${i}`, kind: 'box', name: 'Wrap', slot: {}, children: blocks }))
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

const PAGES: { file: string; names: string[]; kids: () => Node[][] }[] = [
  { file: 'typography.html', names: ['h1', 'h2', 'h3', 'h4'], kids: () => ['h1', 'h2', 'h3', 'h4'].map((l) => [block(`t${l}`, l)]) },
  { file: 'typography-body.html', names: ['p', 'blockquote', 'list', 'inline code'], kids: () => ['p', 'blockquote', 'list', 'code'].map((l) => [block(`t${l}`, l)]) },
  {
    file: 'typography-text.html',
    names: ['lead', 'large', 'small', 'muted', 'table', 'p after a paragraph'],
    kids: () => [...['lead', 'large', 'small', 'muted', 'table'].map((l) => [block(`t${l}`, l)]), [block('tp1', 'p', [['text', 'The king, seeing how much happier his subjects were, realized the error of his ways and repealed the joke tax.']]), block('tp2', 'p', [['text', 'The moral of the story is: never underestimate the power of a good laugh and always be careful of bad ideas.'], ['spaced', 'yes']])]],
  },
]

for (const p of PAGES) {
  let reference: string
  let page: string
  before(async () => {
    reference = await buildReference(readFileSync(new URL(p.file, REF), 'utf8'), theme)
    page = culmPage(p.kids())
  })
  for (const [i, name] of p.names.entries()) {
    // the second paragraph of the last child is the clip of the `spaced` composition
    const selector = name === 'p after a paragraph' ? `${nth(i + 1)} > :nth-child(2)` : nth(i + 1)
    test(`shadcn.typography ${name} matches shadcn in every cell`, { timeout: 180_000 }, async (t) => {
      const cells = await gate({ reference, culm: page, selector, states: ['rest'] })
      assert.equal(cells.length, 6)
      t.diagnostic(line(cells))
      assert.deepEqual(fails(cells), [])
    })
  }
}

// Inline code inside the words of a paragraph: three inline spans in a box, the middle one with the padding (a text run's style has no padding: as a run it is 3,956 px over at 1280 px, SOURCE.md).
test('shadcn.typography a paragraph with inline code matches shadcn in every cell', { timeout: 180_000 }, async (t) => {
  const reference = await buildReference(readFileSync(new URL('typography-run.html', REF), 'utf8'), theme)
  const cells = await gate({ reference, culm: culmPage([[block('tw', 'p-with-code')]]), selector: nth(1), states: ['rest'] })
  assert.equal(cells.length, 6)
  t.diagnostic(line(cells))
  assert.deepEqual(fails(cells), [])
})
