import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, memoryStore, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const LOOKS = ['text', 'email', 'message']
const registry = createRegistry()
registry.use(ui)

const field = (look: string, id = 'f2'): Node => {
  const r = insertBlock(registry, 'shadcn.field', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
// a number or a date is shadcn.input with its type setting
const typed = (type: string, id = 'f2'): Node => {
  const r = insertBlock(registry, 'shadcn.input', 'default', id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const s = applySetting(registry, r.root, 'type', type)
  assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
  return s.root
}
const form = (look: string, id = 'f1'): Node => {
  const r = insertBlock(registry, 'shadcn.form', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}
const set = (root: Node, key: string, value: string | boolean) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
// A field only validates inside a form: put it in a fresh form that holds nothing else.
const inForm = (n: Node): Node => {
  const f = form('signup')
  f.children = [n]
  return f
}

test('each look inserts into a contact form that has no clashing posted name, and validates', () => {
  // contact already posts name, email and message, so the field takes a free name (subject) first
  for (const look of LOOKS) {
    const contact = form('contact')
    contact.children!.splice(0, 0, set(field(look), 'posts', 'subject'))
    assert.deepEqual(validateSite(siteWith(contact), registry), [], look)
  }
})

test('each look validates alone in a form, and message compiles to a textarea', () => {
  const posted = { text: 'name', email: 'email', message: 'message' }
  for (const look of LOOKS) {
    const n = field(look)
    assert.equal(n.props?.name, posted[look as keyof typeof posted], look)
    assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [], look)
  }
  assert.equal(field('email').props?.input, 'email')
  assert.equal(field('message').props?.input, undefined)
  assert.equal(typed('number').props?.input, 'number')
  assert.equal(typed('date').props?.input, 'date')
})

test('label, placeholder, required and posts apply and read back on every look', () => {
  for (const look of LOOKS) {
    let n = field(look)
    n = set(n, 'label', 'Your thing')
    n = set(n, 'placeholder', 'Type here')
    n = set(n, 'required', true)
    assert.deepEqual(
      [n.props?.label, n.props?.placeholder, n.props?.required],
      ['Your thing', 'Type here', true],
      look,
    )
    const s = readSettings(registry, n)
    assert.deepEqual([s.label, s.placeholder, s.required], ['Your thing', 'Type here', true], look)
    assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [], look)
  }
})

test('every posts option applies to props.post, leaves the role, reads back and validates; the look default reads as named', () => {
  for (const look of LOOKS) {
    assert.equal(readSettings(registry, field(look)).posts, '', `${look} default reads as named`)
    for (const name of ['name', 'email', 'subject', 'message']) {
      const n = set(field(look), 'posts', name)
      assert.equal(n.props?.name, field(look).props?.name, `${look} ${name}: the role stays`)
      assert.equal(n.props?.post, name)
      assert.equal(readSettings(registry, n).posts, name, `${look} ${name}`)
      assert.deepEqual(validateSite(siteWith(inForm(n)), registry), [], `${look} ${name}`)
    }
  }
})

test('the field has the input\'s control style (message: the textarea\'s) and the label\'s 14 px medium type; a round trip stays as inserted', () => {
  const n = field('text')
  assert.deepEqual([n.style?.base?.size, n.style?.base?.lineHeight, n.style?.base?.weight], [14, 1.375, 500])
  assert.deepEqual([n.style?.base?.minHeight, n.style?.base?.padding], [{ n: 36, unit: 'px' }, [4, 12, 4, 12]])
  assert.deepEqual([field('message').style?.base?.minHeight, field('message').style?.base?.padding], [{ n: 64, unit: 'px' }, [8, 12, 8, 12]])
  assert.deepEqual(n.style?.focus?.shadow, [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }, { style: 'shadcn-shadow-xs' }])
  assert.deepEqual(n.style?.invalid, { borderColor: c('destructive') })
  const d = set(n, 'disabled', true)
  assert.equal(d.style?.base?.opacity, 0.5)
  assert.deepEqual(set(d, 'disabled', false), n)
  const i = set(n, 'invalid', true)
  assert.deepEqual([i.style?.base?.color, i.style?.base?.border], [c('destructive'), { width: 1, color: c('destructive') }])
  assert.deepEqual(set(i, 'invalid', false), n)
  assert.deepEqual(n.slot, {})
  assert.ok(isAsInserted(registry, set(n, 'label', 'Other')))
})

test('core accepts two text fields on one posted name, so the guide only advises a free name', () => {
  const contact = form('contact')
  contact.children!.splice(0, 0, field('text'))
  assert.deepEqual(validateSite(siteWith(contact), registry), [])
})

test('Review Focus 4: a field under a page root is refused, with core\'s exact message', () => {
  const r = insertBlock(registry, 'shadcn.field', 'text', 'f2')
  assert.ok(r.ok)
  const site = siteWith(r.root)
  const problems = validateSite(site, registry)
  assert.ok(problems.length > 0)
  assert.ok(problems.every((p) => p.code === 'INVALID_NODE' && p.message.includes('A field has to be inside a form.')), JSON.stringify(problems))
})

test('the guide is at most 500 characters and names the form, the tier and the posted-name rule', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.field')!.guide!
  assert.ok(g.length <= 500, String(g.length))
  assert.ok(/shadcn\.form/.test(g) && /surface-safe/.test(g))
  assert.ok(/min, max or step on it makes it site-only/.test(g) && /surface\.control/.test(g), 'bounds make a field site-only')
  assert.ok(/left as named may share a posted name/.test(g), 'text fields may share a name')
  assert.ok(/a Posts as choice or a tick box needs a free one/.test(g), 'a tick box needs its own name')
})

const profile = { kinds: ['column', 'row', 'text', 'button', 'form', 'field'], blocks: ['shadcn.form', 'shadcn.field'], layout: 'desktop' as const, elements: 40, depth: 8 }

test('in a surface with form and field kinds, shadcn.form signup then shadcn.field text into its form both succeed', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const home = { page: 'home' }
  const a = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never])
  assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
  const b = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.field', look: 'text', id: 'f2' } as never])
  assert.ok(b.ok, JSON.stringify(!b.ok && b.problems))
})

const html = (n: Node) => {
  const page = compilePage(siteWith(inForm(n)), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page.html
}

test('compiled: message is a textarea named message; posts name keeps it a textarea, posting as name; posts leaves the email input type', () => {
  assert.match(html(field('message')), /<textarea[^>]*name="message"/)
  const asName = set(field('message'), 'posts', 'name')
  assert.match(html(asName), /<textarea[^>]*name="name"/)
  assert.doesNotMatch(html(asName), /<input[^>]*name="name"/)
  const email = set(field('email'), 'posts', 'subject')
  assert.equal(email.props?.input, 'email')
  assert.match(html(email), /<input[^>]*name="subject"/)
})

test('an inserted field block is named after what it is, not Root; the fields inside shadcn.form keep theirs', () => {
  assert.deepEqual(
    [field('text').name, insertBlock(registry, 'shadcn.native-select', 'default', 'c1'), insertBlock(registry, 'shadcn.checkbox', 'default', 'c2'), insertBlock(registry, 'shadcn.radio-group', 'default', 'c3')].map((x) => (typeof x === 'string' ? x : x.ok ? x.root.name : 'failed')),
    ['Field', 'Select', 'Checkbox', 'Radio group'],
  )
  assert.deepEqual(form('contact').children!.slice(0, 3).map((c) => c.name), ['Name', 'Email', 'Message'])
})

test('the shadcn.field guide names each look\'s default posted name', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.field')!.guide!
  assert.ok(/text posts as name/.test(g) && /email as email/.test(g) && /message as message/.test(g), g)
  assert.ok(/a number or date: shadcn\.input/.test(g), g)
  assert.ok(g.length <= 500, String(g.length))
})

test('removing an inserted shadcn.field through apply is refused with rule required, and setRequired false lets it go', async () => {
  const site = emptySite('Ada', LOOK)
  const store = memoryStore({ ada: site })
  const page = { page: site.pages[0].id }
  const ins = await apply(store, registry, {
    site: 'ada', baseRevision: 0, key: 'k1',
    ops: [
      { op: 'insertBlock', tree: page, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'contact', id: 'f1' } as never,
      { op: 'insertBlock', tree: page, parent: 'f1', index: 0, block: 'shadcn.field', look: 'text', id: 'f2' } as never,
    ],
  })
  assert.ok(ins.ok, ins.ok ? '' : JSON.stringify(ins))
  const remove = { op: 'remove', tree: page, id: 'f2' } as never
  const no = await apply(store, registry, { site: 'ada', baseRevision: ins.revision, key: 'k2', ops: [remove] })
  assert.ok(!no.ok)
  assert.equal(no.problems[0].code, 'POLICY_VIOLATION')
  assert.equal(no.problems[0].rule, 'required')
  const opt = await apply(store, registry, {
    site: 'ada', baseRevision: ins.revision, key: 'k3',
    ops: [{ op: 'setRequired', tree: page, id: 'f2', required: false } as never, remove],
  })
  assert.ok(opt.ok, opt.ok ? '' : JSON.stringify(opt))
})

test('number and date compile to type="number" and type="date" and keep their input type under any posted name', () => {
  assert.match(html(set(typed('number'), 'posts', 'subject')), /<input[^>]*name="subject"[^>]*type="number"|<input[^>]*type="number"[^>]*name="subject"/)
  assert.match(html(typed('date')), /<input[^>]*type="date"/)
  const asName = set(typed('date'), 'posts', 'message')
  assert.equal(asName.props?.input, 'date')
  assert.match(html(asName), /<input[^>]*type="date"/)
  assert.doesNotMatch(html(asName), /<textarea/)
})

test('a number and a date field in one form validate, and a tick box on their free posted name does too', () => {
  const f = form('signup')
  f.children = [set(typed('number', 'n1'), 'posts', 'name'), set(typed('date', 'd1'), 'posts', 'email')]
  const box = insertBlock(registry, 'shadcn.checkbox', 'default', 'c1')
  assert.ok(box.ok)
  f.children.push(box.root)
  assert.deepEqual(validateSite(siteWith(f), registry), [])
})

test('Tier: a number and a date input insert in a surface with form and field kinds; a bound set by node edit is refused with surface.control', () => {
  for (const look of ['number', 'date']) {
    const made = createSurface({ registry, profile: { ...profile, blocks: [...profile.blocks, 'shadcn.input'] }, look: LOOK })
    assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
    const home = { page: 'home' }
    const a = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.form', look: 'signup', id: 'f1' } as never])
    assert.ok(a.ok, JSON.stringify(!a.ok && a.problems))
    const b = made.surface.apply([{ op: 'insertBlock', tree: home, parent: 'f1', index: 0, block: 'shadcn.input', look: 'default', id: 'f2', settings: { type: look } } as never])
    assert.ok(b.ok, `${look}: ${JSON.stringify(!b.ok && b.problems)}`)
    // the same field with a min, added as a plain node
    const { origin, ...bounded } = typed(look, 'f3') // an added node cannot carry the origin tag
    void origin
    bounded.props = { ...bounded.props, min: look === 'number' ? 0 : '2026-01-01' }
    const c = made.surface.apply([{ op: 'add', tree: home, parent: 'f1', index: 0, node: bounded } as never])
    assert.ok(!c.ok, look)
    assert.ok(c.problems.length > 0 && c.problems.every((p) => p.code === 'POLICY_VIOLATION' && p.rule === 'surface.control'), `${look}: ${JSON.stringify(c.problems)}`)
    assert.ok(c.problems.every((p) => /or a field with a bound/.test(p.message)), JSON.stringify(c.problems))
  }
})

test('on a site a number with a min and a date with a min and max validate and compile their bounds', () => {
  const n = typed('number', 'n1')
  n.props = { ...n.props, min: 0, max: 10, step: 1 }
  assert.match(html(n), /type="number"[^>]*min="0"[^>]*max="10"[^>]*step="1"/)
  const d = typed('date', 'd1')
  d.props = { ...d.props, min: '2026-01-01', max: '2026-12-31' }
  assert.match(html(d), /type="date"[^>]*min="2026-01-01"[^>]*max="2026-12-31"/)
})
