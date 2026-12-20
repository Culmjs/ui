import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, validateSite, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

// shadcn.popover and shadcn.dropdown-menu on core's anchored popover layer (swap to core 25052801): the structure the browser behaviour specs rely on.
const registry = createRegistry()
registry.use(ui)
const make = (id: string, look: string): Node => {
  const r = insertBlock(registry, id, look, 'x1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const all = (n: Node) => { const out: Node[] = []; walk(n, (x: Node) => void out.push(x)); return out }
const page = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  assert.deepEqual(validateSite(site, registry), [])
  const p = compilePage(site, 'home', { registry })
  assert.ok(p.ok, p.ok ? '' : JSON.stringify(p.problems))
  return p as Extract<typeof p, { ok: true }>
}

test('every popover look is an auto popover layer anchored to its trigger, opening on `ease`, with no state and no position', () => {
  const looks = registry.blocks().find((b) => b.id === 'shadcn.popover')!.looks.map((l) => l.id)
  assert.equal(looks.length, 12)
  for (const l of looks) {
    const root = make('shadcn.popover', l)
    const panel = all(root).find((n) => n.id === 'x1.panel')!
    assert.equal(panel.props?.layer, 'popover-auto', l)
    assert.ok(panel.style?.base?.anchor, l)
    assert.deepEqual(panel.style?.base?.transition, { what: 'all', ms: 150, ease: 'ease', opening: true }, l)
    assert.equal(panel.style?.base?.position, undefined)
    assert.equal(root.state, undefined)
    const trigger = all(root).find((n) => n.id === 'x1.trigger')!
    assert.deepEqual([trigger.props?.command, trigger.props?.opens], ['toggle-popover', 'x1.panel'])
  }
  const css = page(make('shadcn.popover', 'default')).css
  assert.match(css, /position-area/)
})

test('the dropdown menu: arrow keys on the panel, every item a button that closes it, check items toggle and radio items choose', () => {
  for (const look of ['default', 'checkboxes', 'radio']) {
    const root = make('shadcn.dropdown-menu', look)
    const panel = all(root).find((n) => n.id === 'x1.panel')!
    assert.deepEqual([panel.props?.layer, panel.props?.keys], ['popover-auto', 'arrows'], look)
    const items = all(panel).filter((n) => n.kind === 'button' && n.name === 'Item')
    assert.ok(items.length >= 3, look)
    for (const b of items) {
      assert.equal(b.props?.command, b.id === 'x1.tinviteusers' ? 'toggle-popover' : 'hide-popover', b.id)
      assert.ok(b.props?.label, b.id)
    }
    page(root)
  }
  const checks = make('shadcn.dropdown-menu', 'checkboxes')
  const toggles = all(checks).filter((n) => JSON.stringify(n.on ?? []).includes('"step"'))
  assert.deepEqual(toggles.map((n) => n.props?.label), ['Status Bar', 'Panel'], 'the disabled Activity Bar has no toggle')
  const radios = make('shadcn.dropdown-menu', 'radio')
  assert.deepEqual(all(radios).filter((n) => JSON.stringify(n.on ?? []).includes('"set":"position"')).map((n) => n.props?.label), ['Top', 'Bottom', 'Right'])
  const def = all(make('shadcn.dropdown-menu', 'default'))
  assert.equal(def.find((n) => n.id === 'x1.subpanel')?.style?.base?.anchor?.side, 'end', 'the submenu opens at the end of its row')
  assert.equal(def.find((n) => n.props?.label === 'API')?.props?.disabled, true)
})

import { makePlugin } from '../src/index.ts'
const inStyle = (style: 'nova' | 'rhea' | 'new-york', id: string, look: string): Node => {
  const reg = createRegistry()
  reg.use(makePlugin(style))
  const r = insertBlock(reg, id, look, 'x1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
test('Nova and Rhea keep the menu open on a check or radio item (Base) and fill an open trigger by core\'s expanded layer; New York does neither', () => {
  for (const style of ['nova', 'rhea'] as const) {
    const root = inStyle(style, 'shadcn.dropdown-menu', 'checkboxes')
    const items = all(root).filter((n) => n.kind === 'button' && n.name === 'Item')
    assert.ok(items.length >= 3 && items.every((b) => b.props?.command === undefined), `${style}: a check item closes nothing`)
    const panel = all(root).find((n) => n.id === 'x1.panel')!
    assert.equal(panel.on, undefined, `${style}: the panel writes no state`)
    assert.equal(all(root).find((n) => n.id === 'x1.triggerfill'), undefined, `${style}: no fill node`)
    assert.deepEqual(all(root).find((n) => n.id === 'x1.trigger')!.style!.expanded, { bg: { style: 'shadcn-muted' } }, style)
    const pop = inStyle(style, 'shadcn.popover', 'default')
    assert.deepEqual(all(pop).find((n) => n.id === 'x1.trigger')!.style!.expanded, { bg: { style: 'shadcn-muted' } }, `${style} popover`)
    assert.equal(pop.state, undefined)
  }
  const ny = inStyle('new-york', 'shadcn.dropdown-menu', 'checkboxes')
  assert.equal(all(ny).find((n) => n.id === 'x1.trigger')!.style!.expanded, undefined)
  assert.equal(ny.state, undefined)
  assert.ok(all(ny).filter((n) => n.kind === 'button' && n.name === 'Item').every((b) => b.props?.command), 'New York closes on every item')
})
