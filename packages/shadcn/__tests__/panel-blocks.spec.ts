import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Look, Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// shadcn.drawer, shadcn.sheet, shadcn.menubar and shadcn.navigation-menu in every style: they validate, their settings are written and read back, and the popup does what its guide says (a drawer slides from the bottom edge; a menubar and a navigation menu are state panels).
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

  test(`${style} shadcn.sheet: four looks, each a dialog layer at its own side that slides in from it, and every visible word is a setting`, () => {
    const v = { 'new-york': { ms: 500, away: { n: 100, unit: '%' } }, nova: { ms: 200, away: { n: 40, unit: 'px' } }, rhea: { ms: 200, away: { n: 40, unit: 'px' } } }[style]
    const zero = { n: 0, unit: 'px' }
    const sides = { right: { x: v.away, y: zero }, left: { x: { ...v.away, n: -v.away.n }, y: zero }, top: { x: zero, y: { ...v.away, n: -v.away.n } }, bottom: { x: zero, y: v.away } }
    assert.deepEqual(registry.blocks().find((b) => b.id === 'shadcn.sheet')!.looks.map((l) => l.id), ['right', 'left', 'top', 'bottom'])
    for (const [side, move] of Object.entries(sides)) {
      const root = insert('shadcn.sheet', side)
      assert.deepEqual(valid(root), [], side)
      assert.ok(isAsInserted(registry, root))
      const panel = find(root, 'b1.panel')!
      const base = panel.style!.base as Record<string, unknown>
      assert.equal(panel.props?.layer, 'dialog')
      assert.equal(panel.props?.closedBy, 'any')
      assert.deepEqual(base.move, move, side)
      assert.deepEqual(panel.style!.open!.move, { x: zero, y: zero })
      assert.deepEqual(base.transition, { what: 'all', ms: v.ms, ease: 'smooth', opening: true })
      // the side panels are placed by their own style (fixed, 75% wide up to 384 px, as tall as the viewport); the top and bottom are core's pin
      if (side === 'left' || side === 'right') assert.deepEqual([base.position, base.width, base.maxWidth, base.height, base.pin], ['fixed', { n: 75, unit: '%' }, { n: 384, unit: 'px' }, { n: 100, unit: '%' }, undefined], side)
      else assert.deepEqual([base.pin, base.height], [side, 'fit'], side)
      assert.equal(find(root, 'b1.body'), undefined, 'the demo\'s fields are an optional part, absent at first')
    }
    const root = insert('shadcn.sheet', 'right')
    const words = { label: 'Open it', title: 'Profile', description: 'Change it.', saveLabel: 'Save', closeLabel: 'Done', closeXLabel: 'Dismiss', nameLabel: 'Full name', usernameLabel: 'Handle' }
    let next = set(root, 'fields', 'show') // the labels of the fields are in an optional part: settable once it is shown
    for (const [k, val] of Object.entries(words)) next = set(next, k, val)
    next = set(next, 'showClose', '')
    assert.deepEqual(Object.fromEntries(Object.keys(words).map((k) => [k, readSettings(registry, next)[k]])), words)
    assert.equal(find(next, 'b1.body')!.kind, 'form')
    assert.equal((find(next, 'b1.close')!.style!.base as Record<string, unknown>).hidden, true, 'showClose empty hides the X')
    assert.deepEqual(valid(next), [])
  })

  test(`${style} shadcn.menubar: File and Edit are anchored popover layers; a trigger opens its own menu and is lit by core\'s expanded layer, with no state`, () => {
    const root = insert('shadcn.menubar')
    assert.deepEqual(valid(root), [])
    assert.equal(root.state, undefined, 'no state: the open trigger is core\'s expanded layer')
    assert.deepEqual(registry.blocks().find((b) => b.id === 'shadcn.menubar')!.looks.map((l) => l.id), ['default'], 'one look: a layer open at load cannot take core\'s anchor')
    const file = find(root, 'b1.filetrigger')!
    assert.deepEqual([file.props?.command, file.props?.opens, file.on], ['toggle-popover', 'b1.filepanel', undefined])
    const panel = find(root, 'b1.filepanel')!
    assert.deepEqual([panel.props?.layer, panel.props?.keys, panel.style!.base!.anchor], ['popover-auto', 'arrows', { side: 'bottom', align: 'start', gap: 8 }])
    assert.equal(root.props?.keys, undefined, 'no arrow keys on the bar itself: ArrowDown on a trigger enters its menu')
    assert.equal(panel.on, undefined)
    assert.ok(file.style!.expanded!.bg, 'the open trigger\'s fill')
    // every style's content fades, zooms and slides in and out (the opaque default menu: `cn-menu-translucent` is stripped), 150 ms in new-york and 100 ms in nova and rhea
    assert.deepEqual([panel.style!.base!.transition!.opening, panel.style!.base!.transition!.ms, panel.style!.base!.bg], [true, style === 'new-york' ? 150 : 100, { style: 'shadcn-popover' }])
    assert.equal(panel.style!.base!.backdropBlur, undefined)
    const next = set(set(root, 'fileLabel', 'Archive'), 'editLabel', 'Change')
    assert.deepEqual([readSettings(registry, next).fileLabel, readSettings(registry, next).editLabel], ['Archive', 'Change'])
    // the disabled item is drawn at 50% and has no hover look
    const disabled = find(root, 'b1.fileincognito')!
    assert.equal(disabled.style!.base!.opacity, 0.5)
    assert.equal(disabled.style!.hover, undefined)
  })

  test(`${style} shadcn.navigation-menu: the trigger opens a panel and turns its chevron 180 degrees in 300 ms`, () => {
    const root = insert('shadcn.navigation-menu')
    assert.deepEqual(valid(root), [])
    assert.deepEqual(root.state!.map((x) => [x.name, x.initial]), [['menu', 'off']])
    // each panel entry is a real link: a button over the row with an address (a setting each), reachable by Tab
    for (const id of ['introduction', 'installation', 'typography']) {
      const l = find(root, `b1.${id}link`)!
      assert.deepEqual([l.kind, l.props?.link], ['button', { page: '/' }], id)
      const to = set(root, `${id}To`, { page: '/docs' })
      assert.deepEqual(find(to, `b1.${id}link`)!.props?.link, { page: '/docs' })
    }
    assert.equal(root.props?.as, 'nav')
    assert.equal(find(root, 'b1.chevron')!.props?.label, undefined, 'the trigger is named by its words, not Chevron')
    const tr = find(root, 'b1.trigger')!
    assert.deepEqual([tr.props?.command, tr.props?.opens, tr.on], ['toggle-popover', 'b1.panel', undefined], 'no click toggle: a reopen during the closing fires no enter-view, so a toggle would turn the state off under an open panel')
    const chevron = find(root, 'b1.chevron')!
    assert.deepEqual(chevron.style!.base!.transition, { what: 'transform', ms: 300, ease: 'smooth' })
    assert.deepEqual(chevron.style!.when!.map((w) => [w.state, w.is, w.decl.rotate]), [['menu', 'on', 180]])
    const panel = find(root, 'b1.panel')!
    assert.deepEqual([panel.props?.layer, panel.props?.keys], ['popover-auto', 'arrows'])
    assert.deepEqual(panel.on!.map((t) => t.on), ['enter-view', 'leave-view'])
    assert.equal(panel.style!.base!.transition!.opening, true)
    assert.equal(panel.style!.base!.scale, 0.9)
    assert.equal(panel.style!.open!.scale, 1)
    assert.equal(find(root, 'b1.list')!.props?.keys, undefined, 'no arrow keys on the list')
    const next = set(set(root, 'triggerLabel', 'Start'), 'linkLabel', 'Docs')
    assert.deepEqual([readSettings(registry, next).triggerLabel, readSettings(registry, next).linkLabel], ['Start', 'Docs'])
  })
}

// Gaps of lane n3 (each also in SOURCE.md, the README and the stable plan: text in task-w2-n3-report.md)
test.todo('gap menu-anchor: the menubar\'s and the navigation menu\'s popup are state panels (a `position: absolute` column under a `relative` wrapper, `hidden` at rest), placed by hand where Radix and Base UI put the popper (4 px left of the trigger, 8 px below it; the viewport at `top-full`), so a panel that would leave the viewport is not flipped or shifted, and a menu is not portalled out of a clipping parent. Core\'s popover anchor (1.34) is not on pack 1ef1d153: with it the panels become real popovers anchored to their triggers and this gap closes')
test.todo('gap menu-arrow-keys: Radix\'s menubar and navigation menu move between triggers and items with the arrow keys, Home and End and open a menu with ArrowDown; the kit\'s triggers are buttons that toggle a state, so Tab reaches them and Enter or Space opens one, and nothing else. Core\'s menu arrow keys (1.35) are not on pack 1ef1d153')
test.todo('gap menubar-dismiss: an open menu does not close on a click outside it or on Escape (a state panel has no outside-click or key handling); the other trigger closes it, and so does its own')
test.todo('gap menubar-item-kinds: the menubar draws File and Edit with plain items, a shortcut, a disabled item and a separator (the docs\' Basic example); the docs demo\'s checkbox items, radio items, submenus (Share, Find), item icons, inset items and labels are not built: a submenu needs the anchor (gap menu-anchor) and a checked item needs a state per item')
test.todo('gap navigation-menu-panels: the kit draws one panel (Getting started, three links) and a Documentation link, opened by a click; the docs demo\'s hover opening, its several panels in one shared viewport that slides between items (`data-[motion=from-end]:slide-in-from-right-52`) and its indicator are not built (core has no hover-intent open and no motion between two siblings\' panels)')
test.todo('gap navigation-menu-close-ms: Base UI\'s navigation menu content opens in 350 ms and closes in 150 ms (`data-ending-style:duration-150`); core\'s `opening` transition has one duration for both, so the kit\'s panel closes in the time it opens (350 ms in rhea)')
test.todo('gap drawer-swipe: vaul and Base UI drag the sheet with the pointer (swipe to dismiss, snap points, a nested drawer that scales the one behind it, a release that finishes the slide at the pointer\'s speed); the kit\'s drawer slides on a click only (`data-swiping`, `data-nested-drawer-swiping` and `data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]` are not answered) and Escape and the Cancel button close it')
test.todo('gap drawer-side-pins: a drawer comes from the bottom or the top edge (the `direction` setting); `pin` is core\'s top and bottom edge only, and the docs\' left and right drawers are not built. NARROWED (shadcn.sheet): a modal dialog layer can be placed at the left or right edge by its own style with no `pin` (position fixed, `place: end` or the browser\'s inset 0, width, height 100%, `maxHeight: none`; shadcn.sheet does it in every style), so a left or right drawer is a kit task now (its slide, its inner card and vaul\'s swipe), not a core one; the rest of the gap, the swipe, stays (drawer-swipe)')
test.todo('gap drawer-non-modal: the docs\' non-modal drawer leaves the page usable behind it; the kit\'s drawer is a modal `<dialog>` (focus trap, inert page)')
test.todo('gap drawer-content: the drawer holds the Move Goal content (title, description, stepper, chart, Submit, Cancel); the docs\' scrollable-content drawer and other bodies are an arrangement of the kit\'s parts, not a setting')
test.todo('gap drawer-stepper-inert: the stepper\'s minus and plus buttons draw but do not change the count (the count is the `goal` setting; a click would need a number state with a step action that core\'s state has not)')
test.todo('gap drawer-overlay-blur: Nova\'s overlay is `bg-black/10` with a `backdrop-blur-xs`; the dialog layer\'s ::backdrop takes a colour and an opacity, not a blur, so the veil is drawn without the blur')
