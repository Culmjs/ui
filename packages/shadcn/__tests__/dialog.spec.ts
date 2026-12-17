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
  kinds: ['column', 'row', 'box', 'text', 'button', 'form', 'field'],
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
    [['trigger', 'surface.overlay'], ['panel', 'surface.height'], ['panel', 'surface.overlay'], ['overlay', 'surface.overlay'], ['content', 'surface.overlay'], ['username', 'surface.post'], ['cancel', 'surface.overlay'], ['save', 'surface.overlay'], ['dismiss', 'surface.overlay'], ['close', 'surface.overlay']].map(([id, rule]) => ['POLICY_VIOLATION', rule, `d1.${id}`]),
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

// Only the trigger is drawn on a closed page, so it is the only button culm check reads: it has the tap-target allow. Cancel, Save changes and the footer Close are 36 px but never read (no entry: the allow list is what check measured); the close X is 16 px, under the 24 px floor (gap tap-floor).
test('the trigger is the one button of the block with a tap-target allow: the others are not drawn closed, and the close X is under the floor', () => {
  const walk = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(walk)]
  const buttons = walk(inserted()).filter((n) => n.kind === 'button').map((n) => n.id.replace(/^d1\./, ''))
  assert.deepEqual(buttons.sort(), ['cancel', 'close', 'dismiss', 'save', 'trigger'])
  assert.deepEqual(ui.allow!.filter((a) => a.block === 'shadcn.dialog'), [{ rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' }])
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

test('the close X fades its opacity over 150 ms (transition-opacity), 70% to 100% on hover', () => {
  assert.deepEqual(find(inserted(), 'd1.close')!.style?.base?.transition, { what: 'opacity', ms: 150, ease: 'smooth' })
})

// K6: the demo's body, between the header and the footer. A core field must sit in a form (validate/tree.ts:1688-1692), so the body is a form; it is hidden at first (the reference dialog-open.html has no body), which needs `required: false` (validate/required.ts).
test('dialog body holds the demo\'s Name and Username fields in a grid gap-4', () => {
  const root = inserted()
  assert.deepEqual(find(root, 'd1.content')!.children!.map((n) => n.id), ['d1.header', 'd1.body', 'd1.footer', 'd1.close'], 'the body is between the header and the footer')
  const body = find(root, 'd1.body')!
  assert.deepEqual([body.kind, body.style!.base!.gap, body.style!.base!.hidden, body.required], ['form', 16, true, false])
  assert.deepEqual(body.children!.map((f) => [f.kind, f.props!.label, f.required]), [['field', 'Name', false], ['field', 'Username', false]])
  // a form's explicit post names are unique (validate/origins.ts:185-193)
  assert.deepEqual(body.children!.map((f) => f.props!.post), [undefined, 'username'])
  assert.equal(readSettings(registry, root).fields, undefined, 'a show action does not read back')
  const shown = set(root, 'fields', 'show')
  assert.equal(find(shown, 'd1.body')!.style!.base!.hidden, undefined)
  assert.deepEqual(set(shown, 'fields', ''), root)
  for (const r of [root, shown]) {
    assert.deepEqual(validateSite(siteWith(r), registry), [])
    const page = compilePage(siteWith(r), 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  }
  const page = compilePage(siteWith(shown), 'home', { registry })
  assert.ok(page.ok)
  const dialog = page.html.slice(page.html.indexOf('<dialog'), page.html.indexOf('</dialog>'))
  assert.deepEqual([...dialog.matchAll(/<input name="([a-z]+)" class/g)].map((m) => m[1]), ['name', 'username'], 'the fields post as name and username')
  // Name is autocompleted as a name and Username is not (a full name filled into a username): core writes autocomplete for the role `name` or `email` only (compile/elementsForm.ts:343-349)
  assert.deepEqual([...dialog.matchAll(/<input name="(?:name|username)"[^>]*>/g)].map((m) => /autocomplete="([a-z]+)"/.exec(m[0])?.[1]), ['name', undefined])
  // two dialogs on one page validate (the shown body's form id is shared, `profile`)
  const site = siteWith(shown)
  site.pages[0].root.children!.push(inserted('d2'))
  assert.deepEqual(validateSite(site, registry), [])
})

// The inserted tree changed at version 2 (the body, the content's slot align): a version 1 block is not as inserted, and the README has the migration note.
test('shadcn.dialog is at version 3, and a version 1 or 2 origin is no longer as inserted', () => {
  assert.equal(registry.block('shadcn.dialog')?.version, 3)
  const root = inserted()
  assert.equal(root.origin?.version, 3)
  assert.ok(isAsInserted(registry, root))
  for (const version of [1, 2]) assert.ok(!isAsInserted(registry, { ...root, origin: { ...root.origin!, version } }))
})

// The layer fades in and out (core beta10's opening) and takes no scale: a transform on it would make it the containing block of the fixed overlay and content, and the overlay would stop 18 px short of the screen's edge (gap dialog-open-animation, task M2).
test('shadcn.dialog: the layer opens with a fade and no scale or transform', () => {
  const layer = find(inserted(), 'd1.panel')!
  assert.deepEqual(layer.style!.base!.transition, { what: 'opacity', ms: 200, ease: 'out', opening: true })
  assert.deepEqual([layer.style!.base!.opacity, layer.style!.open!.opacity], [0, 1])
  for (const k of ['scale', 'move', 'rotate', 'tilt', 'skew']) assert.ok(!(k in layer.style!.base!) && !(k in layer.style!.open!), k)
})
