import assert from 'node:assert/strict'
import test from 'node:test'
import { applySetting, createRegistry, insertBlock, isAsInserted } from '@culmjs/core'
import ui, { makePlugin } from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const insert = (look: string) => {
  const r = insertBlock(registry, 'shadcn.data-table', look, 'dt')
  assert.ok(r.ok)
  return r.root
}
const rtl = (root: ReturnType<typeof insert>, value: string) => {
  const r = applySetting(registry, root, 'rtl', value)
  assert.ok(r.ok)
  return r.root
}

test('shadcn.data-table rtl: turned to mirror and back to site leaves no trace, and applying a value twice turns once', () => {
  const plain = insert('default')
  const turned = rtl(plain, 'mirror')
  assert.notDeepEqual(turned, plain)
  assert.deepEqual(rtl(turned, 'mirror'), turned)
  assert.deepEqual(rtl(turned, 'site'), plain)
  assert.deepEqual(rtl(rtl(insert('rtl'), 'site'), 'mirror'), insert('rtl'))
})

test('shadcn.data-table rtl: neither value of the setting puts anything in the slot of the root', () => {
  for (const look of ['default', 'rtl'])
    for (const value of ['mirror', 'site']) assert.deepEqual(rtl(insert(look), value).slot, {}, `${look} ${value}`)
})

// the kit's allows (a 36 px button under the 44 px tap floor) cover a block only as inserted
test('shadcn.data-table rtl: with either value the block is still as inserted, in every style', () => {
  for (const style of ['new-york', 'nova', 'rhea'] as const) {
    const reg = createRegistry()
    reg.use(makePlugin(style))
    for (const look of ['default', 'rtl'])
      for (const value of ['mirror', 'site']) {
        const inserted = insertBlock(reg, 'shadcn.data-table', look, 'dt')
        assert.ok(inserted.ok)
        const set = applySetting(reg, inserted.root, 'rtl', value)
        assert.ok(set.ok, JSON.stringify(set))
        assert.ok(isAsInserted(reg, set.root), `${style} ${look} ${value}`)
      }
  }
})

// as live's two pages have it: 8 px between the filter and the Columns button in the right-to-left preview, none in the demo
test('shadcn.data-table rtl: the rtl look parts its toolbar by 8 px, the default look by none', () => {
  const gap = (n: ReturnType<typeof insert>): unknown => (n.id.endsWith('.bar') ? (n.style?.base as { gap?: number }).gap : n.children?.map(gap).find((g) => g !== undefined))
  assert.deepEqual(['default', 'rtl'].map((l) => gap(insert(l))), [0, 8])
})
