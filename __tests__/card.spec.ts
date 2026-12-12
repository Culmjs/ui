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

const inserted = (look = 'plain'): Node => {
  const r = insertBlock(registry, 'ui.card', look, 'c1')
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

test('the registry has ui.card with the looks plain and with-footer', () => {
  const card = registry.block('ui.card')
  assert.deepEqual(card?.looks.map((l) => l.id), ['plain', 'with-footer'])
  assert.equal(inserted().kind, 'column')
})

test('both looks validate on a blank site, need no site style, and carry no literal colour', () => {
  for (const look of ['plain', 'with-footer']) {
    const root = inserted(look)
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
    assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(JSON.stringify(root)), `${look} has a literal colour`)
    assert.ok(!JSON.stringify(root).includes('"style":"'), `${look} names a site style`)
  }
})

test('the card follows the dark scheme through look tokens alone', (t) => {
  const css = cssOf(siteWith(inserted('with-footer')))
  t.diagnostic(`with-footer card css ${css.length} bytes, plain ${cssOf(siteWith(inserted())).length}, empty page ${cssOf(siteWith()).length}`)
  assert.ok(css.includes('background-color:var(--s-bg)'))
  assert.ok(!/s-scheme-dark\) \.c\d/.test(css), 'no dark rule of its own is needed')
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
