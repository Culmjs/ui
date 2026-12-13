import test from 'node:test'
import assert from 'node:assert/strict'
import {
  apply,
  applySetting,
  compilePage,
  createRegistry,
  emptySite,
  insertBlock,
  memoryStore,
  readSettings,
  validateSite,
} from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: string, id = 'f1'): Node => {
  const r = insertBlock(registry, 'ui.form', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const kids = (n: Node) => Object.fromEntries((n.children ?? []).map((c) => [c.id, c]))
const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('contact holds name, email (required) and message fields, then a submit button', () => {
  const root = inserted('contact')
  assert.equal(root.kind, 'form')
  assert.deepEqual(root.slot, {})
  assert.equal(root.style?.base?.gap, 12)
  const fields = (root.children ?? []).filter((c) => c.kind === 'field')
  assert.deepEqual(fields.map((f) => f.props?.name), ['name', 'email', 'message'])
  assert.equal(kids(root)[`${root.id}.email`]?.props?.required, true)
  assert.equal(root.children!.at(-1)!.kind, 'button')
  for (const f of fields) assert.deepEqual(f.style?.base?.input?.border, 'line')
})

test('signup holds an email field and a submit button in a row', () => {
  const root = inserted('signup')
  const row = root.children!.find((c) => c.kind === 'row')!
  assert.deepEqual(row.children!.map((c) => c.kind), ['field', 'button'])
  assert.equal(row.children![0].props?.name, 'email')
})

test('each look inserts and validates on emptySite', () => {
  for (const look of ['contact', 'signup']) assert.deepEqual(validateSite(siteWith(inserted(look)), registry), [], look)
})

test('submit, emailLabel and formId apply and read back on both looks', () => {
  for (const look of ['contact', 'signup']) {
    let root = inserted(look)
    for (const [k, v] of [['submit', 'Join'], ['emailLabel', 'Your email'], ['formId', 'news']] as const) {
      const r = applySetting(registry, root, k, v)
      assert.ok(r.ok, `${look} ${k}: ${r.ok ? '' : JSON.stringify(r.problems)}`)
      root = r.root
    }
    assert.deepEqual(
      [readSettings(registry, root).submit, readSettings(registry, root).emailLabel, readSettings(registry, root).formId],
      ['Join', 'Your email', 'news'],
      look,
    )
    assert.equal(root.props?.formId, 'news')
    assert.deepEqual(validateSite(siteWith(root), registry), [], look)
  }
})

// The control rule of the field whose input posts as `name`: the class on the <input>, then its rule in the page css.
const controlRule = (centre: boolean) => {
  const site = emptySite('Ada', LOOK)
  if (centre) site.centreMaxWidth = true
  site.pages[0].root.children = [inserted('contact')]
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const cls = /<input name="email" class="(\w+)"/.exec(page.html)?.[1]
  assert.ok(cls, 'the email control has a class')
  const rule = new RegExp(`\\.${cls}\\{([^}]*)\\}`).exec(page.css)?.[1]
  assert.ok(rule, 'the control has a rule')
  return rule
}

test('the control rule carries the same border, radius and background on emptySite and under centreMaxWidth', () => {
  const pick = (rule: string) => rule.split(';').filter((d) => /^(border|border-radius|background-color|background)\b/.test(d)).sort()
  const plain = pick(controlRule(false))
  assert.ok(plain.some((d) => d.startsWith('border')) && plain.some((d) => d.startsWith('background')), plain.join(';'))
  assert.deepEqual(pick(controlRule(true)), plain)
})

test('removing an inserted form is refused with rule required, and setRequired false lets it go', async () => {
  const site = emptySite('Ada', LOOK)
  const store = memoryStore({ ada: site })
  const page = { page: site.pages[0].id }
  const ins = await apply(store, registry, {
    site: 'ada', baseRevision: 0, key: 'k1',
    ops: [{ op: 'insertBlock', tree: page, parent: 'homeroot', index: 0, block: 'ui.form', look: 'contact', id: 'f1' } as never],
  })
  assert.ok(ins.ok, ins.ok ? '' : JSON.stringify(ins))
  const remove = { op: 'remove', tree: page, id: 'f1' } as never
  const no = await apply(store, registry, { site: 'ada', baseRevision: ins.revision, key: 'k2', ops: [remove] })
  assert.ok(!no.ok)
  assert.equal(no.problems[0].code, 'POLICY_VIOLATION')
  assert.equal(no.problems[0].rule, 'required')
  const opt = await apply(store, registry, {
    site: 'ada', baseRevision: ins.revision, key: 'k3',
    ops: [{ op: 'setRequired', tree: page, id: 'f1', required: false } as never, remove],
  })
  assert.ok(opt.ok, opt.ok ? '' : JSON.stringify(opt))
})

test('in a surface whose kinds add form and field, insertBlock of ui.form contact succeeds', () => {
  const made = createSurface({
    registry,
    profile: { kinds: ['column', 'row', 'text', 'button', 'form', 'field'], blocks: ['ui.form'], layout: 'desktop', elements: 40, depth: 8 },
    look: LOOK,
  })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const look of ['contact', 'signup']) {
    const r = made.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'ui.form', look, id: `f${look.length}` } as never])
    assert.ok(r.ok, `${look}: ${JSON.stringify(!r.ok && r.problems)}`)
  }
})

test('the submit button reuses the ui.button default style', () => {
  const button = flat(inserted('contact')).find((n) => n.kind === 'button')!
  const b = insertBlock(registry, 'ui.button', 'default', 'b1')
  assert.ok(b.ok)
  assert.deepEqual(button.style, b.root.style)
})
