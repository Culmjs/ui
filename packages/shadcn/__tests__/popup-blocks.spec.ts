import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// shadcn.drawer, shadcn.menubar and shadcn.navigation-menu in every style: they validate, their settings are written and read back, and the popup does what its guide says (a drawer slides from the bottom edge; a menubar and a navigation menu are state panels).
const LOOK: Look = { id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff', headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto' }
const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))

for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const insert = (block: string, look = 'default') => {
    const r = insertBlock(registry, block, look, 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
    const r = applySetting(registry, root, key, value)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  const valid = (root: Node) => {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [root]
    return validateSite(site, registry)
  }

  test(`${style} shadcn.drawer: a dialog layer pinned to the bottom edge that slides in, its settings and a top drawer`, () => {
    const root = insert('shadcn.drawer')
    assert.deepEqual(valid(root), [])
    assert.ok(isAsInserted(registry, root))
    const panel = find(root, 'b1.panel')!
    assert.equal(panel.props?.layer, 'dialog')
    assert.equal(panel.style!.base!.pin, 'bottom')
    assert.deepEqual(panel.style!.base!.move, { x: { n: 0, unit: 'px' }, y: { n: 100, unit: '%' } })
    assert.deepEqual(panel.style!.open!.move, { x: { n: 0, unit: 'px' }, y: { n: 0, unit: 'px' } })
    assert.equal(panel.style!.base!.transition!.opening, true)
    assert.equal(panel.style!.base!.transition!.ms, style === 'rhea' ? 450 : 500)
    const next = set(set(set(root, 'title', 'Set goal'), 'goal', '420'), 'direction', 'top')
    const s = readSettings(registry, next)
    assert.deepEqual([s.title, s.goal, s.direction], ['Set goal', '420', 'top'])
    assert.equal(find(next, 'b1.panel')!.style!.base!.pin, 'top')
    assert.deepEqual(valid(next), [])
  })

  test(`${style} shadcn.menubar: File and Edit are state panels; a trigger opens its own menu and closes the other`, () => {
    for (const look of ['default', 'open']) {
      const root = insert('shadcn.menubar', look)
      assert.deepEqual(valid(root), [], look)
      assert.deepEqual(root.state!.map((x) => [x.name, x.initial]), [['file', look === 'open' ? 'on' : 'off'], ['edit', 'off']])
    }
    const root = insert('shadcn.menubar')
    const file = find(root, 'b1.filetrigger')!
    assert.deepEqual(file.on!.map((t) => t.do), [{ toggle: 'file' }, { set: 'edit', to: 'off' }])
    const panel = find(root, 'b1.filepanel')!
    assert.equal(panel.style!.base!.hidden, true)
    assert.deepEqual(panel.style!.when!.map((w) => [w.state, w.is, w.decl.hidden]), [['file', 'on', false]])
    // new-york's content fades, zooms and slides in (animate-in); nova's and rhea's is animate-none!
    assert.equal(!!panel.style!.base!.transition?.opening, style === 'new-york')
    const next = set(set(root, 'fileLabel', 'Archive'), 'editLabel', 'Change')
    assert.deepEqual([readSettings(registry, next).fileLabel, readSettings(registry, next).editLabel], ['Archive', 'Change'])
    // the disabled item is drawn at 50% and has no hover look
    const disabled = find(root, 'b1.file2')!
    assert.equal(disabled.style!.base!.opacity, 0.5)
    assert.equal(disabled.style!.hover, undefined)
  })

  test(`${style} shadcn.navigation-menu: the trigger opens a panel and turns its chevron 180 degrees in 300 ms`, () => {
    for (const look of ['default', 'open']) {
      const root = insert('shadcn.navigation-menu', look)
      assert.deepEqual(valid(root), [], look)
      assert.deepEqual(root.state!.map((x) => [x.name, x.initial]), [['menu', look === 'open' ? 'on' : 'off']])
    }
    const root = insert('shadcn.navigation-menu')
    assert.deepEqual(find(root, 'b1.trigger')!.on!.map((t) => t.do), [{ toggle: 'menu' }])
    const chevron = find(root, 'b1.chevron')!
    assert.deepEqual(chevron.style!.base!.transition, { what: 'transform', ms: 300, ease: 'smooth' })
    assert.deepEqual(chevron.style!.when!.map((w) => [w.state, w.is, w.decl.rotate]), [['menu', 'on', 180]])
    const panel = find(root, 'b1.panel')!
    assert.equal(panel.style!.base!.hidden, true)
    assert.equal(panel.style!.base!.transition!.opening, true)
    assert.equal(panel.style!.base!.scale, 0.9)
    assert.equal(panel.style!.when![0].decl.scale, 1)
    const next = set(set(root, 'triggerLabel', 'Start'), 'linkLabel', 'Docs')
    assert.deepEqual([readSettings(registry, next).triggerLabel, readSettings(registry, next).linkLabel], ['Start', 'Docs'])
  })
}
