import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node, SiteDocument, SurfaceProfile } from '@culmjs/core'
import ui from '../src/index.ts'
import { OVERLAY } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const PROFILE: SurfaceProfile = { kinds: ['column', 'row', 'box', 'text', 'button', 'icon'], blocks: ['shadcn.alert-dialog'], layout: 'desktop', elements: 160, depth: 8 }

const registry = createRegistry()
registry.use(ui)

const inserted = (rootId = 'ad1'): Node => {
  const r = insertBlock(registry, 'shadcn.alert-dialog', 'default', rootId)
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
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]

test('the registry has shadcn.alert-dialog: a trigger button and a dialog layer, with no island and no close X', () => {
  const root = inserted()
  assert.equal(registry.block('shadcn.alert-dialog')?.id, 'shadcn.alert-dialog')
  assert.equal(find(root, 'ad1.trigger')!.props?.command, 'show-modal')
  assert.equal(find(root, 'ad1.panel')!.props?.layer, 'dialog')
  assert.ok(!JSON.stringify(root).includes('"island"'))
  assert.equal(find(root, 'ad1.close'), undefined, 'an alert dialog has no Close button')
  assert.ok(!nodes(root).some((n) => n.props?.icon), 'no icon')
})

test('insertBlock rewrites opens, so the trigger and Cancel still point at the dialog under any root id', () => {
  for (const id of ['ad1', 'alerttwo']) {
    const root = inserted(id)
    assert.equal(find(root, `${id}.trigger`)!.props?.opens, `${id}.panel`)
    assert.equal(find(root, `${id}.cancel`)!.props?.opens, `${id}.panel`)
    assert.deepEqual(validateSite(siteWith(root), registry), [], id)
  }
})

test('it validates as a second dialog beside the shadcn.dialog on one site', () => {
  const site = siteWith(inserted('ad1'))
  const d = insertBlock(registry, 'shadcn.dialog', 'default', 'd1')
  assert.ok(d.ok)
  site.pages[0].root.children!.push(d.root)
  assert.deepEqual(validateSite(site, registry), [])
})

test('a surface refuses it: the layer and the commands (surface.overlay)', () => {
  const problems = validateSite(siteWith(inserted()), registry, PROFILE)
  assert.ok(problems.every((p) => p.code === 'POLICY_VIOLATION'))
  assert.deepEqual([...new Set(problems.map((p) => p.rule))], ['surface.overlay'])
  assert.deepEqual(problems.filter((p) => p.rule === 'surface.overlay').map((p) => p.nodeId).sort(), ['ad1.cancel', 'ad1.panel', 'ad1.trigger'])
})

test('the settings are written and read back: trigger label, title, description, Cancel\'s label, Continue\'s label and link', () => {
  let root = set(set(set(inserted(), 'label', 'Delete account'), 'title', 'Delete it?'), 'description', 'This cannot be undone.')
  root = set(set(set(root, 'cancelLabel', 'Keep'), 'actionLabel', 'Delete'), 'actionLink', { url: 'https://example.com/delete' })
  const s = readSettings(registry, root)
  assert.deepEqual([s.label, s.title, s.description, s.cancelLabel, s.actionLabel], ['Delete account', 'Delete it?', 'This cannot be undone.', 'Keep', 'Delete'])
  assert.deepEqual(s.actionLink, { url: 'https://example.com/delete' })
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  assert.ok(isAsInserted(registry, inserted()))
})

// The guide says Cancel takes no link and Continue is a link: Cancel is a close command (a command and a link cannot go together, validate/tree.ts:2013), Continue an <a>.
test('Cancel closes the dialog and has no link setting; Continue is a link to the home page at first and an <a> on the page', () => {
  assert.deepEqual(Object.keys(readSettings(registry, inserted())).sort(), ['actionLabel', 'actionLink', 'actionVariant', 'cancelLabel', 'cancelVariant', 'description', 'label', 'media', 'size', 'title'], 'icon reads back once the media is shown')
  const root = inserted()
  assert.deepEqual(find(root, 'ad1.action')!.props, { label: 'Continue', link: { page: '/' } })
  find(root, 'ad1.cancel')!.props!.link = { page: '/' }
  // core beta10 (CHANGELOG: a button that closes a dialog may also follow its link): a close command with a link is allowed now; the kit still offers no link setting
  assert.deepEqual(validateSite(siteWith(root), registry).map((p) => [p.nodeId, p.message]), [])
  const page = compilePage(siteWith(inserted()), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const dialog = page.html.slice(page.html.indexOf('<dialog'), page.html.indexOf('</dialog>'))
  assert.equal([...dialog.matchAll(/<button\b[^>]*command="close"/g)].length, 1, 'Cancel')
  assert.equal([...dialog.matchAll(/<a\b[^>]*href="/g)].length, 1, 'Continue')
})

// R6: Cancel and the trigger are the exact outline button, Continue the exact default button, cloned.
const buttonOf = (variant: string): Node => {
  const r = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(r.ok)
  return set(r.root, 'variant', variant)
}
test('the trigger and Cancel are shadcn.button\'s outline, Continue its default: the same style, cloned, and on a phone full width in the order flex-col-reverse gives', () => {
  const root = inserted()
  for (const [id, variant, order] of [['ad1.trigger', 'outline', undefined], ['ad1.cancel', 'outline', 1], ['ad1.action', 'default', 0]] as const) {
    const { phone, ...style } = find(root, id)!.style!
    assert.deepEqual(style, buttonOf(variant).style, id)
    assert.notEqual(find(root, id)!.style, buttonOf(variant).style)
    if (order !== undefined) assert.deepEqual(phone, { width: 'fill', order }, id)
    else assert.equal(phone, undefined)
  }
})

// Only the trigger is drawn on a closed page, so it is the only button culm check reads: it has the tap-target allow. Cancel and Continue are 36 px but never read (no entry: the allow list is what check measured).
test('the trigger is the one button of the block with a tap-target allow: the others are not drawn closed', () => {
  const buttons = nodes(inserted()).filter((n) => n.kind === 'button').map((n) => n.id.replace(/^ad1\./, ''))
  assert.deepEqual(buttons.sort(), ['action', 'cancel', 'trigger'])
  assert.deepEqual(ui.allow!.filter((a) => a.block === 'shadcn.alert-dialog'), [{ rule: 'tap-target', block: 'shadcn.alert-dialog', part: 'trigger' }])
})

test('the header is 6 px apart (centred on a phone), the title 18 over 28 at weight 600, the footer a right aligned row 8 px apart that is a column on a phone', () => {
  const root = inserted()
  const header = find(root, 'ad1.header')!
  assert.deepEqual([header.style?.phone?.gap, header.style?.phone?.textAlign], [6, 'center'])
  assert.equal(find(root, 'ad1.copy')!.style!.base!.gap, 6)
  const t = find(root, 'ad1.title')!.style!.base!
  assert.deepEqual([t.size, t.lineHeight, t.weight, t.color], [18, 28 / 18, 600, { style: 'shadcn-foreground' }])
  const d = find(root, 'ad1.description')!.style!.base!
  assert.deepEqual([d.size, d.lineHeight, d.weight, d.color], [14, 20 / 14, 400, { style: 'shadcn-muted-foreground' }])
  const footer = find(root, 'ad1.footer')!
  assert.deepEqual([footer.kind, footer.style?.base?.gap, footer.style?.base?.justify, footer.style?.phone?.direction], ['row', 8, 'end', 'column'])
})

test('the panel is the dialog\'s: the same shape and the same backdrop, no overlay or content node; the alert dialog sets no closedBy, so Escape closes it and a click outside does not', () => {
  const a = inserted('x')
  const d = insertBlock(registry, 'shadcn.dialog', 'default', 'x')
  assert.ok(d.ok)
  assert.deepEqual(find(a, 'x.panel')!.style, find(d.root, 'x.panel')!.style)
  assert.equal(find(a, 'x.panel')!.style!.base!.backdrop, OVERLAY)
  assert.ok(!JSON.stringify(a).includes('verlay'))
  assert.equal(find(a, 'x.content'), undefined)
  assert.deepEqual(find(a, 'x.panel')!.children!.map((n) => n.id), ['x.header', 'x.footer'])
  // Radix's AlertDialog closes on Escape and not on a click outside: a modal dialog with no closedBy is closerequest (HTML standard), and no attribute is written, so a browser without closedBy does the same
  assert.ok(!('closedBy' in find(a, 'x.panel')!.props!))
  assert.equal(find(d.root, 'x.panel')!.props!.closedBy, 'any')
})

test('the panel opens with a fade and a zoom from 95%, 200 ms, and its 13 px font size is only the width: every text, button and icon under it sets its own size', () => {
  const panel = find(inserted(), 'ad1.panel')!
  assert.deepEqual(panel.style!.base!.transition, { what: 'all', ms: 200, ease: 'out', opening: true })
  assert.deepEqual([panel.style!.base!.opacity, panel.style!.base!.scale, panel.style!.open!.opacity, panel.style!.open!.scale], [0, 0.95, 1, 1])
  assert.equal(panel.style!.base!.size, 13)
  const bad: string[] = []
  const walk = (n: Node, sized: boolean) => {
    const own = n.style?.base?.size !== undefined
    if (!sized && !own && ['text', 'button', 'field', 'icon'].includes(n.kind)) bad.push(n.id)
    for (const k of n.children ?? []) walk(k, sized || own)
  }
  for (const k of panel.children!) walk(k, false)
  assert.deepEqual(bad, [])
  // the media square holds the icon, which sets its own size too
  for (const size of ['default', 'sm']) {
    const root = set(set(inserted(), 'media', 'show'), 'size', size)
    assert.equal(find(root, 'ad1.icon')!.style!.base!.size, 32)
  }
})

test('the colours are palette tokens and the one named literal (OVERLAY: the backdrop)', () => {
  const hex = JSON.stringify(inserted()).match(/#[0-9a-fA-F]{6,8}/g) ?? []
  assert.deepEqual([...new Set(hex)], [OVERLAY])
})

test('the guide is 500 characters or fewer, says it is site only, and names the settings and that there is no close X', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.alert-dialog')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/site only/i.test(g) && /cancelLabel, actionLabel, actionLink/.test(g) && /size \(default or sm\)/.test(g) && /media/.test(g) && /icon/.test(g))
  // review I2: the panel's 13 px only sets the width, and text a site adds inside inherits it
  assert.ok(/text size of 13/.test(g) && /set its own size/.test(g), g)
})

// size sm: max-w-xs, the header centred at every width, the footer `grid grid-cols-2` (two buttons side by side in written order at every width).
test('size sm writes a 320 px content, a centred header and a two column footer; default writes them back', () => {
  const sm = set(inserted(), 'size', 'sm')
  assert.deepEqual([find(sm, 'ad1.panel')!.style!.base!.width, find(sm, 'ad1.panel')!.style!.base!.maxWidth], [{ n: 320, unit: 'px' }, 'fill'])
  assert.deepEqual([find(sm, 'ad1.header')!.style!.base!.direction, find(sm, 'ad1.header')!.style!.base!.align, find(sm, 'ad1.header')!.style!.base!.textAlign], [undefined, 'center', 'center'])
  assert.equal(find(sm, 'ad1.footer')!.style!.phone!.direction, 'row')
  assert.deepEqual([(find(sm, 'ad1.cancel')!.slot as { grow?: number }).grow, (find(sm, 'ad1.action')!.slot as { grow?: number }).grow, find(sm, 'ad1.cancel')!.style!.phone!.order, find(sm, 'ad1.action')!.style!.phone!.order], [1, 1, 0, 0])
  assert.equal(readSettings(registry, sm).size, 'sm')
  assert.deepEqual(validateSite(siteWith(sm), registry), [])
  assert.deepEqual(set(sm, 'size', 'default'), inserted())
  // R6 still holds in sm: the buttons' own style is the shadcn button's but for that padding, the column they fill is the slot's grow
  assert.deepEqual(find(sm, 'ad1.cancel')!.style!.base, find(inserted(), 'ad1.cancel')!.style!.base)
  assert.deepEqual({ ...find(sm, 'ad1.action')!.style!.base, padding: 0 }, { ...find(inserted(), 'ad1.action')!.style!.base, padding: 0 })
  assert.deepEqual([find(sm, 'ad1.action')!.style!.base!.padding, find(inserted(), 'ad1.action')!.style!.base!.padding], [[8, 17, 8, 17], [8, 16, 8, 16]], 'a pixel more a side for the default button, which has no border to share the columns by')
})

// AlertDialogMedia: `mb-2 inline-flex size-16 items-center justify-center rounded-md bg-muted`, its svg size-8; hidden at first, shown by `media`, named by `icon`.
test('the media is a hidden 64 px muted square with a 32 px icon, shown by the media setting and named by the icon setting', () => {
  const root = inserted()
  // an optional part: absent at first, so not in the page; `media` puts it in and `icon` names it
  assert.equal(find(root, 'ad1.media'), undefined)
  assert.deepEqual([readSettings(registry, root).media, readSettings(registry, set(root, 'media', 'show')).media], ['', 'show'])
  const media = find(set(root, 'media', 'show'), 'ad1.media')!
  assert.deepEqual([media.style!.base!.hidden, media.style!.base!.width, media.style!.base!.height, media.style!.base!.radius, media.style!.base!.bg, media.style!.base!.margin], [undefined, { n: 64, unit: 'px' }, { n: 64, unit: 'px' }, 8, { style: 'shadcn-muted' }, [0, 0, 8, 0]])
  assert.deepEqual([find(set(root, 'media', 'show'), 'ad1.icon')!.props!.name, find(set(root, 'media', 'show'), 'ad1.icon')!.style!.base!.size], ['bell', 32])
  assert.deepEqual(set(set(root, 'media', 'show'), 'media', ''), root)
  const shown = set(set(root, 'media', 'show'), 'icon', 'mail')
  assert.equal(find(shown, 'ad1.icon')!.props!.name, 'mail')
  assert.deepEqual(validateSite(siteWith(shown), registry), [])
  const page = compilePage(siteWith(shown), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.deepEqual(validateSite(siteWith(set(set(set(shown, 'size', 'sm'), 'title', 'T'), 'actionLabel', 'Go')), registry), [])
})

// K5: the variants are shadcn.button's, written to Cancel's and Continue's own paths (button-group's `choose` over `variantLayers`).
test('actionVariant and cancelVariant choose any button variant; the drawn button is styleOf(variant)', () => {
  const VARIANTS = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']
  assert.deepEqual([readSettings(registry, inserted()).cancelVariant, readSettings(registry, inserted()).actionVariant], ['outline', 'default'])
  for (const v of VARIANTS)
    for (const [key, id, order] of [['actionVariant', 'ad1.action', 0], ['cancelVariant', 'ad1.cancel', 1]] as const) {
      const root = set(inserted(), key, v)
      const { phone, ...style } = find(root, id)!.style!
      assert.deepEqual(style, buttonOf(v).style, `${id} as ${v}`)
      assert.deepEqual(phone, { width: 'fill', order }, `${id} keeps its phone layer`)
      assert.equal(readSettings(registry, root)[key], v)
      assert.deepEqual(validateSite(siteWith(root), registry), [], `${id} as ${v}`)
    }
  // going round every variant leaves no path of the last one behind
  let root = inserted()
  for (const v of [...VARIANTS, 'default']) root = set(root, 'actionVariant', v)
  assert.deepEqual(find(root, 'ad1.action')!.style, find(inserted(), 'ad1.action')!.style)
  // the two choose over different buttons: one does not touch the other
  const both = set(set(inserted(), 'actionVariant', 'destructive'), 'cancelVariant', 'ghost')
  assert.deepEqual(find(both, 'ad1.action')!.style!.base!.bg, buttonOf('destructive').style!.base!.bg)
  assert.deepEqual(find(both, 'ad1.cancel')!.style!.base!.bg, undefined)
  // sm keeps its 17 px padding on Continue (R6's one exception) whatever the variant
  assert.deepEqual(find(set(set(inserted(), 'size', 'sm'), 'actionVariant', 'destructive'), 'ad1.action')!.style!.base!.padding, [8, 17, 8, 17])
})

// The inserted tree changed at version 2 (the body, the content's slot align) and at 4 (the alert dialog is the panel itself): an older block is not as inserted, and the README has the migration notes.
test('shadcn.alert-dialog is at version 4, and a version 1, 2 or 3 origin is no longer as inserted', () => {
  assert.equal(registry.block('shadcn.alert-dialog')?.version, 4)
  const root = inserted()
  assert.equal(root.origin?.version, 4)
  assert.ok(isAsInserted(registry, root))
  for (const version of [1, 2, 3]) assert.ok(!isAsInserted(registry, { ...root, origin: { ...root.origin!, version } }))
})

// gap dialog-width-font-size, for the alert dialog (see dialog.spec.ts): the same refusal at the panel's 13 px.
test('a site whose text range starts above 13 refuses the alert dialog at its panel\'s size (gap dialog-width-font-size)', () => {
  const site = siteWith(inserted())
  site.styles = { colors: [], text: [], space: { xs: 4, s: 8, m: 16, l: 24, xl: 32, '2xl': 48 }, shadows: [], textRange: { min: 14, max: 48 } }
  assert.deepEqual(validateSite(site, registry).map((p) => [p.nodeId, p.message]), [['ad1.panel', "A text size of 13 is outside the site's range of 14 to 48."]])
})
