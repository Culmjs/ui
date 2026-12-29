import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, isAsInserted, type Node } from '@culmjs/core'
import ui, { makePlugin } from '../src/index.ts'
import { everyComposition } from './fixture.ts'
// the checks read a page with each `has` entry merged into its base layer (core measure/unrolled.ts); resolveHas is not in core's public index
import { resolveHas } from '../../../node_modules/@culmjs/core/dist/document/has.js'

// Settings written by a function (not by core's `choose`), which leave a block not "as inserted": gap edited-allows (SOURCE.md). Nothing else may join them.
const EDITED: [block: RegExp, keys: string[]][] = [
  [/^shadcn\.(select|calendar)$/, []], // every setting
  [/^shadcn\.chart-/, ['trend', 'active']],
  [/^shadcn\.badge$/, ['icon']],
  [/^shadcn\.toggle$/, ['size', 'variant', 'icon', 'fill']],
  [/^shadcn\.toggle-group$/, ['size', 'variant', 'icons']],
  [/^shadcn\.shimmer$/, []], // gap shimmer-edited-allows: the once look's Replay
  [/^shadcn\.scroll-fade$/, []], // it has no allow entry to lose
]
const known = (block: string, keys: string[]) => EDITED.some(([re, ks]) => re.test(block) && (!ks.length || ks.some((k) => keys.includes(k))))

for (const style of ['new-york', 'nova', 'rhea'] as const) {
  test(`${style}: every block with every setting value is still as inserted, so its allow entries hold`, () => {
    const plugin = style === 'new-york' ? ui : makePlugin(style)
    const registry = createRegistry()
    registry.use(plugin)
    const edited = new Map<string, string>()
    for (const c of everyComposition(plugin)) {
      const r = insertBlock(registry, c.block as string, c.look as string, c.id as string)
      assert.ok(r.ok)
      let root: Node = r.root
      for (const [key, value] of Object.entries(c)) {
        if (key === 'block' || key === 'id' || key === 'look') continue
        const s = applySetting(registry, root, key, value as never)
        assert.ok(s.ok, `${c.block} ${key}`)
        root = s.root
      }
      const shell = resolveHas({ id: 'shell', kind: 'box', name: 'Shell', slot: {}, children: [root] }) as Node
      if (!isAsInserted(registry, shell.children![0], shell)) {
        const { block, id, look, ...set } = c
        if (!known(block as string, Object.keys(set))) edited.set(`${block} ${Object.keys(set).join(',')}`, `${look} ${JSON.stringify(set)}`)
      }
    }
    assert.deepEqual([...edited].map(([k, v]) => `${k} (${v})`), [])
  })
}
