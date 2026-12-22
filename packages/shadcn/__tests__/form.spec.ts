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
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (look: string, id = 'f1'): Node => {
  const r = insertBlock(registry, 'shadcn.form', look, id)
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
  for (const f of fields) assert.deepEqual(f.style?.focus?.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }])
  assert.deepEqual(fields.map((f) => f.style?.base?.minHeight), [{ n: 36, unit: 'px' }, { n: 36, unit: 'px' }, { n: 64, unit: 'px' }])
})

test('signup holds an email field and a submit button in a row', () => {
  const root = inserted('signup')
  const row = root.children!.find((c) => c.kind === 'row')!
  assert.deepEqual(row.children!.map((c) => c.kind), ['field', 'button'])
  assert.equal(row.children![0].props?.name, 'email')
})

test('the default formId differs per look, and the compiled signup posts form=signup', () => {
  assert.equal(readSettings(registry, inserted('contact')).formId, 'contact')
  assert.equal(readSettings(registry, inserted('signup')).formId, 'signup')
  const page = compilePage(siteWith(inserted('signup')), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /name="form" value="signup"/)
})

test('the signup email grows in its row, and the look root keeps an empty slot', () => {
  const root = inserted('signup')
  assert.deepEqual(root.slot, {})
  const email = root.children![0].children![0]
  assert.equal(email.kind, 'field')
  assert.deepEqual(email.slot, { grow: 1 })
})

test('each look inserts and validates on emptySite', () => {
  for (const look of ['contact', 'signup', 'with-error']) assert.deepEqual(validateSite(siteWith(inserted(look)), registry), [], look)
})

test('submit, emailLabel and formId apply and read back on all three looks', () => {
  for (const look of ['contact', 'signup', 'with-error']) {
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

test('with-error is the contact form with its email as the field block\'s invalid setting leaves it, and a FieldError 12 px under it', () => {
  const root = inserted('with-error')
  assert.deepEqual(root.children!.map((n) => n.id.split('.').at(-1)), ['name', 'emailfield', 'message', 'submit'])
  const [email, error] = root.children![1].children!
  assert.equal(root.children![1].style!.base!.gap, 12)
  assert.deepEqual([email.id.split('.').at(-1), error.id.split('.').at(-1), error.kind], ['email', 'emailerror', 'text'])
  // the same style as shadcn.field with invalid: true
  const field = insertBlock(registry, 'shadcn.field', 'email', 'x')
  assert.ok(field.ok)
  const inv = applySetting(registry, field.root, 'invalid', true)
  assert.ok(inv.ok)
  assert.deepEqual(email.style, inv.root.style)
  assert.deepEqual(error.style!.base, { size: 14, lineHeight: 20 / 14, color: c('destructive') })
  const page = compilePage(siteWith(root), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /Please enter a valid email address\./)
  assert.equal(readSettings(registry, root).formId, 'with-error')
})

test('emailLabel reaches the failed email on with-error, nested under emailfield, and the error stays', () => {
  const r = applySetting(registry, inserted('with-error'), 'emailLabel', 'Work email')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const [email, error] = r.root.children![1].children!
  assert.equal(email.props?.label, 'Work email')
  assert.deepEqual(error.props?.runs, [{ text: 'Please enter a valid email address.' }])
  assert.equal(readSettings(registry, r.root).emailLabel, 'Work email')
  const page = compilePage(siteWith(r.root), 'home', { registry })
  assert.ok(page.ok)
  assert.match(page.html, />Work email<input name="email"/)
})

// The kit's own rule for the email control: the :focus-visible rule that carries the 3 px ring, on the class the <input> wears.
const focusRule = (centre: boolean) => {
  const site = emptySite('Ada', LOOK)
  if (centre) site.centreMaxWidth = true
  site.pages[0].root.children = [inserted('contact')]
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  const cls = /<input name="email" class="(\w+)(?: \w+)?"/.exec(page.html)?.[1]
  assert.ok(cls, 'the email control has a class')
  // core beta10 shares one selector list between classes with the same rule (CHANGELOG, shared selector list): find the rule whose list names the control class
  const rules = [...page.css.matchAll(/((?:\.\w+:where\(:focus-visible\),?)+)\{([^}]*)\}/g)].filter((m) => m[2].includes('0px 0px 0px 3px'))
  const mine = rules.filter((m) => m[1].split(',').includes(`.${cls}:where(:focus-visible)`))
  assert.equal(mine.length, 1, `one kit focus rule on ${cls}`)
  return mine[0][2]
}

test('the kit focus rule lands on the control class, the same on emptySite and under centreMaxWidth', () => {
  assert.equal(focusRule(true), focusRule(false))
})

test('removing an inserted form is refused with rule required, and setRequired false lets it go', async () => {
  const site = emptySite('Ada', LOOK)
  const store = memoryStore({ ada: site })
  const page = { page: site.pages[0].id }
  const ins = await apply(store, registry, {
    site: 'ada', baseRevision: 0, key: 'k1',
    ops: [{ op: 'insertBlock', tree: page, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'contact', id: 'f1' } as never],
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

const surfaceProfile = (kinds: string[]) => ({ kinds, blocks: ['shadcn.form'], layout: 'desktop' as const, elements: 40, depth: 8 })

const insertOp = (look: string, id = 'f1') =>
  ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.form', look, id }) as never
const surfaceOf = (kinds: string[]) => {
  const made = createSurface({ registry, profile: surfaceProfile(['column', ...kinds]), look: LOOK }) // every profile lists column: the page root is one
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  return made.surface
}

test('a surface whose kinds lack form and field refuses shadcn.form with surface.kind', () => {
  const r = surfaceOf(['column', 'row', 'text', 'button']).apply([insertOp('contact')])
  assert.ok(!r.ok)
  assert.ok(r.problems.length > 0 && r.problems.every((p) => p.rule === 'surface.kind'), JSON.stringify(r.problems))
})

test('contact inserts into a surface with exactly the form, field and button kinds, and is refused without button', () => {
  const ok = surfaceOf(['form', 'field', 'button']).apply([insertOp('contact')])
  assert.ok(ok.ok, JSON.stringify(!ok.ok && ok.problems))
  const no = surfaceOf(['form', 'field']).apply([insertOp('contact')])
  assert.ok(!no.ok)
  assert.ok(no.problems.every((p) => p.rule === 'surface.kind'), JSON.stringify(no.problems))
})

test('signup needs row too: refused with surface.kind on form, field and button alone, inserted once row is listed', () => {
  const no = surfaceOf(['form', 'field', 'button']).apply([insertOp('signup')])
  assert.ok(!no.ok)
  assert.ok(no.problems.length > 0 && no.problems.every((p) => p.rule === 'surface.kind'), JSON.stringify(no.problems))
  assert.deepEqual(no.problems.map((p) => p.nodeId), ['f1.line']) // the row is the only kind missing
  const ok = surfaceOf(['form', 'field', 'button', 'row']).apply([insertOp('signup')])
  assert.ok(ok.ok, JSON.stringify(!ok.ok && ok.problems))
})

test('the submit button reuses the shadcn.button default style', () => {
  const button = flat(inserted('contact')).find((n) => n.kind === 'button')!
  const b = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(b.ok)
  // plus the two properties that give way to core's form-submit rule (min-height 44px, a currentColor border)
  const { minHeight, borderWidth, ...base } = button.style!.base!
  assert.deepEqual(minHeight, { n: 0, unit: 'px' })
  assert.equal(borderWidth, 0)
  assert.deepEqual({ ...button.style, base }, b.root.style)
})

test('the shadcn.form guide covers removal, the free subject name, formId and the surface kinds, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.form')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/refused until required is set false/.test(g), 'removal')
  assert.ok(/contact uses name, email and message, so subject is free/.test(g), 'free name')
  assert.ok(/formId tells forms apart/.test(g), 'formId')
  assert.ok(/surface needs the form, field and button kinds, plus row for signup/.test(g), 'surface kinds')
})
