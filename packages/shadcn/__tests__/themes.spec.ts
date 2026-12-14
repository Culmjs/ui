import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, applySetting, checkLook, createRegistry, emptySite, insertBlock, memoryStore, restore, validateSite } from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { themes } from '../src/themes.ts'

const registry = createRegistry()
registry.use(ui)

test('five themes with the ids in order', () => {
  assert.deepEqual(
    themes.map((t) => t.id),
    ['ui-neutral', 'ui-blue', 'ui-green', 'ui-rose', 'ui-orange'],
  )
})

test('each theme uses system fonts and 10 px corners', () => {
  for (const t of themes) assert.deepEqual([t.headingFont, t.bodyFont, t.corners], ['sys:sans', 'sys:sans', 10], t.id)
})

test('each theme passes checkLook', () => {
  for (const t of themes) assert.deepEqual(checkLook(t), [], t.id)
})

test('each theme carries every block', () => {
  for (const t of themes) {
    const site = emptySite('t', t)
    const children: Node[] = (
      [['shadcn.button', 'default'], ['shadcn.card', 'plain'], ['shadcn.dialog', 'default'], ['shadcn.form', 'contact'], ['shadcn.form', 'signup'], ['shadcn.badge', 'default'], ['shadcn.alert', 'default'], ['shadcn.button-group', 'default'], ['shadcn.card', 'with-action'], ['shadcn.accordion', 'faq'], ['shadcn.table', 'simple'], ['shadcn.progress', 'static'], ['shadcn.progress', 'reading']] as const
    ).map(([b, look], i) => {
      const r = insertBlock(registry, b, look, `b${i}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    })
    // a field only stands inside a form
    const f = insertBlock(registry, 'shadcn.field', 'email', 'fld')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    const holder = insertBlock(registry, 'shadcn.form', 'signup', 'hold')
    assert.ok(holder.ok)
    // a tick box needs its own posted name: contact leaves subject free
    const choices = ['shadcn.native-select', 'shadcn.checkbox', 'shadcn.radio-group'].map((b, i) => {
      const r = insertBlock(registry, b, 'default', `ch${i}`)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    })
    // the other variants of a badge and an alert
    for (const [b, v, id] of [['shadcn.badge', 'outline', 'bo'], ['shadcn.badge', 'danger', 'bd'], ['shadcn.alert', 'danger', 'ad']] as const) {
      const r = insertBlock(registry, b, 'default', id)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      const s = applySetting(registry, r.root, 'variant', v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      children.push(s.root)
    }
    const contact = children[3]
    contact.children!.splice(0, 0, choices[1])
    holder.root.children = [f.root, choices[0]]
    const radios = insertBlock(registry, 'shadcn.form', 'signup', 'hold2')
    assert.ok(radios.ok)
    radios.root.children = [choices[2]]
    site.pages[0].root.children = [...children, holder.root, radios.root]
    assert.deepEqual(validateSite(site, registry), [], t.id)
  }
})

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

const mine = { colors: [{ id: 'mine', name: 'Mine', value: '#112233' as const }] }

// A site with its own look and one colour style of its own, then a theme in one batch.
async function themed() {
  const store = memoryStore({ s: emptySite('s', LOOK) })
  const styled = await apply(store, registry, { site: 's', baseRevision: 0, key: 'styles', ops: [{ op: 'setSiteStyles', styles: mine }] })
  assert.ok(styled.ok, styled.ok ? '' : JSON.stringify(styled.problems))
  const done = await apply(store, registry, { site: 's', baseRevision: styled.revision, key: 'theme', ops: [{ op: 'setLook', look: themes[1] }] })
  return { store, before: styled.revision, done }
}

test('a theme is one setLook batch', async () => {
  const { store, done } = await themed()
  assert.ok(done.ok, done.ok ? '' : JSON.stringify(done.problems))
  const head = await store.head('s')
  assert.ok('doc' in head)
  assert.deepEqual(head.doc.look, themes[1])
  assert.deepEqual(head.doc.styles?.colors, mine.colors)
})

test('restore undoes it', async () => {
  const { store, before, done } = await themed()
  assert.ok(done.ok)
  const back = await restore(store, registry, { site: 's', to: before, baseRevision: done.revision, key: 'undo' })
  assert.ok(back.ok, back.ok ? '' : JSON.stringify(back.problems))
  const head = await store.head('s')
  assert.ok('doc' in head)
  assert.deepEqual(head.doc.look, LOOK)
})
