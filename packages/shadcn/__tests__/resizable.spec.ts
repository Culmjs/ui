import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { LOOK } from './fixture.ts'
import { chartRtlMeasure } from '../src/blocks/chart-rtl.ts'

const registry = createRegistry()
registry.use(makePlugin())
const insert = (look: string) => {
  const r = insertBlock(registry, 'shadcn.resizable', look, 'x')
  assert.ok(r.ok)
  return r.root
}
const set = (root: Node, key: string, value: string) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, JSON.stringify(r))
  return r.root
}
const all = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(all)]
const hits = (dir: 'ltr' | 'rtl', root: Node) => chartRtlMeasure.checks!({ dir, trees: [root] } as never).map((h) => h.rule)

test('resizable: limits and name reach the handles of every look', () => {
  for (const look of ['default', 'handle', 'vertical', 'rtl']) {
    const root = set(set(set(insert(look), 'min', '20'), 'max', '70'), 'name', 'Ziehen')
    const handles = all(root).filter((n) => n.kind === 'island').map((n) => n.props!.settings as Record<string, string>)
    assert.deepEqual(handles[0], { name: 'Ziehen', min: '20', max: '70' }, look)
    assert.ok(handles.every((h) => h.name === 'Ziehen'), look)
  }
})

test('resizable: the rtl look is for a left-to-right site until it is set to read as the site does, and culm check says so', () => {
  const drawn = insert('rtl')
  assert.deepEqual(drawn.children![0]!.children!.map((n) => n.style!.base!.order), [0, -1, -2])
  assert.deepEqual(hits('rtl', drawn), ['resizable-rtl'])
  assert.deepEqual(hits('ltr', drawn), [])
  const site = set(drawn, 'rtl', 'site')
  assert.ok(site.children![0]!.children!.every((n) => !n.style?.base?.order))
  assert.deepEqual(hits('rtl', site), [])
  // the other looks read as the site does from the start; a column's panels are never reordered
  assert.deepEqual(hits('rtl', insert('default')), [])
  assert.ok(set(insert('vertical'), 'rtl', 'mirror').children![0]!.children!.every((n) => !n.style?.base?.order))
  // and a column, where it would do nothing, is not offered it
  assert.ok(!('rtl' in readSettings(registry, insert('vertical'))))
  assert.equal(readSettings(registry, insert('default')).rtl, 'site')
})

test('resizable: the labels and the guide say whose min and max they are', () => {
  const def = registry.block('shadcn.resizable')!
  const label = (key: string) => def.settings!.find((s) => s.key === key)!.label
  assert.match(label('min'), /either panel beside the main handle/)
  assert.match(label('max'), /first panel beside the main handle/)
  assert.match(def.guide!, /min \(either panel beside the main handle, percent\), max \(the first\)/)
  assert.match(def.guide!, /Long content: shadcn\.scroll-area at the panel's height/)
  assert.match(def.guide!, /remove Panel content, insert into Panel .*; inside Panel content it is centred/)
  assert.match(def.guide!, /A handle you add is unlimited unless its island settings say min and max/)
})

// a setting that writes may take a node's own words with it: every look and value, and each set back, must still be a page
test('resizable: every look and setting value compiles, also set back, in a box in a section, in every style', () => {
  const fails: string[] = []
  for (const style of STYLES) {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const def = registry.block('shadcn.resizable')!
    for (const look of def.looks) {
      const r = insertBlock(registry, def.id, look.id, 'x')
      assert.ok(r.ok)
      const compiles = (root: Node, what: string) => {
        const site = emptySite('Ada', LOOK)
        const hold = (id: string, kind: string, children: Node[]) => ({ id, kind, name: id, slot: {}, children }) as Node
        site.pages[0]!.root.children = [hold('section', 'column', [hold('box', 'box', [root])])]
        const problems = validateSite(site, registry)
        const out = problems.length ? undefined : compilePage(site, 'home', { registry })
        if (!out?.ok) fails.push(`${style} ${look.id} ${what}: ${JSON.stringify(problems[0] ?? out)}`)
      }
      compiles(r.root, 'as inserted')
      for (const s of def.settings!) {
        for (const value of s.type === 'select' ? s.options!.map((o) => o.value) : s.type === 'switch' ? [true, false] : ['Sample']) {
          let root: Node = r.root
          for (const v of [value, readSettings(registry, r.root)[s.key] as unknown, value]) {
            if (v === undefined) continue
            const next = applySetting(registry, root, s.key, v as string)
            assert.ok(next.ok, `${style} ${look.id} ${s.key}=${v}`)
            compiles((root = next.root), `${s.key}=${v}`)
          }
        }
      }
    }
  }
  assert.deepEqual(fails, [])
})

test('resizable: the owner\'s card or form takes the place of a Panel content box, in a box in a section, in every style', () => {
  for (const style of STYLES) {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const [block, look] of [['shadcn.card', 'with-footer'], ['shadcn.form', 'contact']] as const) {
      const r = insertBlock(registry, 'shadcn.resizable', 'default', 'x')
      const own = insertBlock(registry, block, look, 'y')
      assert.ok(r.ok && own.ok, `${style} ${block}`)
      const panel = all(r.root).find((n) => n.name === 'Panel')!
      assert.equal(panel.children![0]!.name, 'Panel content')
      panel.children = [own.root]
      const site = emptySite('Ada', LOOK)
      const hold = (id: string, kind: string, children: Node[]) => ({ id, kind, name: id, slot: {}, children }) as Node
      site.pages[0]!.root.children = [hold('section', 'column', [hold('box', 'box', [r.root])])]
      assert.deepEqual(validateSite(site, registry), [], `${style} ${block}`)
      assert.ok(compilePage(site, 'home', { registry }).ok, `${style} ${block}`)
    }
  }
})

// drawn from the right, every box starts at the right of its panel; as the site reads, the writing direction does it
test('resizable: the rtl setting moves the Panel content boxes to the panel\'s start', () => {
  const aligns = (root: Node) => all(root).filter((n) => n.name === 'Panel content').map((n) => (n.slot as { align?: string }).align)
  for (const look of ['default', 'handle', 'rtl']) {
    const n = insert(look)
    const mirrored = set(n, 'rtl', 'mirror')
    assert.ok(aligns(mirrored).length >= 2 && aligns(mirrored).every((a) => a === 'end'), look)
    assert.ok(aligns(set(mirrored, 'rtl', 'site')).every((a) => a === undefined), look)
  }
})

test('gap resizable-edited-allows: a panel with a block of the owner is not as inserted, so the grip loses its allow', () => {
  const root = insert('handle')
  assert.ok(isAsInserted(registry, root))
  root.children![0]!.children![0]!.children = [{ id: 'mine', kind: 'text', text: 'mine' } as never]
  assert.ok(!isAsInserted(registry, root), 'core keeps allows with owner content: close resizable-edited-allows')
})

// shadcn's sources (resizable-demo, -demo-with-handle): new-york's demo has no grips, nova's and rhea's docs page draws them
test('resizable: new-york\'s default look has no grips until the setting `grip` is on; a panel clips and stretches what stands in it', () => {
  const hidden = (n: Node, id: string) => !!all(n).find((x) => x.id.endsWith(`.${id}`))!.style?.base?.hidden
  for (const style of STYLES) {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const insert = (look: string) => {
      const r = insertBlock(registry, 'shadcn.resizable', look, 'x')
      assert.ok(r.ok)
      return r.root
    }
    const root = insert('default')
    assert.equal(hidden(root, 'h1g'), style === 'new-york', style)
    assert.equal(readSettings(registry, root).grip, style !== 'new-york', style)
    const on = applySetting(registry, root, 'grip', true)
    assert.ok(on.ok)
    assert.ok(!hidden(on.root, 'h1g') && !hidden(on.root, 'h2g'), style)
    assert.equal(hidden(insert('handle'), 'h1g'), false, style)
    const panels = all(root).filter((n) => /\.[ep]\d$/.test(n.id))
    assert.equal(panels.length, 4, style)
    for (const p of panels) {
      assert.equal(p.style!.base!.overflow, 'clip', `${style} ${p.id}`)
      if (p.name !== 'Panel') continue
      assert.equal(p.style!.base!.align, 'stretch', `${style} ${p.id}`)
      // what takes the box's place stands at the top; the kit's word is centred by its box
      assert.equal(p.style!.base!.justify, undefined, `${style} ${p.id}`)
      assert.deepEqual([p.children![0]!.name, p.children![0]!.style!.base!.justify, p.children![0]!.style!.base!.align], ['Panel content', 'center', 'center'])
    }
  }
})
