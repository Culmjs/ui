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

// the demo's fields and the third footer button are optional parts: the settings `fields` and `footerClose` put them in
const everything = (rootId = 'd1'): Node => set(set(inserted(rootId), 'fields', 'show'), 'footerClose', 'show')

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

test('a surface refuses it: the layer and the commands that open or close it (surface.overlay)', (t) => {
  const problems = validateSite(siteWith(inserted()), registry, PROFILE)
  t.diagnostic(JSON.stringify(problems))
  assert.deepEqual(
    problems.map((p) => [p.code, p.rule, p.nodeId]),
    [['trigger', 'surface.overlay'], ['panel', 'surface.overlay'], ['cancel', 'surface.overlay'], ['save', 'surface.overlay'], ['close', 'surface.overlay']].map(([id, rule]) => ['POLICY_VIOLATION', rule, `d1.${id}`]),
  )
})

test('the settings are written and read back: trigger label, title, description and both buttons\' labels', () => {
  const root = set(set(set(set(set(inserted(), 'label', 'Edit profile'), 'title', 'Edit profile'), 'description', 'Make changes here.'), 'cancelLabel', 'Dismiss'), 'saveLabel', 'Apply')
  const s = readSettings(registry, root)
  assert.deepEqual([s.label, s.title, s.description, s.cancelLabel, s.saveLabel], ['Edit profile', 'Edit profile', 'Make changes here.', 'Dismiss', 'Apply'])
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  assert.ok(isAsInserted(registry, inserted()))
})

// The guide says the two buttons take no link: core used to refuse a button with a command and a link; beta10 allows it for close.
test('Cancel and Save changes have no link setting, and a link written on one is allowed by core now (a close command may also follow a link)', () => {
  // footerClose and fields read back (a choice of optional parts); footerCloseLabel is left out until the Close button is there
  assert.deepEqual(Object.keys(readSettings(registry, inserted())).sort(), ['cancelLabel', 'description', 'fields', 'footerClose', 'label', 'saveLabel', 'title'])
  assert.deepEqual(Object.keys(readSettings(registry, everything())).sort(), ['cancelLabel', 'description', 'fields', 'footerClose', 'footerCloseLabel', 'label', 'saveLabel', 'title'])
  const root = inserted()
  find(root, 'd1.cancel')!.props!.link = { page: '/' }
  // core beta10 (CHANGELOG: a button that closes a dialog may also follow its link): a close command with a link is allowed now; the kit still offers no link setting
  assert.deepEqual(validateSite(siteWith(root), registry).map((p) => [p.nodeId, p.message]), [])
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
  const root = everything()
  for (const [id, variant] of [['d1.trigger', 'outline'], ['d1.cancel', 'outline'], ['d1.save', 'default'], ['d1.dismiss', 'outline']] as const) {
    const { phone, ...style } = find(root, id)!.style!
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

test('the dialog IS the panel: shadcn\'s numbers (24 padding, 16 gap, 10 px corners, a border, the shadow lg, 512 px at most), core\'s backdrop, centred by the browser, and no overlay node', () => {
  const root = inserted()
  const panel = find(root, 'd1.panel')!
  const b = panel.style!.base!
  assert.deepEqual([b.padding, b.gap, b.radius, b.width, b.border, b.shadow, b.bg], [24, 16, 10, { n: 512, unit: 'px' }, { width: 1, color: { style: 'shadcn-border' } }, { style: 'shadcn-shadow-lg' }, { style: 'shadcn-background' }])
  // shadcn's content has no max height (core has no `none`: 2000 px stands in) and no scroll container (`overflow: visible` over the browser's `auto`: the alert dialog's media square drew 11 px off)
  assert.deepEqual([b.maxHeight, b.overflow], [{ n: 2000, unit: 'px' }, 'visible'])
  // the browser centres a modal dialog (`inset: 0; margin: auto`); a `top: 50%` makes a dialog taller than half the screen jump up (Chrome's over-constrained `bottom: 0`)
  for (const k of ['inset', 'move', 'margin', 'position']) assert.ok(!(k in b), k)
  // core's `::backdrop` is shadcn's `bg-black/50`, over the whole screen, and there is no node for it
  assert.equal(b.backdrop, OVERLAY)
  assert.equal(OVERLAY, '#00000080')
  assert.ok(!JSON.stringify(root).includes('verlay'), 'no overlay node and no Overlay name')
  assert.deepEqual(panel.children!.map((n) => n.id), ['d1.header', 'd1.footer', 'd1.close'], 'the parts are the dialog\'s own children: no content node, and the optional body is absent')
  assert.equal(find(root, 'd1.content'), undefined)
})

test('the close X is a 16 px square with a close icon, shadcn\'s 70% opacity and 100% on hover, 16 px from the top right', () => {
  const x = find(inserted(), 'd1.close')!
  assert.deepEqual([x.props?.icon, x.props?.iconOnly, x.props?.command], ['close', true, 'close'])
  const b = x.style!.base!
  assert.deepEqual([b.width, b.height, b.opacity, b.position, b.radius], [{ n: 16, unit: 'px' }, { n: 16, unit: 'px' }, 0.7, 'absolute', 2])
  assert.deepEqual(b.inset, { top: { n: 16, unit: 'px' }, right: { n: 16, unit: 'px' } })
  assert.equal(x.style!.hover!.opacity, 1)
})

test('the colours are palette tokens and the two named literals (TRANSPARENT, OVERLAY: the backdrop)', () => {
  const json = JSON.stringify(everything())
  const hex = json.match(/#[0-9a-fA-F]{6,8}/g) ?? []
  assert.deepEqual([...new Set(hex)].sort(), [OVERLAY, TRANSPARENT].sort())
})

test('it is the shadcn.dialog guide: 500 characters or fewer, says it is site only, and names the settings', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.dialog')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/site only/i.test(g) && /cancelLabel, saveLabel/.test(g))
  // review I2: the panel's 13 px only sets the width, and text a site adds inside inherits it
  assert.ok(/text size of 13/.test(g) && /set its own size/.test(g), g)
})

// Only the trigger is drawn on a closed page, so it is the only button culm check reads: it has the tap-target allow. Cancel, Save changes and the footer Close are 36 px but never read (no entry: the allow list is what check measured); the close X is 16 px, never read either, and has its entry with `floor: 16`.
test('the trigger and the 16 px close X have a tap-target allow: the other buttons are not drawn closed', () => {
  const walk = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(walk)]
  const buttons = walk(everything()).filter((n) => n.kind === 'button').map((n) => n.id.replace(/^d1\./, ''))
  assert.deepEqual(buttons.sort(), ['cancel', 'close', 'dismiss', 'save', 'trigger'])
  assert.deepEqual(ui.allow!.filter((a) => a.block === 'shadcn.dialog'), [{ rule: 'tap-target', block: 'shadcn.dialog', part: 'trigger' }, { rule: 'tap-target', block: 'shadcn.dialog', part: 'close', floor: 16 }])
})

// DialogContent's showCloseButton (the X, shown at first) and DialogFooter's (the outline Close button, hidden at first).
test('the X is shown and the footer Close absent at first; the settings swap them, and the label of the footer Close is a setting', () => {
  const root = inserted()
  assert.equal(find(root, 'd1.close')!.style!.base!.hidden, undefined)
  assert.equal(find(root, 'd1.dismiss'), undefined, 'an optional part: not in the tree, so not in the page')
  assert.equal(readSettings(registry, root).footerClose, '')
  const shown = set(root, 'footerClose', 'show')
  assert.deepEqual([find(shown, 'd1.dismiss')!.props!.label, find(shown, 'd1.dismiss')!.props!.command], ['Close', 'close'])
  assert.equal(readSettings(registry, shown).footerClose, 'show')
  assert.deepEqual(set(shown, 'footerClose', ''), root)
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
  assert.deepEqual(find(root, 'd1.panel')!.children!.map((n) => n.id), ['d1.header', 'd1.footer', 'd1.close'], 'an optional part: absent at first')
  const shown = set(root, 'fields', 'show')
  assert.deepEqual(find(shown, 'd1.panel')!.children!.map((n) => n.id), ['d1.header', 'd1.body', 'd1.footer', 'd1.close'], 'the body is between the header and the footer')
  const body = find(shown, 'd1.body')!
  assert.deepEqual([body.kind, body.style!.base!.gap, body.style!.base!.hidden, body.required], ['form', 16, undefined, false])
  assert.deepEqual(body.children!.map((f) => [f.kind, f.props!.label, f.required]), [['field', 'Name', false], ['field', 'Username', false]])
  // a form's explicit post names are unique (validate/origins.ts:185-193)
  assert.deepEqual(body.children!.map((f) => f.props!.post), [undefined, 'username'])
  assert.deepEqual([readSettings(registry, root).fields, readSettings(registry, shown).fields], ['', 'show'], 'the choice reads back from the parts the tree holds')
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

// The inserted tree changed at version 2 (the body, the content's slot align) and at 4 (the dialog is the panel itself: no overlay and content nodes): an older block is not as inserted, and the README has the migration notes.
test('shadcn.dialog is at version 4, and a version 1, 2 or 3 origin is no longer as inserted', () => {
  assert.equal(registry.block('shadcn.dialog')?.version, 4)
  const root = inserted()
  assert.equal(root.origin?.version, 4)
  assert.ok(isAsInserted(registry, root))
  for (const version of [1, 2, 3]) assert.ok(!isAsInserted(registry, { ...root, origin: { ...root.origin!, version } }))
})

// shadcn's DialogContent: `fade-in-0 zoom-in-95` on open, `fade-out-0 zoom-out-95` on close, 200 ms. Core beta.10 plays `opening` on a dialog layer, so the layer node itself fades and zooms.
test('shadcn.dialog: the panel opens with a fade and a zoom from 95%, 200 ms, ease out, and the backdrop is the dialog\'s own', () => {
  const panel = find(inserted(), 'd1.panel')!
  assert.deepEqual(panel.style!.base!.transition, { what: 'all', ms: 200, ease: 'out', opening: true })
  assert.deepEqual([panel.style!.base!.opacity, panel.style!.base!.scale, panel.style!.open!.opacity, panel.style!.open!.scale], [0, 0.95, 1, 1])
  assert.equal(panel.style!.base!.backdrop, '#00000080')
})

// shadcn's Dialog closes on Escape and on a click outside (Radix Dialog's onPointerDownOutside is not prevented); core's closedBy 'any' is exactly that (a browser without closedBy closes it on Escape only).
test('shadcn.dialog closes on a click outside as well as Escape: closedBy any', () => {
  assert.equal(find(inserted(), 'd1.panel')!.props!.closedBy, 'any')
})

// The panel's font size is 13 (so the browser's own `max-width: calc(100% - 6px - 2em)` on a modal dialog is shadcn's `calc(100% - 2rem)`: 2em at 13 px + 6 px is 32 px; gap dialog-width-font-size). Nothing inside may inherit it.
test('the panel\'s 13 px font size is only the width: every text, button, field and icon under it sets its own size', () => {
  const panel = find(inserted(), 'd1.panel')!
  assert.equal(panel.style!.base!.size, 13)
  const bad: string[] = []
  const walk = (n: Node, sized: boolean) => {
    const own = n.style?.base?.size !== undefined
    if (!sized && !own && ['text', 'button', 'field', 'icon', 'input', 'textarea'].includes(n.kind)) bad.push(n.id)
    for (const k of n.children ?? []) walk(k, sized || own)
  }
  for (const k of panel.children!) walk(k, false)
  assert.deepEqual(bad, [])
})

// gap dialog-width-font-size: the panel's 13 px is what makes the browser's own width clamp shadcn's `calc(100% - 2rem)`. A site whose `styles.textRange` starts above 13 refuses the block (core validate/required.ts:220-227), as it already refuses the blocks that draw 12 px text (attachment, attachment-group, badge, bubble's confirm look, kbd, message).
test('a site whose text range starts above 13 refuses the dialog at its panel\'s size, and one that starts at 13 or less does not (gap dialog-width-font-size)', () => {
  const styles = (min: number): SiteDocument['styles'] => ({ colors: [], text: [], space: { xs: 4, s: 8, m: 16, l: 24, xl: 32, '2xl': 48 }, shadows: [], textRange: { min, max: 48 } })
  const site = siteWith(inserted())
  site.styles = styles(14)
  assert.deepEqual(validateSite(site, registry).map((p) => [p.rule ?? p.code, p.nodeId, p.message]), [['textRange', 'd1.panel', "A text size of 13 is outside the site's range of 14 to 48."]])
  site.styles = styles(13)
  assert.deepEqual(validateSite(site, registry), [])
})

// A dialog stored before the parts were optional holds both of them, hidden: it is still as inserted, reads the choice from the parts it holds, and a setting takes a part out.
test('a dialog stored with the body and the Close button hidden is still as inserted, and the settings put them in and take them out', () => {
  const hide = (n: Node, id: string): void => {
    if (n.id === id) n.style = { ...n.style, base: { ...n.style!.base, hidden: true } }
    for (const c of n.children ?? []) hide(c, id)
  }
  const old = structuredClone(everything())
  hide(old, 'd1.body')
  hide(old, 'd1.dismiss')
  assert.ok(isAsInserted(registry, old))
  assert.ok(isAsInserted(registry, inserted()) && isAsInserted(registry, everything()))
  assert.equal(find(set(old, 'fields', ''), 'd1.body'), undefined)
  assert.deepEqual(set(set(old, 'fields', ''), 'footerClose', ''), inserted())
})
