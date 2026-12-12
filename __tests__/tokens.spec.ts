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

// Everything a block can put on a page: its look trees and the values its `choose` options write.
const parts = (b: NonNullable<typeof ui.blocks>[number]): unknown[] => [
  ...b.looks.map(l => l.tree),
  ...(b.settings ?? []).flatMap(s => (s.actions ?? []).flatMap(a => (a.do === 'choose' ? Object.values(a.options).map(o => o.write) : []))),
]

test('every block colour is a core token or a DANGER value', () => {
  const allowed = new Set<string>(Object.values(DANGER))
  for (const b of ui.blocks!) {
    for (const p of parts(b)) {
      const json = JSON.stringify(p)
      assert.ok(!/\{"style":"/.test(json), `${b.id}: a {"style": id} colour reference`)
      for (const hex of json.match(/#[0-9a-fA-F]{6}\b/g) ?? []) assert.ok(allowed.has(hex), `${b.id}: ${hex} is no DANGER value`)
    }
  }
})

test('the danger pair reads', () => {
  assert.ok(contrast(DANGER.ink, DANGER.bg) >= 4.5)
  assert.ok(contrast(DANGER.ink, DANGER.hover) >= 4.5)
})

test('the package exports no site-styles batch', async () => {
  assert.equal('tokens' in (await import('../src/index.ts')), false)
})
