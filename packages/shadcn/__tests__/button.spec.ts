import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  applySetting,
  createRegistry,
  emptySite,
  insertBlock,
  isAsInserted,
  memoryStore,
  readSettings,
  validateSite,
} from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import ui from '../src/index.ts'

const LOOK: Look = {
  id: 'plain',
  name: 'Plain',
  family: 'Minimal',
  brand: '#2255aa',
  ink: '#111111',
  bg: '#ffffff',
  headingFont: 'sys:serif',
  bodyFont: 'sys:sans',
  corners: 4,
  dark: 'auto',
}

const registry = createRegistry()
registry.use(ui)

const inserted = (): Node => {
  const r = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

test('the registry takes the dotted block id and insertBlock returns a button', () => {
  assert.equal(registry.block('shadcn.button')?.id, 'shadcn.button')
  const root = inserted()
  assert.equal(root.kind, 'button')
  assert.equal(root.id, 'b1')
})

test('variant outline changes bg, border and the hover layer in one step', () => {
  const before = inserted()
  const after = set(before, 'variant', 'outline')
  assert.notDeepEqual(after.style?.base?.bg, before.style?.base?.bg)
  assert.equal(before.style?.base?.border, undefined)
  assert.ok(after.style?.base?.border)
  assert.notDeepEqual(after.style?.hover?.bg, before.style?.hover?.bg)
  assert.equal(before.style?.hover?.opacity, 0.9)
  assert.equal(after.style?.hover?.opacity, undefined)
  assert.equal(readSettings(registry, after).variant, 'outline')
})

test('variant default after outline leaves nothing outline wrote', () => {
  const before = inserted()
  const back = set(set(before, 'variant', 'outline'), 'variant', 'default')
  assert.equal(back.style?.base?.border, undefined)
  assert.deepEqual(back, before)
  assert.ok(isAsInserted(registry, back))
})

test('every variant and size, default included, reads back', () => {
  for (const v of ['default', 'secondary', 'outline', 'ghost', 'destructive'])
    assert.equal(readSettings(registry, set(inserted(), 'variant', v)).variant, v)
  for (const s of ['sm', 'md', 'lg'])
    assert.equal(readSettings(registry, set(inserted(), 'size', s)).size, s)
  const fresh = readSettings(registry, inserted())
  assert.equal(fresh.variant, 'default')
  assert.equal(fresh.size, 'md')
})

// pins defect: a hand edit reads back as 'default' instead of none; flip when Phase 2 fixes it
test('a hand edit of one written value makes the variant read back as the default', () => {
  const root = set(inserted(), 'variant', 'outline')
  root.style!.base!.bg = '#123456'
  // No option matches, so choose falls back to its default: a hand edit reads as 'default', not as none.
  assert.equal(readSettings(registry, root).variant, 'default')
})

// A slot written here would be kept as is by insertBlock and refused under a grid or a free parent; width fit keeps the button off the full width.
test('the root is as wide as its label and has an empty slot, so a column does not stretch it', () => {
  assert.deepEqual(inserted().slot, {})
  assert.equal(inserted().style?.base?.width, 'fit')
})

test('insertBlock places it under a column, a row, a grid and a free parent', async () => {
  const site = emptySite('Ada', LOOK)
  const kids = ['column', 'row', 'grid', 'free'].map((kind) => ({ id: `p${kind}`, kind, name: kind, slot: { grow: 0, align: 'stretch' }, children: [] }) as unknown as Node)
  site.pages[0].root.children = kids
  const store = memoryStore({ ada: site })
  const r = await apply(store, registry, {
    site: 'ada',
    baseRevision: 0,
    key: 'k1',
    ops: kids.map((k) => ({ op: 'insertBlock', tree: { page: site.pages[0].id }, parent: k.id, index: 0, block: 'shadcn.button', look: 'default', id: `b${k.kind}` }) as never),
  })
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r))
})

test('sm carries a 44 px phone min height and the other sizes clear it', () => {
  const sm = set(inserted(), 'size', 'sm')
  assert.deepEqual(sm.style?.phone?.minHeight, { n: 44, unit: 'px' })
  assert.equal(readSettings(registry, sm).size, 'sm')
  for (const s of ['md', 'lg']) assert.equal(set(sm, 'size', s).style?.phone?.minHeight, undefined)
  assert.ok(isAsInserted(registry, set(sm, 'size', 'md')))
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [sm]
  assert.deepEqual(validateSite(site, registry), [])
})

test('size changes do not disturb the variant, and the reverse', () => {
  const root = set(set(inserted(), 'variant', 'destructive'), 'size', 'lg')
  assert.deepEqual(
    [readSettings(registry, root).variant, readSettings(registry, root).size],
    ['destructive', 'lg'],
  )
})

test('label and link are written and read back', () => {
  const root = set(set(inserted(), 'label', 'Get started'), 'link', { url: '/start' })
  assert.deepEqual(root.props?.link, { url: '/start' })
  const s = readSettings(registry, root)
  assert.equal(s.label, 'Get started')
  assert.deepEqual(s.link, { url: '/start' })
})

test('a blank site holding the block validates clean', () => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [set(inserted(), 'variant', 'outline')]
  assert.deepEqual(validateSite(site, registry), [])
})
