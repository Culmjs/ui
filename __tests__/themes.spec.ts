import test from 'node:test'
import assert from 'node:assert/strict'
import { checkLook, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { themes } from '../src/themes.ts'

const registry = createRegistry()
registry.use(ui)

test('five themes with the ids in order', () => {
  assert.deepEqual(
    themes.map((t) => t.id),
    ['ui-neutral', 'ui-blue', 'ui-green', 'ui-rose', 'ui-orange'],
  )
})

test('each theme uses system fonts and 10 px corners', () => {
  for (const t of themes) assert.deepEqual([t.headingFont, t.bodyFont, t.corners], ['sys:sans', 'sys:sans', 10], t.id)
})

test('each theme passes checkLook', () => {
  for (const t of themes) assert.deepEqual(checkLook(t), [], t.id)
})

test('each theme carries every block', () => {
  for (const t of themes) {
    const site = emptySite('t', t)
    const children: Node[] = (
      [['ui.button', 'default'], ['ui.card', 'plain'], ['ui.dialog', 'default']] as const
    ).map(([b, look], i) => {
      const r = insertBlock(registry, b, look, `b${i}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    })
    site.pages[0].root.children = children
    assert.deepEqual(validateSite(site, registry), [], t.id)
  }
})
