import assert from 'node:assert/strict'
import test from 'node:test'
import { applySetting, createRegistry, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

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

test('shadcn.data-table rtl: a row put into a mirrored table is turned when mirror is set again, and the others are left', () => {
  const rows = (root: ReturnType<typeof insert>) => {
    let found: NonNullable<ReturnType<typeof insert>['children']> | undefined
    const walk = (n: ReturnType<typeof insert>) => {
      if (n.children?.some((c) => c.id.endsWith('r1'))) found = n.children
      else n.children?.forEach(walk)
    }
    walk(root)
    assert.ok(found)
    return found
  }
  const turned = rtl(insert('default'), 'mirror')
  const added = structuredClone(turned)
  const at = rows(added).findIndex((c) => c.id.endsWith('r1'))
  rows(added)[at] = structuredClone(rows(insert('default'))[at]!)
  assert.notDeepEqual(added, turned)
  assert.deepEqual(rtl(added, 'mirror'), turned)
})

test('shadcn.data-table rtl: neither value of the setting puts anything in the slot of the root', () => {
  for (const look of ['default', 'rtl'])
    for (const value of ['mirror', 'site']) assert.deepEqual(rtl(insert(look), value).slot, {}, `${look} ${value}`)
})
