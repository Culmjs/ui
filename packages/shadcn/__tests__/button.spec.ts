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
  assert.deepEqual(before.style?.hover, { bg: { style: 'shadcn-primary', alpha: 0.9 } })
  assert.deepEqual(after.style?.hover, { bg: { style: 'shadcn-accent' }, color: { style: 'shadcn-accent-foreground' } })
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
  for (const v of ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])
    assert.equal(readSettings(registry, set(inserted(), 'variant', v)).variant, v)
  for (const s of ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])
    assert.equal(readSettings(registry, set(inserted(), 'size', s)).size, s)
  const fresh = readSettings(registry, inserted())
  assert.equal(fresh.variant, 'default')
  assert.equal(fresh.size, 'default')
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

// shadcn's heights: h-9, h-6, h-8, h-10, size-9, size-6, size-8, size-10. No size writes a phone layer: a default button is 36 px at 390.
test('the eight sizes have shadcn heights and no phone layer, and every size reads back after the others', () => {
  const heights = { default: 36, xs: 24, sm: 32, lg: 40, icon: 36, 'icon-xs': 24, 'icon-sm': 32, 'icon-lg': 40 }
  for (const [size, h] of Object.entries(heights)) {
    const root = set(set(inserted(), 'size', 'lg'), 'size', size)
    assert.deepEqual(root.style?.base?.height, { n: h, unit: 'px' }, size)
    assert.equal(root.style?.phone, undefined, size)
    assert.deepEqual(root.style?.base?.width, size.startsWith('icon') ? { n: h, unit: 'px' } : 'fit', size)
  }
  assert.ok(isAsInserted(registry, set(set(inserted(), 'size', 'icon-xs'), 'size', 'default')))
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [set(inserted(), 'size', 'xs')]
  assert.deepEqual(validateSite(site, registry), [])
})

test('the variants use palette colours, an opacity entry for a hover, and the tint constants for destructive', () => {
  const v = (name: string) => set(inserted(), 'variant', name).style!
  assert.deepEqual(v('secondary').hover, { bg: { style: 'shadcn-secondary', alpha: 0.8 } })
  assert.deepEqual(v('outline').dark, { bg: { style: 'shadcn-input', alpha: 0.3 }, borderColor: { style: 'shadcn-input' } })
  // Tailwind lists the ring before the shadow (ring-[3px] shadow-xs), and the first layer is on top: the other order differs by 75 px in the gate.
  assert.deepEqual(v('outline').focus?.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: { style: 'shadcn-ring', alpha: 0.5 } }, { style: 'shadcn-shadow-xs' }])
  assert.deepEqual(v('outline').focus?.borderColor, { style: 'shadcn-ring' })
  assert.equal(v('destructive').hover?.bg, '#e7000be6')
  assert.equal(v('destructive').dark?.bg, '#ff646799')
  assert.deepEqual(v('link').hover, { underline: true })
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

// shadcn's button is transition-all (Tailwind's 150 ms, cubic-bezier(0.4,0,0.2,1)); core's `smooth` is that curve (style/decl.ts EASES).
test("styleOf carries shadcn's transition-all, and every variant and size keeps it", async () => {
  const { styleOf, VARIANTS } = await import('../src/blocks/button.ts')
  const want = { what: 'all', ms: 150, ease: 'smooth' }
  for (const v of VARIANTS) assert.deepEqual(styleOf(v, 'icon-lg').base?.transition, want, v)
  assert.deepEqual(set(inserted(), 'variant', 'outline').style?.base?.transition, want)
})

test('an icon size writes iconOnly and the star icon; any other size takes both away', () => {
  for (const s of ['icon', 'icon-xs', 'icon-sm', 'icon-lg']) {
    const root = set(inserted(), 'size', s)
    assert.equal(root.props?.iconOnly, true, s)
    assert.equal(root.props?.icon, 'star', s)
    assert.equal(readSettings(registry, root).size, s)
  }
  const back = set(set(inserted(), 'size', 'icon'), 'size', 'default')
  assert.equal(back.props?.iconOnly, undefined)
  assert.equal(back.props?.icon, undefined)
  assert.deepEqual(back, inserted())
})

test('the icon setting writes a core icon name and reads back; a block-only name is refused', async () => {
  // core does not export its ICONS table, so the test reads it from the installed package by path
  const names = Object.keys((await import(new URL('../../../node_modules/@culmjs/core/dist/compile/icons.js', import.meta.url).href)).ICONS)
  const setting = registry.block('shadcn.button')!.settings!.find((s) => s.key === 'icon')!
  assert.equal(setting.type, 'select')
  assert.ok(setting.options!.length > 10)
  for (const o of setting.options!) assert.ok(o.value === '' || names.includes(o.value), o.value)
  const root = set(set(inserted(), 'size', 'icon-lg'), 'icon', 'plus')
  assert.equal(root.props?.icon, 'plus')
  assert.equal(readSettings(registry, root).icon, 'plus')
  // a changed icon leaves the size reading as the icon size
  assert.equal(readSettings(registry, root).size, 'icon-lg')
})

// core's `choose` clears every path any option writes before writing the chosen one, so a size change clears the icon (plain data cannot say "star only if empty"): pinned, with the size reading back whatever the icon is.
test('a text button with an icon reads back its size; a size change clears the icon, and the icon setting restores it', () => {
  for (const icon of ['mail', 'plus', 'star']) {
    const text = set(set(inserted(), 'size', 'sm'), 'icon', icon)
    assert.equal(readSettings(registry, text).size, 'sm', icon)
    assert.equal(text.props?.iconOnly, undefined)
    assert.equal(set(text, 'size', 'lg').props?.icon, undefined)
    for (const s of ['icon', 'icon-xs', 'icon-sm', 'icon-lg']) assert.equal(readSettings(registry, set(text, 'size', s)).size, s, s)
  }
  assert.equal(set(set(set(inserted(), 'size', 'icon'), 'icon', 'mail'), 'icon', '').props?.icon, undefined)
})
