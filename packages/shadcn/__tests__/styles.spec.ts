import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry } from '@culmjs/core'
import ui, { makePlugin, NOT_YET } from '../src/index.ts'
import { buttonValues } from '../src/styles/button.ts'
import { cardValues } from '../src/styles/card.ts'
import { STYLES } from '../src/styles/index.ts'

// What the fan-out reads: the converted blocks, and the ones still New York in every style.
const CONVERTED = ['shadcn.button', 'shadcn.card']

test('NOT_YET and the converted blocks are every block, once', () => {
  assert.deepEqual([...CONVERTED, ...NOT_YET].sort(), (ui.blocks ?? []).map((b) => b.id).sort())
})

test('every style has a table for every converted block', () => {
  for (const s of STYLES) {
    assert.ok(buttonValues[s], `button ${s}`)
    assert.ok(cardValues[s], `card ${s}`)
  }
})

// core caps a plug-in at 32 colours; each style's palette is pinned at its own count.
const COLOURS: Record<string, number> = { 'new-york': 32 }
for (const s of STYLES) {
  test(`${s}: the plug-in registers, keeps every block id, and its palette is ${COLOURS[s]} colours`, () => {
    const plugin = makePlugin(s)
    assert.deepEqual((plugin.blocks ?? []).map((b) => b.id), (ui.blocks ?? []).map((b) => b.id))
    assert.equal(plugin.styles!.colors!.length, COLOURS[s])
    assert.ok(plugin.styles!.colors!.length <= 32)
    createRegistry().use(plugin)
  })
}

test('the default export is the New York plug-in', () => {
  assert.deepEqual(JSON.stringify(ui), JSON.stringify(makePlugin('new-york')))
})
