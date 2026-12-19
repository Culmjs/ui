import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, readSettings } from '@culmjs/core'
import type { Node, Setting } from '@culmjs/core'
import { CONVERTED, makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// A style is chosen once (README, Styles): the settings of a converted block read back in its own style, and changing style means inserting the block again.
// For every converted block, in every style, in every look: each setting the look has is set to a value and read back as that value. A setting whose `choose` options are the style's own
// layers (the button's variant and size) fails here if the style's options do not round-trip.
const sample = (s: Setting): unknown[] =>
  s.type === 'select' ? (s.options ?? []).map((o) => o.value) : s.type === 'link' ? [{ page: '/about' }] : s.type === 'text' ? ['Sample'] : []

for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  for (const id of CONVERTED) {
    const def = registry.block(id)!
    for (const look of def.looks) {
      test(`${id} in ${style}, look ${look.id}: every setting reads back what was set`, () => {
        const r = insertBlock(registry, id, look.id, 'x')
        assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
        const present = Object.keys(readSettings(registry, r.root))
        // a block with no settings (the spinner) has nothing to read
        assert.ok(present.length > 0 || !def.settings?.length, `${id} ${look.id} reads no setting at all`)
        for (const setting of def.settings ?? []) {
          // a `show` has no read-back (the card's showFooter), and a setting the look lacks is not read
          if (!present.includes(setting.key) || !setting.actions?.length || setting.actions.every((a) => a.do === 'show')) continue
          for (const value of sample(setting)) {
            const s = applySetting(registry, r.root as Node, setting.key, value as string)
            assert.ok(s.ok, `${id} ${look.id}: ${setting.key} = ${JSON.stringify(value)}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
            assert.deepEqual((readSettings(registry, s.root) as Record<string, unknown>)[setting.key], value, `${id} in ${style}, ${look.id}: ${setting.key} = ${JSON.stringify(value)}`)
          }
        }
      })
    }
  }
}
