import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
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

test('the faq look is a named column with an empty slot holding three details, each with a summary, the name faq, the chevron marker, and one body text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'FAQ')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.gap, 0)
  assert.deepEqual(root.children!.map((c) => c.id.replace(/^ac1\./, '')), ['i1', 'i2', 'i3'])
  for (const d of root.children!) {
    assert.equal(d.kind, 'details')
    assert.equal(d.props?.name, 'faq')
    // core's chevron wedge, not lucide's glyph (gap accordion-chevron)
    assert.equal(d.props?.marker, 'chevron')
    assert.equal(typeof d.props?.summary, 'string')
    assert.equal(d.children!.length, 1)
    assert.equal(d.children![0].kind, 'text')
  }
  assert.deepEqual(root.children!.map((d) => d.children![0].id.replace(/^ac1\./, '')), ['i1b', 'i2b', 'i3b'])
})

// AccordionItem is `border-b last:border-b-0`; AccordionTrigger `py-4 text-sm font-medium hover:underline`; AccordionContent `text-sm` over `pt-0 pb-4`
test('each item is shadcn\'s: border-b on all but the last, the trigger\'s py-4 and 14 over 20 text at weight 500, an underline on hover, and the answer at weight 400 with a 16 px gap above it', () => {
  const [a, b, c] = inserted().children!
  for (const d of [a, b]) assert.deepEqual(d.style?.base?.borderBottom, { width: 1, color: { style: 'shadcn-border' } })
  assert.equal(c.style?.base?.borderBottom, undefined)
  for (const d of [a, b, c]) {
    assert.deepEqual(d.style?.base?.padding, [16, 0, 16, 0])
    assert.deepEqual([d.style?.base?.size, d.style?.base?.lineHeight, d.style?.base?.weight], [14, 20 / 14, 500])
    assert.deepEqual(d.style?.hover, { underline: true })
    const answer = d.children![0].style!.base!
    assert.deepEqual([answer.size, answer.lineHeight, answer.weight, answer.padding], [14, 20 / 14, 400, [16, 0, 0, 0]])
  }
})

// the underline of the hover layer is text-decoration on the item, which a block child inherits: a floated answer is outside it (gap accordion-hover-region keeps the rest: the pointer on the answer still underlines the summary)
test('the answer floats and the item contains the float, so the hover underline stays on the summary', () => {
  for (const d of inserted().children!) {
    assert.equal(d.children![0].style?.base?.float, 'start')
    assert.equal(d.children![0].style?.base?.width, 'fill')
    assert.equal(d.style?.base?.overflow, 'scroll-y')
  }
  const css = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(css.ok)
  assert.ok(/text-decoration:underline/.test(css.css), 'the hover layer writes an underline')
  assert.ok(/float:inline-start/.test(css.css), 'the answer floats')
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

test('the look names palette colours only (shadcn-border, shadcn-foreground), and no hex', () => {
  for (const n of nodes(inserted())) {
    for (const v of [n.style?.base?.color, (n.style?.base?.borderBottom as { color?: unknown } | undefined)?.color]) {
      if (v !== undefined) assert.ok(/^shadcn-(border|foreground)$/.test((v as { style: string }).style), `${n.id}: ${JSON.stringify(v)}`)
    }
  }
  assert.ok(!JSON.stringify(inserted()).includes('#'))
})

test('the accordion has no button, so it needs no tap-target allow', () => {
  assert.ok(!nodes(inserted()).some((n) => n.kind === 'button'))
  assert.ok(!ui.allow!.some((a) => a.block === 'shadcn.accordion'))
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

test("each item transitions all over 200 ms and slides its answer (core beta10's opening: the slide takes the transition's one ms, so the item's own transition-all is 200 where the trigger's is 150)", () => {
  const items = inserted().children!
  assert.equal(items.length, 3)
  for (const d of items) assert.deepEqual(d.style?.base?.transition, { what: 'all', ms: 200, ease: 'out', opening: true }, d.id)
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.css, /::details-content\{display:flow-root;height:0;overflow:clip;transition:height 200ms cubic-bezier\(0,0,0\.2,1\) 0ms/)
})

// core draws the wedge in `summary::after` and turns it over in `[open]` (compile/stylesRules.ts:285-286); markerMs is its transition (compile/stylesRules.ts:274-276), as the trigger's `transition-transform duration-200` is
test('each item draws a chevron that rotates 180° over 200 ms when opened', () => {
  for (const d of inserted().children!) assert.deepEqual([d.props?.marker, d.props?.markerMs], ['chevron', 200], d.id)
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.css, /summary::after\{content:"";[^}]*transform:rotate\(45deg\);transition-property:transform;transition-duration:200ms\}/)
  assert.match(page.css, /\[open\]>summary::after\{transform:rotate\(225deg\)\}/)
})

test('setting open=2 starts the second item open', () => {
  let root = inserted()
  assert.equal(readSettings(registry, root).open, 'none')
  for (const [v, want] of [['2', [false, true, false]], ['1', [true, false, false]], ['3', [false, false, true]], ['none', [false, false, false]]] as const) {
    root = set(root, 'open', v)
    assert.equal(readSettings(registry, root).open, v)
    assert.deepEqual(root.children!.map((d) => d.props?.open === true), want, v)
    const page = compilePage(siteWith(root), 'home', { registry })
    assert.ok(page.ok)
    assert.deepEqual([...page.html.matchAll(/<details[^>]*>/g)].map((m) => / open/.test(m[0])), want, v)
  }
  assert.equal(isAsInserted(registry, set(inserted(), 'open', '2')), true)
})
