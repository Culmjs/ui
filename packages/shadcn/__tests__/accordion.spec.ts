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

test('the faq look is a named column with an empty slot holding three details, each with a summary, the name faq, a summary icon (no marker), and one body text', () => {
  const root = inserted()
  assert.equal(root.kind, 'column')
  assert.equal(root.name, 'FAQ')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.gap, 0)
  assert.deepEqual(root.children!.map((c) => c.id.replace(/^ac1\./, '')), ['i1', 'i2', 'i3'])
  for (const d of root.children!) {
    assert.equal(d.kind, 'details')
    assert.equal(d.props?.name, 'faq')
    // lucide's chevron-down as the summary's icon (core beta10 summaryIcon), not core's wedge marker
    assert.equal(d.props?.marker, 'none')
    assert.deepEqual(d.props?.summaryIcon, { name: 'chevron-down', size: 16, color: { style: 'shadcn-muted-foreground' }, turn: true })
    assert.equal(typeof d.props?.summary, 'string')
    assert.equal(d.children!.length, 1)
    assert.equal(d.children![0].kind, 'text')
  }
  assert.deepEqual(root.children!.map((d) => d.children![0].id.replace(/^ac1\./, '')), ['i1b', 'i2b', 'i3b'])
})

// AccordionItem is `border-b last:border-b-0`; AccordionTrigger `py-4 text-sm font-medium hover:underline`; AccordionContent `text-sm` over `pt-0 pb-4`
test('each item is shadcn\'s: border-b on all but the last, the trigger (the summary) with py-4 and rounded-md, 14 over 20 text at weight 500, an underline of the summary only on hover, and the answer at weight 400 with pb-4 and no padding above it', () => {
  const [a, b, c] = inserted().children!
  for (const d of [a, b]) assert.deepEqual(d.style?.base?.borderBottom, { width: 1, color: { style: 'shadcn-border' } })
  assert.equal(c.style?.base?.borderBottom, undefined)
  for (const d of [a, b, c]) {
    // the trigger's box is the summary's (py-4, rounded-md = 8 px); the details itself has no padding
    assert.equal(d.style?.base?.padding, undefined)
    assert.deepEqual(d.style?.base?.summary, { padding: [16, 0, 16, 0], radius: 8 })
    assert.deepEqual([d.style?.base?.size, d.style?.base?.lineHeight, d.style?.base?.weight], [14, 20 / 14, 500])
    // hover:underline is the trigger's alone: the summary's hover layer, not the item's
    assert.deepEqual(d.style?.hover, { summary: { underline: true } })
    const answer = d.children![0].style!.base!
    assert.deepEqual([answer.size, answer.lineHeight, answer.weight, answer.padding], [14, 20 / 14, 400, [0, 0, 16, 0]])
  }
})

// outline-none and focus-visible:ring-[3px] ring-ring/50 on the trigger: core's focus layer of a details writes the outline and the shadow on the summary (beta10 Task 1.8)
test('keyboard focus draws a 3 px ring-ring/50 shadow on the summary and removes the browser outline', () => {
  for (const d of inserted().children!) assert.deepEqual(d.style?.focus, { outline: 'none', summary: { shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: { style: 'shadcn-ring', alpha: 0.5 } }] } }, d.id)
  const css = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(css.ok)
  assert.match(css.css, /summary:where\(:focus-visible\)\{outline:none;box-shadow:0px 0px 0px 3px color-mix\(in oklab,var\(--s-c-shadcn-ring\) 50%,transparent\)\}/)
})

// the underline is text-decoration on the summary alone, so the answer inherits none: it needs no float and the item no overflow (they were the old design, which the item-level underline needed)
test('the underline is written on the summary only: the answer neither floats nor is contained, and the item does not clip the focus ring', () => {
  for (const d of inserted().children!) {
    assert.equal(d.children![0].style?.base?.float, undefined)
    assert.equal(d.style?.base?.overflow, undefined)
  }
  const css = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(css.ok)
  assert.match(css.css, /summary:where\(:hover\)\{text-decoration:underline\}/)
  assert.ok(!/float:inline-start/.test(css.css), 'no float')
  assert.ok(!/\.c\d+:where\(:hover\)\{text-decoration:underline\}/.test(css.css), 'no item-level underline')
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

test('the look names palette colours only (shadcn-border, shadcn-foreground, shadcn-muted-foreground, shadcn-ring at an alpha), and no hex', () => {
  for (const n of nodes(inserted())) {
    for (const v of [n.style?.base?.color, (n.style?.base?.borderBottom as { color?: unknown } | undefined)?.color, (n.props?.summaryIcon as { color?: unknown } | undefined)?.color]) {
      if (v !== undefined) assert.ok(/^shadcn-(border|foreground|muted-foreground)$/.test((v as { style: string }).style), `${n.id}: ${JSON.stringify(v)}`)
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

// core draws the icon as an svg after the words (.s-si) and turns it in `[open]` (beta10 Task 1.8); markerMs is its transition, as the trigger's `transition-transform duration-200` is; shadcn's `[&[data-state=open]>svg]:rotate-180`
test('each item draws lucide\'s chevron-down as a 16 px svg after the words that turns 180° over 200 ms when opened, and no marker wedge', () => {
  for (const d of inserted().children!) assert.deepEqual([d.props?.marker, d.props?.markerMs], ['none', 200], d.id)
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.equal(page.html.match(/<summary[^>]*>[^<]*<svg viewBox="0 0 24 24" width="16" height="16"[^>]* class="s-si"><path d="m6 9 6 6 6-6"\/><\/svg><\/summary>/g)?.length, 3)
  // core beta10 (CHANGELOG, a details' summary takes an icon / a gap and a transition): the icon's rule is scoped to the item's class and now carries the transition's ease (shadcn's default curve)
  assert.match(page.css, /\.\w+>summary>\.s-si\{flex:none;color:var\(--s-c-shadcn-muted-foreground\);transition-property:transform;transition-duration:200ms;transition-timing-function:cubic-bezier\(0\.4,0,0\.2,1\)\}/)
  assert.match(page.css, /\.\w+\[open\]>summary>\.s-si\{transform:rotate\(180deg\)\}/)
  assert.equal(page.html.match(/<details[^>]* class="[^"]*s-mk-none/g)?.length, 3, 'the browser marker is gone')
  assert.ok(!/<details[^>]* class="[^"]*s-mk-(end|chevron|plus)/.test(page.html), 'no wedge')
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
