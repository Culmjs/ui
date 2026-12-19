import test from 'node:test'
import assert from 'node:assert/strict'
import ui from '../src/index.ts'
import { DESTRUCTIVE_TINT, OVERLAY, palette, SONNER_DESCRIPTION, SONNER_SHADOW, TRANSPARENT } from '../src/palette.ts'

type Block = NonNullable<typeof ui.blocks>[number]

// Everything a block can put on a page: its look trees and the values its `choose` options write.
const parts = (b: Block): unknown[] => [
  ...b.looks.map(l => l.tree),
  ...(b.settings ?? []).flatMap(s => (s.actions ?? []).flatMap(a => (a.do === 'choose' ? Object.values(a.options).map(o => o.write) : []))),
]

// Every colour problem in the blocks, each naming the block and the value.
const problems = (blocks: Block[]): string[] => {
  // `text-white` is Tailwind's #fff, not a theme variable; #000000 is the drawer demo's chart fill (`hsl(var(--foreground))` is invalid over the v4 oklch variables, so shadcn's own page draws it black); #0000001a is Tailwind's black/10 inside the menus' shadow-md (the palette holds shadow-xs, -sm and -lg only: palette.ts is a hot file, so the menu writes the two layers itself)
  const allowed = new Set<string>(['#ffffff', '#000000', '#0000001a', TRANSPARENT, OVERLAY, SONNER_SHADOW, SONNER_DESCRIPTION.light, SONNER_DESCRIPTION.dark, ...Object.values(DESTRUCTIVE_TINT).flatMap(t => [t.light, t.dark])])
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
