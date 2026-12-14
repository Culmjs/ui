import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (id = 'ac1'): Node => {
  const r = insertBlock(registry, 'shadcn.accordion', 'faq', id)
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

// A switch cannot drive this: a choose on a switch reads a string option key back, and !!'false' is true, so "off" reads as on.
test('group is a text setting: the default reads faq, a custom name writes all three items, empty clears them', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).group, 'faq')
  root = set(root, 'group', 'pricing')
  assert.equal(readSettings(registry, root).group, 'pricing')
  for (const d of root.children!) assert.equal(d.props?.name, 'pricing', d.id)
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok)
  assert.equal(page.html.match(/<details[^>]* name="pricing"/g)?.length, 3)
  root = set(root, 'group', '')
  assert.equal(readSettings(registry, root).group, undefined)
  for (const d of root.children!) assert.ok(!('name' in (d.props ?? {})), d.id)
  const open = compilePage(siteWith(root), 'home', { registry })
  assert.ok(open.ok)
  assert.equal(open.html.match(/<details/g)?.length, 3)
  assert.ok(!/<details[^>]* name=/.test(open.html), 'items open independently')
  root = set(root, 'group', 'faq')
  assert.equal(readSettings(registry, root).group, 'faq')
})

test('a group that breaks the name rule (1-32 lowercase letters, digits, dashes) fails validation', () => {
  for (const bad of ['Bad Name', 'UPPER', 'a'.repeat(33)]) {
    const r = applySetting(registry, inserted(), 'group', bad)
    assert.ok(r.ok, 'the setting writes it')
    assert.ok(validateSite(siteWith(r.root), registry).length > 0, bad)
  }
  assert.deepEqual(validateSite(siteWith(set(inserted(), 'group', 'a-1')), registry), [])
})

test('a fresh insert is as inserted, and so is a text change (question, answer, group)', () => {
  let root = inserted()
  assert.equal(isAsInserted(registry, root), true)
  for (const [k, v] of [['question1', 'Why?'], ['answer2', 'Because.'], ['group', 'pricing']] as const) {
    root = set(root, k, v)
    assert.equal(isAsInserted(registry, root), true, k)
  }
})

test('the look names no colour but line and a core one, and no hex', () => {
  for (const n of nodes(inserted())) {
    const b = n.style?.base
    if (b?.color !== undefined) assert.ok(COLOURS.includes(b.color as string), `${n.id}: ${b.color}`)
  }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

const profile = { kinds: ['column', 'details', 'text'], blocks: ['shadcn.accordion'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = { op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.accordion', look: 'faq', id: 'ac1' } as never

test('a surface with column, details, text and shadcn.accordion inserts it', () => {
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

test('a surface without shadcn.accordion in blocks refuses it with surface.block', () => {
  const made = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(made.ok)
  const r = made.surface.apply([op])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.block')
})

test('the shadcn.accordion guide names the tier, the kinds, the settings, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.accordion')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column, details and text kinds/.test(g), 'kinds')
  assert.ok(/question1\.\.3/.test(g) && /answer1\.\.3/.test(g) && /group/.test(g) && /its own group/.test(g) && /empty group/.test(g), 'settings')
  assert.ok(/1-32 lowercase letters, digits or dashes/.test(g), 'group name rule')
  assert.ok(/no script/i.test(g), 'no script')
})
