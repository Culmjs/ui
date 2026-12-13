import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'ac1'): Node => {
  const r = insertBlock(registry, 'ui.accordion', 'faq', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]

test('the faq look is a named column with an empty slot holding three details, each with a summary, the name faq, a chevron-end marker, a line bottom border and one body text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'FAQ')
  assert.deepEqual(root.slot, {})
  assert.deepEqual(root.children!.map((c) => c.id.replace(/^ac1\./, '')), ['i1', 'i2', 'i3'])
  for (const d of root.children!) {
    assert.equal(d.kind, 'details')
    assert.equal(d.props?.name, 'faq')
    assert.equal(d.props?.marker, 'chevron-end')
    assert.equal(typeof d.props?.summary, 'string')
    assert.deepEqual(d.style?.base?.borderBottom, { width: 1, color: 'line' })
    assert.equal(d.children!.length, 1)
    assert.equal(d.children![0].kind, 'text')
  }
  assert.deepEqual(root.children!.map((d) => d.children![0].id.replace(/^ac1\./, '')), ['i1b', 'i2b', 'i3b'])
})

test('the look validates on emptySite and compiles three named details with summaries and no script but the pointer script', () => {
  const site = siteWith(inserted())
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/<details/g)?.length, 3)
  assert.equal(page.html.match(/<details[^>]* name="faq"/g)?.length, 3)
  assert.equal(page.html.match(/<summary/g)?.length, 3)
  const scripts = page.html.match(/<script[^>]*>[\s\S]*?<\/script>/g) ?? []
  assert.equal(scripts.length, 1, 'only core\'s standard pointer script')
  assert.match(scripts[0], /data-s-pattern/)
  assert.ok(!/<details[^>]* open/.test(page.html), 'all three start closed')
})

test('question1..3 write the summaries and answer1..3 write the body words, each read back', () => {
  let root = inserted()
  for (const i of [1, 2, 3]) {
    root = set(root, `question${i}`, `Question ${i}?`)
    root = set(root, `answer${i}`, `Answer ${i}.`)
    assert.equal(readSettings(registry, root)[`question${i}`], `Question ${i}?`)
    assert.equal(readSettings(registry, root)[`answer${i}`], `Answer ${i}.`)
    assert.equal(find(root, `ac1.i${i}`)!.props?.summary, `Question ${i}?`)
    assert.deepEqual(find(root, `ac1.i${i}b`)!.props?.runs, [{ text: `Answer ${i}.` }])
  }
})

// A switch cannot drive this: a choose on a switch reads a string option key back, and !!'false' is true, so "off" reads as on. A select of one/many does.
test('single is a one/many select: the default reads one, many clears name on all three, one writes faq back', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).single, 'one')
  root = set(root, 'single', 'many')
  assert.equal(readSettings(registry, root).single, 'many')
  for (const d of root.children!) assert.ok(!('name' in (d.props ?? {})), d.id)
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok)
  assert.ok(!/ name="faq"/.test(page.html))
  root = set(root, 'single', 'one')
  assert.equal(readSettings(registry, root).single, 'one')
  for (const d of root.children!) assert.equal(d.props?.name, 'faq')
  assert.equal(applySetting(registry, root, 'single', 'both').ok, false, 'an option outside one/many is refused')
})

test('the look names no colour but line and a core one, and no hex', () => {
  for (const n of nodes(inserted())) {
    const b = n.style?.base
    if (b?.color !== undefined) assert.ok(COLOURS.includes(b.color as string), `${n.id}: ${b.color}`)
  }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

const profile = { kinds: ['column', 'details', 'text'], blocks: ['ui.accordion'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'ui.accordion', look: 'faq', id: 'ac1' } as never

test('a surface with column, details, text and ui.accordion inserts it', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const r = made.surface.apply([op])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
})

test('a surface without the details kind refuses with surface.kind', () => {
  const made = createSurface({ registry, profile: { ...profile, kinds: ['column', 'text'] }, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.kind')
})

test('a surface without ui.accordion in blocks refuses it with surface.block', () => {
  const made = createSurface({ registry, profile: { ...profile, blocks: ['ui.button'] }, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.block')
})

test('the ui.accordion guide names the tier, the kinds, the settings, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'ui.accordion')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column, details and text kinds/.test(g), 'kinds')
  assert.ok(/question1\.\.3/.test(g) && /answer1\.\.3/.test(g) && /single/.test(g), 'settings')
  assert.ok(/no script/i.test(g), 'no script')
})
