import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Look, Node, SiteDocument, SurfaceProfile } from '@culmjs/core'
import ui from '../src/index.ts'
import { OVERLAY, TRANSPARENT } from '../src/palette.ts'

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

// The smallest profile that allows every kind the dialog uses, so what refuses it is the dialog's layer and not a kind.
const PROFILE: SurfaceProfile = {
  kinds: ['column', 'row', 'box', 'text', 'button'],
  blocks: ['shadcn.dialog'],
  layout: 'desktop',
  elements: 160,
  depth: 8,
}

const registry = createRegistry()
registry.use(ui)

const inserted = (rootId = 'd1'): Node => {
  const r = insertBlock(registry, 'shadcn.dialog', 'default', rootId)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}

const siteWith = (node?: Node): SiteDocument => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = node ? [node] : []
  return site
}

const find = (n: Node, id: string): Node | undefined =>
  n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean)

test('the registry has shadcn.dialog: a trigger button and a dialog layer, with no island', () => {
  const root = inserted()
  assert.equal(registry.block('shadcn.dialog')?.id, 'shadcn.dialog')
  const trigger = find(root, 'd1.trigger')!
  const panel = find(root, 'd1.panel')!
  assert.equal(trigger.kind, 'button')
  assert.equal(trigger.props?.command, 'show-modal')
  assert.equal(panel.props?.layer, 'dialog')
  assert.ok(!JSON.stringify(root).includes('"island"'))
})

test('insertBlock rewrites opens, so the trigger and the close button still point at the dialog under any root id', () => {
  for (const id of ['d1', 'dlgtwo']) {
    const root = inserted(id)
    assert.equal(find(root, `${id}.trigger`)!.props?.opens, `${id}.panel`)
    assert.equal(find(root, `${id}.close`)!.props?.opens, `${id}.panel`)
    assert.deepEqual(validateSite(siteWith(root), registry), [], id)
  }
})

test('it validates on a site, as a second dialog beside the first', () => {
  const site = siteWith(inserted('d1'))
  site.pages[0].root.children!.push(inserted('d2'))
  assert.deepEqual(validateSite(site, registry), [])
})

test('a surface refuses it: the layer, the commands that open or close it and the fixed overlay and content (surface.overlay), and the 100vh of the layer (surface.height)', (t) => {
  const problems = validateSite(siteWith(inserted()), registry, PROFILE)
  t.diagnostic(JSON.stringify(problems))
  assert.deepEqual(
    problems.map((p) => [p.code, p.rule, p.nodeId]),
    [['trigger', 'surface.overlay'], ['panel', 'surface.height'], ['panel', 'surface.overlay'], ['overlay', 'surface.overlay'], ['content', 'surface.overlay'], ['cancel', 'surface.overlay'], ['save', 'surface.overlay'], ['dismiss', 'surface.overlay'], ['close', 'surface.overlay']].map(([id, rule]) => ['POLICY_VIOLATION', rule, `d1.${id}`]),
  )
})

test('the settings are written and read back: trigger label, title, description and both buttons\' labels', () => {
  const root = set(set(set(set(set(inserted(), 'label', 'Edit profile'), 'title', 'Edit profile'), 'description', 'Make changes here.'), 'cancelLabel', 'Dismiss'), 'saveLabel', 'Apply')
  const s = readSettings(registry, root)
  assert.deepEqual([s.label, s.title, s.description, s.cancelLabel, s.saveLabel], ['Edit profile', 'Edit profile', 'Make changes here.', 'Dismiss', 'Apply'])
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  assert.ok(isAsInserted(registry, inserted()))
})

// The guide says the two buttons take no link: core refuses a button that has a command and a link.
test('Cancel and Save changes have no link setting, and a link written on one is refused by core (a button with a command cannot also have a link)', () => {
  assert.deepEqual(Object.keys(readSettings(registry, inserted())).sort(), ['cancelLabel', 'description', 'footerCloseLabel', 'label', 'saveLabel', 'title'])
  const root = inserted()
  find(root, 'd1.cancel')!.props!.link = { page: '/' }
  assert.deepEqual(validateSite(siteWith(root), registry).map((p) => [p.nodeId, p.message]), [['d1.cancel', 'A button with a command cannot also have a link.']])
})

// R6: the trigger and the footer's buttons are the exact shadcn buttons of their variant, cloned.
const buttonOf = (variant: string): Node => {
  const r = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(r.ok)
  const set = applySetting(registry, r.root, 'variant', variant)
  assert.ok(set.ok)
  return set.root
}
test('the trigger is the outline button, Cancel the outline and Save changes the default button, as shadcn.button draws them', () => {
  const root = inserted()
  for (const [id, variant] of [['d1.trigger', 'outline'], ['d1.cancel', 'outline'], ['d1.save', 'default'], ['d1.dismiss', 'outline']] as const) {
    const { phone, ...style } = find(root, id)!.style!
    // the footer's Close button is hidden at first: the one thing its style adds to the shadcn button's
    if (id === 'd1.dismiss') assert.equal(style.base!.hidden, true), delete style.base!.hidden
    assert.deepEqual(style, buttonOf(variant).style, id)
    assert.notEqual(find(root, id)!.style, buttonOf(variant).style)
    if (id !== 'd1.trigger') assert.deepEqual(phone, { width: 'fill', order: { 'd1.cancel': 2, 'd1.save': 1, 'd1.dismiss': 0 }[id] }, `${id} on a phone: full width, in the order flex-col-reverse gives (Close, Save changes, Cancel)`)
  }
})

test('the footer is a row, right aligned, 8 px apart, and a column on a phone; the header is 8 px apart and centred on a phone', () => {
  const root = inserted()
  const footer = find(root, 'd1.footer')!
  assert.equal(footer.kind, 'row')
  assert.deepEqual([footer.style?.base?.gap, footer.style?.base?.justify, footer.style?.phone?.direction], [8, 'end', 'column'])
  const header = find(root, 'd1.header')!
  assert.deepEqual([header.style?.base?.gap, header.style?.phone?.textAlign], [8, 'center'])
})

test('the content is shadcn\'s numbers: 24 padding, 16 gap, 10 px corners, a border, the shadow lg, 512 px at most, fixed and centred as shadcn\'s is; the overlay is a fixed node over the viewport', () => {
  const root = inserted()
  const b = find(root, 'd1.content')!.style!.base!
  assert.deepEqual([b.padding, b.gap, b.radius, b.maxWidth, b.border, b.shadow, b.bg], [24, 16, 10, { n: 512, unit: 'px' }, { width: 1, color: { style: 'shadcn-border' } }, { style: 'shadcn-shadow-lg' }, { style: 'shadcn-background' }])
  // `fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] max-w-[calc(100%-2rem)]`: 50% from the top and a half-height lift, 16 px from each side, centred between them
  assert.deepEqual([b.position, b.place, b.move], ['fixed', 'center', { x: { n: 0, unit: 'px' }, y: { n: -50, unit: '%' } }])
  assert.deepEqual(b.inset, { top: { n: 50, unit: '%' }, right: { n: 16, unit: 'px' }, left: { n: 16, unit: 'px' } })
  const o = find(root, 'd1.overlay')!.style!.base!
  assert.deepEqual([o.position, o.bg], ['fixed', OVERLAY])
  assert.deepEqual(o.inset, { top: { n: 0, unit: 'px' }, right: { n: 0, unit: 'px' }, bottom: { n: 0, unit: 'px' }, left: { n: 0, unit: 'px' } })
  assert.equal(find(root, 'd1.panel')!.style!.base!.bg, TRANSPARENT, 'the layer itself draws nothing: the overlay node does')
  const children = find(root, 'd1.panel')!.children!.map((n) => n.id)
  assert.deepEqual(children, ['d1.overlay', 'd1.content'], 'the overlay is first, so the content paints over it')
})

test('the close X is a 16 px square with a close icon, shadcn\'s 70% opacity and 100% on hover, 16 px from the top right', () => {
  const x = find(inserted(), 'd1.close')!
  assert.deepEqual([x.props?.icon, x.props?.iconOnly, x.props?.command], ['close', true, 'close'])
  const b = x.style!.base!
  assert.deepEqual([b.width, b.height, b.opacity, b.position, b.radius], [{ n: 16, unit: 'px' }, { n: 16, unit: 'px' }, 0.7, 'absolute', 2])
  assert.deepEqual(b.inset, { top: { n: 16, unit: 'px' }, right: { n: 16, unit: 'px' } })
  assert.equal(x.style!.hover!.opacity, 1)
})

test('the colours are palette tokens and the two named literals (TRANSPARENT, OVERLAY)', () => {
  const json = JSON.stringify(inserted())
  const hex = json.match(/#[0-9a-fA-F]{6,8}/g) ?? []
  assert.deepEqual([...new Set(hex)].sort(), [OVERLAY, TRANSPARENT].sort())
})

test('it is the shadcn.dialog guide: 500 characters or fewer, says it is site only, and names the settings', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.dialog')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/site only/i.test(g) && /cancelLabel, saveLabel/.test(g))
})

// Every button of the block has its tap-target allow by part name, except the close X: it is 16 px, under the 24 px floor of an allow (gap tap-floor), so it has no entry.
const TAP_FLOOR_GAP = ['close']
test('every button node of the inserted tree has a tap-target allow for its part, but the close X (gap tap-floor)', () => {
  const walk = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(walk)]
  const buttons = walk(inserted()).filter((n) => n.kind === 'button').map((n) => n.id.replace(/^d1\./, ''))
  assert.deepEqual(buttons.sort(), ['cancel', 'close', 'dismiss', 'save', 'trigger'])
  const allowed = buttons.filter((part) => !TAP_FLOOR_GAP.includes(part))
  for (const part of allowed) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === 'shadcn.dialog' && a.part === part), part)
  for (const part of TAP_FLOOR_GAP) assert.ok(!ui.allow!.some((a) => a.block === 'shadcn.dialog' && a.part === part), `${part} is under the floor: an entry would do nothing`)
  for (const a of ui.allow!.filter((a) => a.block === 'shadcn.dialog')) assert.ok(allowed.includes(a.part!), `${a.part} is no button of the block`)
})

// DialogContent's showCloseButton (the X, shown at first) and DialogFooter's (the outline Close button, hidden at first).
test('the X is shown and the footer Close hidden at first; the settings swap them, and the label of the footer Close is a setting', () => {
  const root = inserted()
  assert.equal(find(root, 'd1.close')!.style!.base!.hidden, undefined)
  assert.equal(find(root, 'd1.dismiss')!.style!.base!.hidden, true)
  assert.deepEqual([find(root, 'd1.dismiss')!.props!.label, find(root, 'd1.dismiss')!.props!.command], ['Close', 'close'])
  const both = set(set(set(root, 'showClose', ''), 'footerClose', 'show'), 'footerCloseLabel', 'Done')
  assert.equal(find(both, 'd1.close')!.style!.base!.hidden, true)
  assert.equal(find(both, 'd1.dismiss')!.style!.base!.hidden, undefined)
  assert.equal(find(both, 'd1.dismiss')!.props!.label, 'Done')
  assert.deepEqual(validateSite(siteWith(both), registry), [])
  const page = compilePage(siteWith(both), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
})
