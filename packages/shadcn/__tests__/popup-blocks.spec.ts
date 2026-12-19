import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

// shadcn.toast, shadcn.sonner and shadcn.carousel (lane n4): what they draw, that every setting changes the page, and that what moves has a transition.
const registry = createRegistry()
registry.use(ui)
const make = (id: string, look: string, root: string, settings: Record<string, string | boolean> = {}): Node => {
  const r = insertBlock(registry, id, look, root)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let node = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, node, k, v)
    assert.ok(s.ok, `${id} ${k}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
    node = s.root
  }
  return node
}
const compile = (node: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [node]
  assert.deepEqual(validateSite(site, registry), [])
  const page = compilePage(site, 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  return page as Extract<typeof page, { ok: true }>
}
const find = (root: Node, id: string): Node => {
  let hit: Node | undefined
  walk(root, (n: Node) => void (n.id === `${root.id}.${id}` && (hit = n)))
  assert.ok(hit, id)
  return hit!
}
const hidden = (root: Node, id: string) => find(root, id).style?.base?.hidden === true

for (const id of ['shadcn.toast', 'shadcn.sonner', 'shadcn.carousel']) {
  test(`${id}: every look validates and compiles, and the guide stays within 500 characters`, () => {
    const b = registry.blocks().find((x) => x.id === id)!
    assert.ok(b.guide && b.guide.length <= 500, String(b.guide?.length))
    for (const l of b.looks) compile(make(id, l.id, 'x1'))
  })
}

for (const id of ['shadcn.toast', 'shadcn.sonner']) {
  const word = id.replace('shadcn.', '')
  test(`${word}: a trigger opens the popover, a close or action button hides it, and the panel slides with an opening transition`, () => {
    const root = make(id, 'default', 'x1')
    const trigger = find(root, 'trigger')
    assert.deepEqual([trigger.props?.command, trigger.props?.opens], ['show-popover', 'x1.panel'])
    const panel = find(root, 'panel')
    assert.equal(panel.props?.layer, 'popover-manual')
    assert.equal(panel.style?.base?.pin, 'bottom')
    assert.equal(panel.style?.base?.transition?.opening, true, 'the slide runs on opening and on closing')
    assert.ok(panel.style?.open, 'the open layer is the resting place')
    const hides = [find(root, 'action'), ...(word === 'toast' ? [find(root, 'close')] : [])]
    for (const b of hides) assert.deepEqual([b.props?.command, b.props?.opens], ['hide-popover', 'x1.panel'], b.id)
  })

  test(`${word}: the open switch shows the popover on load and the type setting shows one status icon`, () => {
    const closed = compile(make(id, 'default', 'x1'))
    const open = compile(make(id, 'default', 'x1', { open: true }))
    assert.ok(!/data-s-open/.test(closed.html) && /data-s-open/.test(open.html))
    const types = ['success', 'info', 'warning', 'error', ...(word === 'toast' ? ['loading'] : [])]
    for (const t of types) {
      const root = make(id, 'default', 'x1', { type: t })
      const shown = types.filter((x) => !hidden(root, `ic${x}`))
      assert.deepEqual(shown, [t], `${word} ${t}`)
    }
    const none = make(id, 'default', 'x1', { type: 'none' })
    assert.deepEqual(types.filter((x) => !hidden(none, `ic${x}`)), [])
  })

  test(`${word}: the text settings write the title, the description and the action label`, () => {
    const root = make(id, 'default', 'x1', { title: 'Saved', description: 'All done', actionLabel: 'Redo', showAction: 'show' })
    assert.equal((find(root, 'title').props?.runs as { text: string }[])[0].text, 'Saved')
    assert.equal((find(root, 'description').props?.runs as { text: string }[])[0].text, 'All done')
    assert.equal(find(root, 'action').props?.label, 'Redo')
    assert.equal(hidden(root, 'action'), false)
    assert.equal(hidden(make(id, 'default', 'x1', { showAction: '' }), 'action'), true)
  })
}

test('toast: showClose hides the X, which shows by default; the action is hidden by default', () => {
  assert.equal(hidden(make('shadcn.toast', 'default', 'x1'), 'close'), false)
  assert.equal(hidden(make('shadcn.toast', 'default', 'x1', { showClose: '' }), 'close'), true)
  assert.equal(hidden(make('shadcn.toast', 'default', 'x1'), 'action'), true)
})

test('sonner: showDescription hides the second line', () => {
  assert.equal(hidden(make('shadcn.sonner', 'default', 'x1'), 'description'), false)
  assert.equal(hidden(make('shadcn.sonner', 'default', 'x1', { showDescription: '' }), 'description'), true)
})

// the carousel's slide is a state (`slide`): Next and Previous step it, the strip's wrappers move by `when` layers under a transition
test('carousel: one state of the resting positions, and the strip moves under a transition', () => {
  for (const [look, positions] of [['default', 5], ['size', 3], ['spacing', 3], ['vertical', 5]] as const) {
    const root = make('shadcn.carousel', look, 'x1')
    assert.deepEqual(root.state, [{ name: 'slide', values: Array.from({ length: positions }, (_, i) => `s${i + 1}`), initial: 's1' }], look)
    // the horizontal strip is shifted by three nodes, the vertical one by its first wrapper alone (px stops)
    const strip = find(root, look === 'vertical' ? 'lv1' : 'strip')
    assert.deepEqual([strip.style?.base?.transition?.ms, strip.style?.base?.transition?.ease], [500, 'out'], look)
    assert.equal(strip.style?.when?.length, positions - 1, look)
    assert.ok(compile(root).css.length < 16_000, look)
  }
})

test('carousel: the slide settings write the text of each slide', () => {
  const root = make('shadcn.carousel', 'default', 'x1', { slide1: 'one', slide5: 'five' })
  assert.equal((find(root, 'tx1').props?.runs as { text: string }[])[0].text, 'one')
  assert.equal((find(root, 'tx5').props?.runs as { text: string }[])[0].text, 'five')
})

test('carousel: Previous and Next step the state and are hidden at their end, where a faded copy that does nothing stands in', () => {
  const root = make('shadcn.carousel', 'default', 'x1')
  const values = ['s1', 's2', 's3', 's4', 's5']
  assert.deepEqual(find(root, 'pv').on, [{ on: 'click', do: { step: 'slide', by: -1, over: values } }])
  assert.deepEqual(find(root, 'nx').on, [{ on: 'click', do: { step: 'slide', by: 1, over: values } }])
  // the placement, the hiding and the fade are on a wrapper: the two buttons share one style (one class), and a button's pressed shift (its own `transform`) cannot replace a placement it does not hold
  assert.deepEqual(find(root, 'pvw').style?.when, [{ state: 'slide', is: 's1', decl: { hidden: true } }])
  assert.deepEqual(find(root, 'nxw').style?.when, [{ state: 'slide', is: 's5', decl: { hidden: true } }])
  assert.deepEqual(find(root, 'pv').style, find(root, 'nx').style)
  assert.equal(find(root, 'pv').style?.base?.move, undefined)
  assert.equal(find(root, 'pv').style?.base?.position, undefined)
  // the faded copy is a box with a glyph, not a button: not focusable, does not press
  for (const [id, at] of [['pvoff', 's1'], ['nxoff', 's5']]) {
    const b = find(root, id)
    assert.equal(b.on, undefined, id)
    assert.equal(b.style?.base?.opacity, 0.5, id)
    assert.deepEqual([b.style?.base?.hidden, b.style?.when], [true, [{ state: 'slide', is: at, decl: { hidden: false } }]], id)
    const kinds: string[] = []
    const walk = (n: { kind: string; children?: unknown[] }) => { kinds.push(n.kind); for (const k of n.children ?? []) walk(k as never) }
    walk(b as never)
    assert.ok(!kinds.includes('button'), `${id} holds no button: ${kinds}`)
  }
})

// a surface cannot hold a layer (surface.overlay): the toast and the sonner are manual popovers
test('a surface refuses the toast and the sonner for their layer (surface.overlay)', () => {
  const profile = { kinds: ['column', 'row', 'text', 'button', 'shape'], blocks: ['shadcn.toast', 'shadcn.sonner'], layout: 'desktop' as const, elements: 160, depth: 8 }
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  for (const block of ['shadcn.toast', 'shadcn.sonner']) {
    const r = made.surface.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block, look: 'default', id: block.slice(-4) } as never])
    assert.ok(!r.ok && r.problems.some((p) => p.rule === 'surface.overlay'), block)
  }
})

// Gaps of lane n4 (each also in SOURCE.md, the README and the stable plan: text in task-w2-n4-report.md)
test.todo('gap carousel-surface-depth: the carousel is 8 levels deep (the clip, two moving wrappers, the strip, the card, its content, the number) and a page root makes 9: a surface profile stops at depth 8, so no surface can insert it (every other block is 7 or less)')
test.todo('gap carousel-drag: no mouse drag, no touch swipe, no wheel and no arrow keys. A native `overflow: scroll-x` + `snap` strip would give swipe, wheel and keys, but its Previous and Next need core\'s `scrollTo`, which calls `scrollIntoView` with the default `block: "start"` and moves the PAGE (measured in Chrome: a strip below the fold, page at 600 px, scrollTo 700 px); the core ask is `scrollTo` with `block: "nearest"` (or a `scrollBy`), `snap` on y, and a trigger for the scroll position; mouse drag stays a gap (embla; native scrolling has none)')
test.todo('gap carousel-disabled: the end button is a faded box, not a `disabled` button: it is not focusable and does not press (as shadcn\'s disabled button), but a screen reader does not read it as a disabled button (core has no `disabled` prop on a button and a state cannot set a prop)')
test.todo('gap carousel-responsive-basis: the docs md:basis-1/2 lg:basis-1/3 change the slides in view with the width; the size, spacing and vertical looks draw the lg value at every width. The tablet and phone layers fall where md and lg do, but the stops and the end buttons depend on how many slides are in view and a state\'s values are fixed (cells asserted at 1280 only)')
test.todo('gap carousel-ease: embla scrolls with a friction model of about 600 ms; core has no such curve (its `out` is a 500 ms ease), so the strip eases out in 500 ms')
test.todo('gap carousel-api-plugin: setApi (a "Slide 1 of 5" line that follows the state), opts (loop, align) and the autoplay plugin need a script and a timer')
test.todo('gap toast-ease: Base UI\'s toast slides on cubic-bezier(0.22,1,0.36,1); core\'s `transition.ease` takes only smooth, out, in-out, spring, linear and sine, so the kit uses `out`, cubic-bezier(0,0,0.2,1), over the same 500 ms')
test.todo('gap sonner-ease: sonner slides 400 ms on CSS `ease`, cubic-bezier(0.25,0.1,0.25,1); core has no `ease`, so the kit uses `smooth`, cubic-bezier(0.4,0,0.2,1) over the same 400 ms (the same root as dialog-ease-curve)')
test.todo('gap toast-stack: toasts behind the front one peek 12 px and shrink 10% each, and a hover expands them; the kit shows one toast per block')
test.todo('gap toast-timer: no auto-dismiss after 5 s, no swipe to dismiss and no pause on hover (core has no timer or pointer drag); the X and the action hide it')
test.todo('gap toast-promise: toast.promise moves one toast from loading to success; the kit draws either, and nothing moves it from one to the other')
test.todo('gap sonner-position: the toast is drawn at the bottom right only (six positions in shadcn); and no stack, expand on hover, swipe, rich colours or theme prop')
