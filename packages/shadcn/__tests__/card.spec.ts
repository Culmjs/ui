import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applySetting,
  compilePage,
  createRegistry,
  emptySite,
  insertBlock,
  isAsInserted,
  plan,
  readSettings,
  validateSite,
} from '@culmjs/core'
import type { Look, Node, Op, SiteDocument } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { palette } from '../src/palette.ts'
import { buttonStyle, styleOf } from '../src/blocks/button.ts'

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

const inserted = (look = 'plain'): Node => {
  const r = insertBlock(registry, 'shadcn.card', look, 'c1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

const siteWith = (node?: Node, base?: SiteDocument): SiteDocument => {
  const site = base ?? emptySite('Ada', LOOK)
  site.pages[0].root.children = node ? [node] : []
  return site
}

const cssOf = (site: SiteDocument): string => {
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.css
}

// Route (b): the site-styles batch the package used to export; kept here as the measurement's data.
const colour = (id: string, name: string, value: `#${string}`, darkValue: `#${string}`) => ({ id, name, value, darkValue })
const tokens: Op[] = [
  {
    op: 'setSiteStyles',
    styles: {
      colors: [
        colour('muted', 'Muted', '#f4f4f5', '#27272a'),
        colour('muted-ink', 'Muted ink', '#71717a', '#a1a1aa'),
        colour('line', 'Line', '#e4e4e7', '#27272a'),
        colour('card', 'Card', '#ffffff', '#18181b'),
        colour('card-ink', 'Card ink', '#18181b', '#fafafa'),
        colour('danger', 'Danger', '#dc2626', '#ef4444'),
        colour('danger-ink', 'Danger ink', '#ffffff', '#fafafa'),
        colour('ring', 'Ring', '#a1a1aa', '#71717a'),
      ],
    },
  },
]

const withTokens = (): SiteDocument => {
  const r = plan(emptySite('Ada', LOOK), registry, { site: 's', baseRevision: 0, key: 'tokens', ops: tokens })
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.doc
}

// ---- Task 0.3 spike: the three ways a card can hold its colours ----

const A = { bg: 'bg', ink: 'ink', muted: 'muted' } as const
const B = { bg: { style: 'card' }, ink: { style: 'card-ink' }, muted: { style: 'muted-ink' } } as const
const C = { bg: '#ffffff', ink: '#111111', muted: '#6b7280' } as const

// The same card for each route; surface 'card' gives the edge, radius and shadow in all three.
const spike = (c: { bg: unknown; ink: unknown; muted: unknown }, dark?: Record<string, unknown>): Node =>
  ({
    id: 'x',
    kind: 'column',
    name: 'Card',
    slot: {},
    style: { base: { surface: 'card', bg: c.bg, color: c.ink, gap: 0 }, ...(dark && { dark: { bg: dark.bg, color: dark.ink } }) },
    children: [
      {
        id: 'xd',
        kind: 'text',
        name: 'Description',
        slot: {},
        props: { level: 'p', runs: [{ text: 'Description' }] },
        style: { base: { size: 14, color: c.muted }, ...(dark && { dark: { color: dark.muted } }) },
      },
    ],
  }) as Node

test('unknown 1: a tree naming a site style the blank site lacks is refused by validateSite', () => {
  const site = siteWith(spike({ bg: { style: 'card' }, ink: 'ink', muted: 'muted' }))
  assert.deepEqual(validateSite(site, registry), [
    {
      code: 'INVALID_NODE',
      message: 'Its style.base uses a colour style "card" the site does not have.',
      nodeId: 'x',
      path: 'style.base',
    },
  ])
})

test('route a (look tokens only): validates on a blank site, and the dark scheme swaps the tokens it reads', (t) => {
  const site = siteWith(spike(A))
  assert.deepEqual(validateSite(site, registry), [])
  const css = cssOf(site)
  assert.ok(css.includes('background-color:var(--s-bg)') && css.includes('color:var(--s-muted)'))
  // dark swaps --s-bg/--s-ink; muted and line are mixed from them, so the card follows with no rule of its own
  assert.ok(css.includes('.s-site.s-scheme-dark{color-scheme:dark;--s-brand:var(--s-brand-d);--s-ink:var(--s-ink-d);--s-bg:var(--s-bg-d)}'))
  t.diagnostic(`route a css ${css.length} bytes, empty page ${cssOf(siteWith()).length}`)
})

test('route b (named styles from ui.tokens): refused on a blank site, valid once the setup batch ran', (t) => {
  assert.equal(tokens.length, 1)
  assert.ok(tokens[0].op === 'setSiteStyles' && tokens[0].styles.colors!.length <= 8)
  assert.ok(validateSite(siteWith(spike(B)), registry).some((p) => p.code === 'INVALID_NODE'))
  const site = siteWith(spike(B), withTokens())
  assert.deepEqual(validateSite(site, registry), [])
  const css = cssOf(site)
  assert.ok(css.includes('.s-site.s-scheme-dark{--s-c-muted-ink:#a1a1aa;--s-c-card:#18181b'))
  t.diagnostic(`route b css ${css.length} bytes, empty page with tokens ${cssOf(siteWith(undefined, withTokens())).length}`)
})

test('route b: ui.tokens replaces the whole colours list of a site that has its own', () => {
  const r = plan(withTokens(), registry, {
    site: 's',
    baseRevision: 1,
    key: 'own',
    ops: [{ op: 'setSiteStyles', styles: { colors: [{ id: 'sun', name: 'Sun', value: '#ffcc00' }] } }],
  })
  assert.ok(r.ok)
  assert.deepEqual(r.doc.styles!.colors.map((c) => c.id), ['sun'])
})

test('route c (literals): valid on a blank site, but a literal has no darkValue; dark needs a dark layer on every node', (t) => {
  const css = cssOf(siteWith(spike(C)))
  assert.deepEqual(validateSite(siteWith(spike(C)), registry), [])
  // no dark rule: the literal stays light in the dark scheme
  assert.ok(!css.includes('s-scheme-dark) .c'))
  const dark = { bg: '#1c1b22', ink: '#ecebf0', muted: '#a1a1aa' }
  const withDark = siteWith(spike(C, dark))
  assert.deepEqual(validateSite(withDark, registry), [])
  const darkCss = cssOf(withDark)
  assert.ok(darkCss.includes(':where(.s-site.s-scheme-dark) .c1{background-color:#1c1b22;color:#ecebf0}'))
  assert.ok(darkCss.includes('@media (prefers-color-scheme: dark){:where(.s-site.s-scheme-auto) .c1{background-color:#1c1b22'))
  t.diagnostic(`route c css ${css.length} bytes without dark, ${darkCss.length} with dark layers`)
})

// ---- the card ----

test('the registry has shadcn.card with the looks plain, with-footer, with-action and with-card-action', () => {
  const card = registry.block('shadcn.card')
  assert.deepEqual(card?.looks.map((l) => l.id), ['plain', 'with-footer', 'with-action', 'with-card-action'])
  assert.equal(inserted().kind, 'column')
})

test('every look validates on a blank site, need no site style, and carry no literal colour', () => {
  for (const look of ['plain', 'with-footer', 'with-action', 'with-card-action']) {
    const root = inserted(look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(JSON.stringify(root)), `${look} has a literal colour`)
    // the card and its buttons name shadcn palette colours (R6 for the buttons), which the site's look supplies; the check strips those and finds no other site style
    assert.ok(!JSON.stringify(root).replace(/"style":"shadcn-[a-z0-9-]+"/g, '').includes('"style":"'), `${look} names a site style`)
  }
})

test('the card follows the dark scheme through palette colours alone', (t) => {
  const css = cssOf(siteWith(inserted('with-footer')))
  t.diagnostic(`with-footer card css ${css.length} bytes, plain ${cssOf(siteWith(inserted())).length}, empty page ${cssOf(siteWith()).length}`)
  assert.ok(css.includes('background-color:var(--s-c-shadcn-card)'))
  assert.ok(css.includes('.s-site.s-scheme-dark{--s-c-shadcn-card:#171717'), 'the palette swaps in dark')
  assert.ok(!/s-scheme-dark\) \.c\d/.test(css), 'no dark rule of its own is needed')
})

test('the card shadow is shadcn-shadow-sm, 2 layers', () => {
  const root = inserted()
  assert.deepEqual(root.style?.base?.shadow, { style: 'shadcn-shadow-sm' })
  assert.equal((palette.shadows!.find((x) => x.id === 'shadcn-shadow-sm')!.value as unknown[]).length, 2)
  assert.ok(cssOf(siteWith(root)).includes('box-shadow:var(--s-sh-shadcn-shadow-sm)'))
})

test('the card is rounded-xl, border-bordered, bg-card, py-6 gap-6 (shadcn card.tsx numbers)', () => {
  assert.deepEqual(inserted().style?.base, {
    padding: 24,
    gap: 24,
    radius: 14,
    border: { width: 1, color: { style: 'shadcn-border' } },
    bg: { style: 'shadcn-card' },
    color: { style: 'shadcn-card-foreground' },
    shadow: { style: 'shadcn-shadow-sm' },
  })
})

test('title and description are written and read back', () => {
  const root = set(set(inserted(), 'title', 'Billing'), 'description', 'Manage your plan')
  const s = readSettings(registry, root)
  assert.equal(s.title, 'Billing')
  assert.equal(s.description, 'Manage your plan')
  assert.deepEqual(validateSite(siteWith(root), registry), [])
})

test('showFooter hides and shows the footer of the with-footer look', () => {
  const hidden = set(inserted('with-footer'), 'showFooter', '')
  assert.equal(hidden.children!.find((n) => n.id.endsWith('.footer'))!.style?.base?.hidden, true)
  const shown = set(hidden, 'showFooter', 'show')
  assert.equal(shown.children!.find((n) => n.id.endsWith('.footer'))!.style?.base?.hidden, undefined)
  assert.deepEqual(validateSite(siteWith(hidden), registry), [])
})

// pins defect: showFooter does nothing on plain and never reads back; flip when Phase 2 fixes it
test('showFooter on the plain look does nothing: there is no footer to hide', () => {
  const before = inserted()
  assert.deepEqual(set(before, 'showFooter', ''), before)
})

// pins defect: showFooter does nothing on plain and never reads back; flip when Phase 2 fixes it
test('a show action does not read back, so showFooter is not in readSettings', () => {
  assert.equal('showFooter' in readSettings(registry, inserted('with-footer')), false)
  assert.equal('showFooter' in readSettings(registry, set(inserted('with-footer'), 'showFooter', '')), false)
})

test('an inserted card is as inserted, and still after a title change', () => {
  const root = inserted('with-footer')
  assert.ok(isAsInserted(registry, root))
  assert.ok(isAsInserted(registry, set(root, 'title', 'Other')))
})

// ---- the with-action look ----

const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))

test('with-action adds a footer section holding a kit button that links to the home page', () => {
  const root = inserted('with-action')
  assert.equal(root.name, 'Card')
  assert.deepEqual(root.slot, {})
  const footer = find(root, 'c1.footer')!
  assert.equal(footer.kind, 'column')
  const action = footer.children!.find((n) => n.kind === 'button')!
  assert.equal(action.id, 'c1.action')
  assert.deepEqual(action.props?.link, { page: '/' })
  assert.deepEqual(action.style, buttonStyle)
})

test('actionLabel and actionLink apply on with-action and read back, the link default included', () => {
  const root = inserted('with-action')
  assert.deepEqual(readSettings(registry, root).actionLink, { page: '/' })
  const done = set(set(root, 'actionLabel', 'Upgrade'), 'actionLink', { url: 'https://example.com' })
  const s = readSettings(registry, done)
  assert.equal(s.actionLabel, 'Upgrade')
  assert.deepEqual(s.actionLink, { url: 'https://example.com' })
  assert.deepEqual(validateSite(siteWith(done), registry), [])
})

// A setting that names a node the inserted look lacks is skipped, not refused.
test('showFooter also hides the action section of with-action, and the guide says so', () => {
  assert.equal(set(inserted('with-action'), 'showFooter', '').children!.find((n) => n.id.endsWith('.footer'))!.style?.base?.hidden, true)
  assert.match(registry.blocks().find((b) => b.id === 'shadcn.card')!.guide!, /hides the action too/)
})

test('with-card-action holds a link-variant button in the head (shadcn CardAction) beside the footer button, and cardActionLabel and cardActionLink set it', () => {
  const root = inserted('with-card-action')
  const head = find(root, 'c1.head')!
  assert.equal(head.kind, 'row')
  assert.deepEqual(head.style?.phone, { direction: 'row' })
  const act = find(head, 'c1.cardaction')!
  assert.deepEqual(act.style, styleOf('link'))
  assert.deepEqual(find(root, 'c1.action')!.style, buttonStyle)
  const done = set(set(root, 'cardActionLabel', 'Log in'), 'cardActionLink', { url: 'https://example.com' })
  assert.equal(find(done, 'c1.cardaction')!.props?.label, 'Log in')
  assert.deepEqual(readSettings(registry, done).cardActionLink, { url: 'https://example.com' })
  assert.deepEqual(validateSite(siteWith(done), registry), [])
  // the other looks lack the node and skip both settings
  const plain = inserted('with-action')
  assert.deepEqual(set(plain, 'cardActionLabel', 'Ignored'), plain)
})

test('actionLabel and actionLink do nothing on with-footer either (the guide says so)', () => {
  const footer = inserted('with-footer')
  assert.deepEqual(set(footer, 'actionLabel', 'Ignored'), footer)
  assert.deepEqual(set(footer, 'actionLink', { page: '/' }), footer)
})

test('actionLabel and actionLink do nothing on plain and are left out of its readSettings', () => {
  const plain = inserted('plain')
  assert.deepEqual(set(plain, 'actionLabel', 'Ignored'), plain)
  assert.deepEqual(set(plain, 'actionLink', { page: '/' }), plain)
  assert.ok(!('actionLabel' in readSettings(registry, plain)) && !('actionLink' in readSettings(registry, plain)))
})

test('every <a> the with-action look compiles has an href', () => {
  const page = compilePage(siteWith(inserted('with-action')), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const anchors = page.html.match(/<a\b[^>]*>/g) ?? []
  assert.equal(anchors.length, 1)
  assert.match(anchors[0], /href=/)
})

// A link setting takes an object: a bare string passes applySetting, then validateSite refuses it.
test('an object link validates and a bare string link is refused by validateSite', () => {
  assert.deepEqual(validateSite(siteWith(set(inserted('with-action'), 'actionLink', { url: 'https://example.com' })), registry), [])
  const bare = applySetting(registry, inserted('with-action'), 'actionLink', 'https://example.com')
  assert.ok(bare.ok)
  assert.ok(validateSite(siteWith(bare.root), registry).length > 0)
})

const profile = { kinds: ['column', 'text'], blocks: ['shadcn.card'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string, id = 'c1') => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.card', look, id }) as never

test('a surface with column, text, button and shadcn.card inserts with-action; without button it is refused with surface.kind', () => {
  const full = createSurface({ registry, profile: { ...profile, kinds: [...profile.kinds, 'button'] }, look: LOOK })
  assert.ok(full.ok)
  const a = full.surface.apply([op('with-action')])
  assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
  const noButton = createSurface({ registry, profile, look: LOOK })
  assert.ok(noButton.ok)
  assert.ok(noButton.surface.apply([op('with-footer')]).ok)
  const r = noButton.surface.apply([op('with-action', 'c2')])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.kind')
})

test('with-action: setAction on its button is refused while the link is set, and succeeds after setProps {link: null}', () => {
  const made = createSurface({ registry, profile: { ...profile, kinds: [...profile.kinds, 'button'] }, look: LOOK })
  assert.ok(made.ok)
  assert.ok(made.surface.apply([op('with-action')]).ok)
  const setAction = { op: 'setAction', tree: { page: 'home' }, id: 'c1.action', action: { name: 'upgrade', description: 'Open the plans' } } as never
  const refused = made.surface.apply([setAction])
  assert.ok(!refused.ok)
  assert.equal(refused.problems[0].rule, 'surface.buttonAction')
  const clear = made.surface.apply([{ op: 'setProps', tree: { page: 'home' }, id: 'c1.action', props: { link: null } } as never])
  assert.ok(clear.ok, JSON.stringify(!clear.ok && clear.problems))
  const done = made.surface.apply([setAction])
  assert.ok(done.ok, JSON.stringify(!done.ok && done.problems))
})

test('with-card-action needs the row kind in a surface: refused with surface.kind without it, inserted with it', () => {
  const kinds = [...profile.kinds, 'button']
  const without = createSurface({ registry, profile: { ...profile, kinds }, look: LOOK })
  assert.ok(without.ok)
  const r = without.surface.apply([op('with-card-action')])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.kind')
  const full = createSurface({ registry, profile: { ...profile, kinds: [...kinds, 'row'] }, look: LOOK })
  assert.ok(full.ok)
  const a = full.surface.apply([op('with-card-action')])
  assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
})

test('a surface without shadcn.card in blocks refuses it with surface.block', () => {
  const s = createSurface({ registry, profile: { ...profile, kinds: [...profile.kinds, 'button'], blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(s.ok)
  const r = s.surface.apply([op('with-action')])
  assert.ok(!r.ok)
  assert.equal(r.problems[0].rule, 'surface.block')
})

test('the shadcn.card guide names the tier, the kinds, the action settings and the link forms, and fits 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.card')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/safe in a surface/i.test(g), 'tier')
  assert.ok(/column and text kinds/.test(g) && /button kind/.test(g), 'kinds')
  assert.ok(/actionLabel/.test(g) && /actionLink/.test(g) && /ignored on plain and with-footer/.test(g), 'settings')
  assert.ok(/clear its link with setProps \{link: null\}/.test(g) && /surface\.buttonAction/.test(g), 'a surface action needs the link cleared')
  assert.ok(/\{url\}, \{page\} or \{email\}/.test(g) && /bare string/.test(g), 'link forms')
})
