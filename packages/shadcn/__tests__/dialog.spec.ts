import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Look, Node, SiteDocument, SurfaceProfile } from '@culmjs/core'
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

test('a surface refuses it with its own overlay rule', (t) => {
  const problems = validateSite(siteWith(inserted()), registry, PROFILE)
  t.diagnostic(JSON.stringify(problems))
  assert.ok(problems.length > 0)
  assert.deepEqual(
    problems.map((p) => [p.code, p.rule, p.message, p.nodeId]),
    ['d1.trigger', 'd1.panel', 'd1.close'].map((id) => [
      'POLICY_VIOLATION',
      'surface.overlay',
      'A surface cannot have a layer or a command that opens one.',
      id,
    ]),
  )
})

test('trigger label, title and description are written and read back', () => {
  const root = set(set(set(inserted(), 'label', 'Edit profile'), 'title', 'Edit profile'), 'description', 'Make changes here.')
  const s = readSettings(registry, root)
  assert.deepEqual([s.label, s.title, s.description], ['Edit profile', 'Edit profile', 'Make changes here.'])
  assert.deepEqual(validateSite(siteWith(root), registry), [])
  assert.ok(isAsInserted(registry, inserted()))
})

test('it follows the dark scheme through look tokens and costs this much css', (t) => {
  const css = (site: SiteDocument) => {
    const page = compilePage(site, 'home', { registry })
    assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
    return page.css
  }
  const withDialog = css(siteWith(inserted()))
  t.diagnostic(`dialog page css ${withDialog.length} bytes, empty page ${css(siteWith()).length}`)
  assert.ok(withDialog.includes('background-color:var(--s-bg)'))
  assert.ok(!/s-scheme-dark\) \.c\d/.test(withDialog), 'no dark rule of its own is needed')
  assert.ok(!/#[0-9a-fA-F]{3,8}"/.test(JSON.stringify(inserted())), 'no literal colour')
  assert.ok(!JSON.stringify(inserted()).includes('"style":"'), 'no site style')
})

test('the trigger and the close button pad to a 44 px tap target', () => {
  const root = inserted()
  for (const id of ['d1.trigger', 'd1.close']) assert.deepEqual(find(root, id)!.style?.base?.padding, [10, 16, 10, 16], id)
})

test('the trigger and the close button are as wide as their label (width fit), so a lone dialog in a column does not stretch', () => {
  const root = inserted()
  for (const id of ['d1.trigger', 'd1.close']) assert.equal(find(root, id)!.style?.base?.width, 'fit', id)
})
