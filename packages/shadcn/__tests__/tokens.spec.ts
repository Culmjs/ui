import test from 'node:test'
import assert from 'node:assert/strict'
import ui from '../src/index.ts'
import { DANGER } from '../src/tokens.ts'

// WCAG contrast, local: @culmjs/core@0.0.1-beta.6 does not export `contrast` from any entry point. shortcut: swap for core's once exported.
const lum = (hex: string) =>
  [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

type Block = NonNullable<typeof ui.blocks>[number]

// Everything a block can put on a page: its look trees and the values its `choose` options write.
const parts = (b: Block): unknown[] => [
  ...b.looks.map(l => l.tree),
  ...(b.settings ?? []).flatMap(s => (s.actions ?? []).flatMap(a => (a.do === 'choose' ? Object.values(a.options).map(o => o.write) : []))),
]

// Every colour problem in the blocks, each naming the block and the value.
const problems = (blocks: Block[]): string[] => {
  const allowed = new Set<string>(Object.values(DANGER))
  return blocks.flatMap(b =>
    parts(b).flatMap(p => {
      const json = JSON.stringify(p) ?? '' // a remove-only option writes nothing
      const hex = json.match(/#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?(?![0-9a-fA-F])/g) ?? []
      return [
        ...(/\{"style":"/.test(json) ? [`${b.id}: a {"style": id} colour reference`] : []),
        ...hex.filter(h => !allowed.has(h)).map(h => `${b.id}: ${h} is no DANGER value`),
      ]
    }),
  )
}

test('every block colour is a core token or a DANGER value', () => {
  assert.deepEqual(problems(ui.blocks!), [])
})

test('the scan reports a stray literal in a choose write and a {style} reference', () => {
  const fake = (id: string, write: Record<string, unknown>): Block => ({
    id,
    version: 1,
    name: id,
    category: 'actions',
    looks: [{ id: 'default', name: 'Default', tree: { id: 'root', kind: 'button', name: 'B', slot: {}, props: {}, style: { base: {} } } }],
    settings: [{ key: 'v', label: 'V', type: 'select', options: [], actions: [{ do: 'choose', options: { x: { write } }, default: 'x' }] }],
  }) as Block
  assert.deepEqual(problems([fake('shadcn.a', { '$root.style.hover.bg': '#12345680' })]), ['shadcn.a: #12345680 is no DANGER value'])
  assert.deepEqual(problems([fake('shadcn.b', { '$root.style.base.bg': { style: 'x' } })]), ['shadcn.b: a {"style": id} colour reference'])
})

test('the danger pair reads', () => {
  assert.ok(contrast(DANGER.ink, DANGER.bg) >= 4.5)
  assert.ok(contrast(DANGER.ink, DANGER.hover) >= 4.5)
})

test('the package exports no site-styles batch', async () => {
  assert.equal('tokens' in (await import('../src/index.ts')), false)
})
