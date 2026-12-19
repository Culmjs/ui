import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { COLOURS } from '../src/tokens.ts'
import { styleOf, VARIANTS } from '../src/blocks/button.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const ID = 'shadcn.button-group'
const LOOKS = ['default', 'vertical', 'separated', 'vertical-separated', 'text', 'vertical-text']
const inserted = (look = 'default', id = 'bg1'): Node => {
  const r = insertBlock(registry, ID, look, id)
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
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const buttons = (n: Node) => nodes(n).filter((x) => x.kind === 'button')
const find = (n: Node, id: string): Node => nodes(n).find((x) => x.id === `bg1.${id}`)!
// what a button of the group takes from the group, not from shadcn.button: its corners, its shared edge and its raise on focus
const own = (s: NonNullable<Node['style']>) => {
  const { radius, borderLeft, borderTop, width, ...base } = s.base!
  const { position, z, ...focus } = s.focus ?? {}
  return { ...s, base, focus }
}

test('the block has six looks: horizontal (default), vertical, separated, vertical-separated, text and vertical-text', () => {
  assert.deepEqual(registry.block(ID)!.looks.map((l) => l.id), LOOKS)
})

test('a horizontal group is a row, a vertical one a column; both are as wide as their buttons with no gap', () => {
  for (const look of LOOKS) {
    const r = inserted(look)
    assert.equal(r.kind, look.startsWith('vertical') ? 'column' : 'row', look)
    assert.equal(r.name, 'Button group')
    assert.deepEqual(r.slot, {})
    assert.equal(r.style?.base?.gap, 0)
    assert.equal(r.style?.base?.width, 'fit')
  }
})

// Core folds a row to a column at 600 px unless a phone layer sets a direction: the rounded ends would land on the wrong buttons.
test('a horizontal group stays one row on a phone', () => {
  for (const look of ['default', 'separated', 'text']) {
    assert.equal(inserted(look).style?.phone?.direction, 'row', look)
    const page = compilePage(siteWith(inserted(look)), 'home', { registry })
    assert.ok(page.ok)
    const phone = page.css.slice(page.css.indexOf('@media (max-width: 600px)'))
    assert.match(phone, /flex-direction:row/, look)
    assert.ok(!phone.includes('flex-direction:column'), look)
  }
})

// R6: the exact shadcn.button. Its own settings are the only way the variant changes.
test('every button is the exact shadcn.button at its variant, apart from the corners, the shared edge and the raise on focus', () => {
  for (const [look, variant] of [['default', 'outline'], ['vertical', 'outline'], ['separated', 'secondary'], ['vertical-separated', 'secondary'], ['text', 'outline'], ['vertical-text', 'outline']] as const) {
    const bs = buttons(inserted(look))
    assert.ok(bs.length >= 1, look)
    for (const b of bs) {
      // the kit's own button, with that variant written by its own setting
      const kit = insertBlock(registry, 'shadcn.button', 'default', 'kb')
      assert.ok(kit.ok)
      const expected = (applySetting(registry, kit.root, 'variant', variant) as { root: Node }).root.style!
      assert.deepEqual(own(b.style!), own(expected), `${look} ${b.id}`)
      assert.deepEqual(own(b.style!), own(styleOf(variant)), `${look} ${b.id}`)
    }
  }
})

test('the corners: the first part keeps its start side round, the last its end side, the middle ones none (8 px, rounded-md)', () => {
  const r = (look: string, id: string) => find(inserted(look), id).style!.base!.radius
  assert.deepEqual(['b1', 'b2', 'b3'].map((id) => r('default', id)), [[8, 0, 0, 8], 0, [0, 8, 8, 0]])
  assert.deepEqual(['b1', 'b2', 'b3'].map((id) => r('vertical', id)), [[8, 8, 0, 0], 0, [0, 0, 8, 8]])
  // a separator is no part with a corner: the buttons either side of it are the first and the last
  assert.deepEqual(['b1', 'b2'].map((id) => r('separated', id)), [[8, 0, 0, 8], [0, 8, 8, 0]])
  assert.deepEqual(['b1', 'b2'].map((id) => r('vertical-separated', id)), [[8, 8, 0, 0], [0, 0, 8, 8]])
  // the text box leads and the button ends the group
  assert.deepEqual([find(inserted('text'), 't').style!.base!.radius, r('text', 'b1')], [[8, 0, 0, 8], [0, 8, 8, 0]])
  assert.deepEqual([find(inserted('vertical-text'), 't').style!.base!.radius, r('vertical-text', 'b1')], [[8, 8, 0, 0], [0, 0, 8, 8]])
})

test('the shared edge: every part after the first has no left border (no top border when vertical), and the first has none to drop', () => {
  const side = (look: string, id: string, k: 'borderLeft' | 'borderTop') => (find(inserted(look), id).style!.base as Record<string, { width: number } | undefined>)[k]
  assert.equal(side('default', 'b1', 'borderLeft'), undefined)
  for (const id of ['b2', 'b3']) assert.equal(side('default', id, 'borderLeft')!.width, 0)
  assert.equal(side('vertical', 'b1', 'borderTop'), undefined)
  for (const id of ['b2', 'b3']) assert.equal(side('vertical', id, 'borderTop')!.width, 0)
  assert.equal(side('text', 'b1', 'borderLeft')!.width, 0)
  assert.equal(side('vertical-text', 'b1', 'borderTop')!.width, 0)
})

// the corners are shadcn's rounded-md (8 px), not the look's
test('the corners are 8 px whatever the look corners', () => {
  for (const corners of [4, 24]) {
    const site = emptySite('Ada', { ...LOOK, corners })
    site.pages[0].root.children = [inserted()]
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    assert.match(page.css, /border-radius:8px 0px 0px 8px/, String(corners))
    assert.match(page.css, /border-radius:0px 8px 8px 0px/, String(corners))
  }
  assert.equal(inserted().style?.base?.radius, undefined)
})

test('a vertical group stretches every button to the widest (width 100%); a horizontal one keeps its buttons as wide as their words', () => {
  for (const b of buttons(inserted('vertical'))) assert.equal(b.style!.base!.width, 'fill')
  for (const b of buttons(inserted('default'))) assert.equal(b.style!.base!.width, 'fit')
})

test('a focused button is raised over its neighbours, so its ring is not covered (relative, z 10)', () => {
  for (const look of LOOKS) for (const b of buttons(inserted(look))) assert.deepEqual([b.style!.focus!.position, b.style!.focus!.z], ['relative', 10], look)
  const page = compilePage(siteWith(inserted('default')), 'home', { registry })
  assert.ok(page.ok)
  // core beta10 (CHANGELOG: rules of one body in one layer share a selector list): the three buttons' identical focus rule is one rule with three selectors
  const rule = page.css.match(/((?:\.\w+:where\(:focus-visible\),?)+)\{[^}]*position:relative;z-index:10/g)
  assert.equal(rule?.length, 1)
  assert.equal(rule![0].split(':where(:focus-visible)').length - 1, 3)
})

test('the separator is a 1 px rule in the input colour, along the group; the text box is a bordered muted box with the shadcn shadow', () => {
  const v = find(inserted('separated'), 'sep').style!.base!
  assert.deepEqual([v.bg, v.width, v.height], [{ style: 'shadcn-input' }, { n: 1, unit: 'px' }, undefined])
  const h = find(inserted('vertical-separated'), 'sep').style!.base!
  assert.deepEqual([h.bg, h.width, h.height], [{ style: 'shadcn-input' }, undefined, { n: 1, unit: 'px' }])
  const t = find(inserted('text'), 't').style!.base!
  assert.deepEqual([t.bg, t.padding, t.border, t.shadow, t.gap], [{ style: 'shadcn-muted' }, [0, 16, 0, 16], { width: 1, color: { style: 'shadcn-border' } }, { style: 'shadcn-shadow-xs' }, 8])
  assert.equal(find(inserted('text'), 'tl').style!.base!.weight, 500)
})

// Settings are scoped: the variant writes the buttons and the text setting writes the words, so a look without them keeps every other part as it was.
test('variant writes every button of the group and nothing else; a look without a button skips it', () => {
  for (const look of LOOKS) {
    const before = inserted(look)
    for (const v of VARIANTS) {
      const after = set(before, 'variant', v)
      for (const b of buttons(after)) assert.deepEqual(own(b.style!), own(styleOf(v)), `${look} ${v}`)
      // roots, separators and text boxes are as they were
      const bare = (n: Node) => ({ ...n, children: undefined })
      for (const n of nodes(before).filter((x) => x.kind !== 'button')) assert.deepEqual(bare(nodes(after).find((x) => x.id === n.id)!), bare(n), `${look} ${v} ${n.id}`)
      // and the group's own corner, edge and raise survive the choose
      for (const b of buttons(after)) assert.deepEqual([b.style!.base!.radius, b.style!.focus!.z], [buttons(before).find((x) => x.id === b.id)!.style!.base!.radius, 10], `${look} ${v}`)
    }
  }
})

test('variant reads back, each variant is one option, and the outline default is a shadcn border and shadow', () => {
  assert.equal(readSettings(registry, inserted('default')).variant, 'outline')
  assert.equal(readSettings(registry, inserted('separated')).variant, 'secondary')
  for (const v of VARIANTS) assert.equal(readSettings(registry, set(inserted('default'), 'variant', v)).variant, v)
  const b = find(inserted('default'), 'b2').style!.base!
  assert.deepEqual([b.border, b.shadow], [{ width: 1, color: { style: 'shadcn-input' } }, { style: 'shadcn-shadow-xs' }])
})

test('text writes the words of the box only; a look with no box skips it', () => {
  const r = set(inserted('text'), 'text', 'Total')
  assert.deepEqual(find(r, 'tl').props!.runs, [{ text: 'Total' }])
  assert.deepEqual(buttons(r).map((b) => b.style), buttons(inserted('text')).map((b) => b.style))
  assert.deepEqual(set(inserted('default'), 'text', 'Total'), inserted('default'))
})

test('labels and links apply to their own button and read back; the links default to the home page', () => {
  let root = inserted()
  const before = readSettings(registry, root)
  for (const i of [1, 2, 3]) assert.deepEqual(before[`link${i}`], { page: '/' })
  for (const i of [1, 2, 3]) {
    root = set(root, `label${i}`, `Label ${i}`)
    root = set(root, `link${i}`, { url: `https://example.com/${i}` })
  }
  const s = readSettings(registry, root)
  for (const i of [1, 2, 3]) {
    assert.equal(s[`label${i}`], `Label ${i}`)
    assert.deepEqual(s[`link${i}`], { url: `https://example.com/${i}` })
    assert.equal(find(root, `b${i}`).props!.label, `Label ${i}`)
  }
})

test('every colour is a core colour, a shadcn palette colour or a palette shadow', () => {
  for (const look of LOOKS)
    for (const n of nodes(inserted(look)))
      for (const layer of Object.values(n.style ?? {}))
        for (const [k, v] of Object.entries(layer as Record<string, unknown>))
          if (['bg', 'color'].includes(k)) assert.ok(COLOURS.includes(v as string) || /^shadcn-[a-z0-9-]+$/.test((v as { style: string }).style), `${look} ${n.id} ${k}: ${JSON.stringify(v)}`)
})

test('every look validates on emptySite, compiles, and every <a> it compiles has an href (no dead anchor)', () => {
  for (const look of LOOKS) {
    const site = siteWith(inserted(look))
    assert.deepEqual(validateSite(site, registry), [], look)
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    const anchors = page.html.match(/<a\b[^>]*>/g) ?? []
    assert.equal(anchors.length, buttons(inserted(look)).length, look)
    for (const a of anchors) assert.match(a, /href=/)
  }
})

test('an object link validates, and a bare string link is refused by validateSite', () => {
  for (const link of [{ url: 'https://example.com' }, { page: '/' }, { email: 'a@b.co' }]) assert.deepEqual(validateSite(siteWith(set(inserted(), 'link1', link)), registry), [], JSON.stringify(link))
  const bare = applySetting(registry, inserted(), 'link1', 'https://example.com')
  assert.ok(bare.ok)
  assert.ok(validateSite(siteWith(bare.root), registry).length > 0)
})

// R6: every button of every look is a target the plug-in allows below 44 px, by its part name.
test('the ui plug-in allows a tap target below 44 px on every button of every look', () => {
  const parts = new Set(LOOKS.flatMap((look) => buttons(inserted(look)).map((n) => n.id.replace('bg1.', ''))))
  assert.deepEqual([...parts].sort(), ['b1', 'b2', 'b3'])
  for (const part of parts) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === ID && a.part === part), part)
})

const profile = { kinds: ['column', 'row', 'button', 'box', 'text'], blocks: [ID], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look = 'default', id = 'bg1') => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: ID, look, id }) as never
const surfaceWith = (p: typeof profile) => {
  const r = createSurface({ registry, profile: p, look: LOOK })
  assert.ok(r.ok)
  return r.surface
}

test('a surface with the kinds and shadcn.button-group in blocks inserts every look', () => {
  for (const look of LOOKS) {
    const a = surfaceWith(profile).apply([op(look)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
})

test('a surface without the button kind refuses it with surface.kind; without shadcn.button-group in blocks, surface.block', () => {
  const noButton = surfaceWith({ ...profile, kinds: ['column', 'row'] }).apply([op()])
  assert.ok(!noButton.ok)
  assert.equal(noButton.problems[0].rule, 'surface.kind')
  const noBlock = surfaceWith({ ...profile, blocks: ['shadcn.button'] }).apply([op()])
  assert.ok(!noBlock.ok)
  assert.equal(noBlock.problems[0].rule, 'surface.block')
})

test('setAction on a group button is refused while its link is set, and succeeds after setProps {link: null}', () => {
  const s = surfaceWith(profile)
  assert.ok(s.apply([op()]).ok)
  const setAction = { op: 'setAction', tree: { page: 'home' }, id: 'bg1.b2', action: { name: 'week', description: 'Show the week' } } as never
  const refused = s.apply([setAction])
  assert.ok(!refused.ok)
  assert.equal(refused.problems[0].rule, 'surface.buttonAction')
  const clear = s.apply([{ op: 'setProps', tree: { page: 'home' }, id: 'bg1.b2', props: { link: null } } as never])
  assert.ok(clear.ok, JSON.stringify(!clear.ok && clear.problems))
  const done = s.apply([setAction])
  assert.ok(done.ok, JSON.stringify(!done.ok && done.problems))
})

test('the guide names the tier, the kinds, the looks, the settings and the link forms, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === ID)!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/row and button kinds/.test(g), 'kinds')
  for (const w of LOOKS.filter((l) => l !== 'default')) assert.ok(g.includes(w), w)
  assert.ok(/label1\.\.3/.test(g) && /link1\.\.3/.test(g) && /text, variant/.test(g), 'settings')
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g) && /bare string/.test(g), 'link forms')
  assert.ok(/clear its link with setProps \{link: null\}/.test(g) && /surface\.buttonAction/.test(g), 'a surface action needs the link cleared')
})
