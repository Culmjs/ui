import test from 'node:test'
import assert from 'node:assert/strict'
import ui from '../src/index.ts'
import { BLUE_500 } from '../src/blocks/icon-shape.ts'
import { PAGE_HEX } from '../src/blocks/chart-rows.ts'
import { CHART_AXIS, CHART_GREY, DESTRUCTIVE_TINT, OVERLAY, RING_ELSEWHERE, palette, SONNER_DESCRIPTION, SHIKI, SONNER_SHADOW, TRANSPARENT } from '../src/palette.ts'

type Block = NonNullable<typeof ui.blocks>[number]

// Everything a block can put on a page: its look trees and the values its `choose` options write.
const parts = (b: Block): unknown[] => [
  ...b.looks.map(l => l.tree),
  ...(b.settings ?? []).flatMap(s => (s.actions ?? []).flatMap(a => (a.do === 'choose' ? Object.values(a.options).map(o => o.write) : []))),
]

// Every colour problem in the blocks, each naming the block and the value.
const problems = (blocks: Block[]): string[] => {
  // `text-white` is Tailwind's #fff, not a theme variable
  // #fffffff9: the unchecked switch thumb, 250,250,250 over shadcn's dark track and white over the light one (blocks/tick.ts)
  // BLUE_500: New York's pressed toggle icon, Tailwind's blue-500 (the palette has no blue token)
  // PAGE_HEX: the literal blues of the chart component page's examples (blocks/chart-rows.ts)
  const allowed = new Set<string>([RING_ELSEWHERE.shadow[0].color, '#ffffff', '#fffffff9', '#000000', '#0000001a', BLUE_500, ...PAGE_HEX, CHART_AXIS, CHART_GREY, TRANSPARENT, OVERLAY, SONNER_SHADOW, SONNER_DESCRIPTION.light, SONNER_DESCRIPTION.dark, ...Object.values(SHIKI).flat(), ...Object.values(DESTRUCTIVE_TINT).flatMap(t => [t.light, t.dark])])
  const styles = new Set([...palette.colors!, ...palette.shadows!].map(x => x.id))
  return blocks.flatMap(b =>
    parts(b).flatMap(p => {
      const json = JSON.stringify(p) ?? '' // a remove-only option writes nothing
      const hex = json.match(/#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?(?![0-9a-fA-F])/g) ?? []
      return [
        ...[...json.matchAll(/\{"style":"([^"]*)"\}/g)].filter(m => !styles.has(m[1])).map(m => `${b.id}: {"style":"${m[1]}"} is no shadcn-* palette colour`),
        ...hex.filter(h => !allowed.has(h)).map(h => `${b.id}: ${h} is no white, TRANSPARENT, OVERLAY or DESTRUCTIVE_TINT value`),
      ]
    }),
  )
}

test('every block colour is a core colour, white, a shadcn-* style, OVERLAY, or a DESTRUCTIVE_TINT value', () => {
  assert.deepEqual(problems(ui.blocks!), [])
})

test('the scan reports a stray literal and an unknown style reference, and lets the allowed ones through', () => {
  const fake = (id: string, write: Record<string, unknown>): Block => ({
    id,
    version: 1,
    name: id,
    category: 'actions',
    looks: [{ id: 'default', name: 'Default', tree: { id: 'root', kind: 'button', name: 'B', slot: {}, props: {}, style: { base: {} } } }],
    settings: [{ key: 'v', label: 'V', type: 'select', options: [], actions: [{ do: 'choose', options: { x: { write } }, default: 'x' }] }],
  }) as Block
  assert.deepEqual(problems([fake('shadcn.a', { '$root.style.hover.bg': '#12345680' })]), ['shadcn.a: #12345680 is no white, TRANSPARENT, OVERLAY or DESTRUCTIVE_TINT value'])
  assert.deepEqual(problems([fake('shadcn.b', { '$root.style.base.bg': { style: 'x' } })]), ['shadcn.b: {"style":"x"} is no shadcn-* palette colour'])
  assert.deepEqual(problems([fake('shadcn.c', { '$root.style.base.bg': { style: 'shadcn-nope' } })]), ['shadcn.c: {"style":"shadcn-nope"} is no shadcn-* palette colour'])
  assert.deepEqual(problems([fake('shadcn.d', { '$root.style.base.bg': { style: 'shadcn-primary' }, '$root.style.hover.bg': DESTRUCTIVE_TINT[20].light, '$root.style.dark.bg': DESTRUCTIVE_TINT[20].dark, '$root.style.base.border': OVERLAY })]), [])
})

test('the package exports no site-styles batch', async () => {
  assert.equal('tokens' in (await import('../src/index.ts')), false)
})
