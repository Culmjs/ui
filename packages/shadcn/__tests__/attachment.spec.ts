import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { c, DESTRUCTIVE_TINT, TRANSPARENT, RING_ELSEWHERE } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const LOOKS = ['default', 'image']
const STATES = ['idle', 'uploading', 'processing', 'error', 'done']
const inserted = (look = 'default', id = 'at1', block = 'shadcn.attachment'): Node => {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : `${key}=${String(value)} ${JSON.stringify(r.problems)}`)
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `at1.${id}`)!
const px = (n: number) => ({ n, unit: 'px' })
// the card: the row in the block's own column
const card = (n: Node) => find(n, 'card')
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the block has the looks default and image', () => {
  assert.deepEqual(registry.block('shadcn.attachment')!.looks.map((l) => l.id), LOOKS)
})

test('an attachment is a rounded-xl bordered card row of 8 px gap and padding, 14 px text over 20, at least 160 px wide and fit to its content; the media is a 40 px muted square, the content grows', () => {
  const root = inserted()
  // the block's root holds the card at its start and takes no place of its own, so any container takes it
  assert.deepEqual([root.kind, root.name, root.slot, root.style!.base, root.children!.length], ['column', 'Attachment', {}, { gap: 0, align: 'start', minWidth: px(160) }, 1])
  // a vertical card is 120 px: its column gives up the minimum with it
  assert.deepEqual([set(root, 'orientation', 'vertical').style!.base!.minWidth, set(set(root, 'orientation', 'vertical'), 'orientation', 'horizontal').style!.base!.minWidth], [px(0), px(160)])
  assert.deepEqual(card(root).style!.base, {
    position: 'relative', wrap: true, width: 'fit', maxWidth: { n: 100, unit: '%' }, minWidth: px(160), gap: 8, align: 'center', size: 14, lineHeight: 20 / 14,
    color: c('card-foreground'), bg: c('card'), radius: 14, border: { width: 1, color: c('border') }, padding: [8, 8, 8, 8], transition: { what: 'colour', ms: 150, ease: 'smooth' },
  })
  assert.deepEqual(card(root).children!.map((k) => k.id.split('.')[1]), ['hbox', 'vbox', 'content', 'actions', 'trigger'])
  assert.deepEqual(find(root, 'media').style!.base, { width: px(40), minWidth: px(40), height: px(40), radius: 10, bg: c('muted'), color: c('foreground'), overflow: 'clip', align: 'center', justify: 'center' })
  assert.deepEqual([find(root, 'content').slot, find(root, 'title').style!.base!.clampLines, find(root, 'description').style!.base!.clampLines], [{ grow: 1 }, 1, 1])
  assert.equal(find(root, 'vbox').style!.base!.hidden, true)
})

test('the image look holds a picture that covers the media square; the src setting reaches it, the vertical one, and an empty src takes it off', () => {
  const root = set(inserted('image'), 'src', 'https://x.test/a.png')
  assert.equal(find(root, 'image').props!.src, 'https://x.test/a.png')
  assert.equal(find(root, 'vimage').props!.src, 'https://x.test/a.png')
  assert.equal(find(root, 'image').style!.base!.fit, 'cover')
  assert.equal(find(set(root, 'src', ''), 'image').props!.src, undefined)
})

test('each state writes its border, media colours, icon and description; done is the default and a state set back to done restores it', () => {
  const done = inserted()
  assert.equal(find(done, 'icon').props!.name, 'check')
  const idle = set(done, 'state', 'idle')
  assert.deepEqual(card(idle).style!.base!.border, { width: 1, color: c('border'), style: 'dashed' })
  assert.equal(find(idle, 'icon').props!.name, 'clock')
  const error = set(done, 'state', 'error')
  assert.deepEqual(card(error).style!.base!.border, { width: 1, color: DESTRUCTIVE_TINT[30].light })
  assert.deepEqual(card(error).style!.dark!.borderColor, DESTRUCTIVE_TINT[30].dark)
  assert.equal(find(error, 'description').style!.base!.color, DESTRUCTIVE_TINT[80].light)
  assert.deepEqual([find(error, 'media').style!.base!.bg, find(error, 'media').style!.base!.color, find(error, 'icon').props!.name], [DESTRUCTIVE_TINT[10].light, c('destructive'), 'alert-circle'])
  const processing = set(done, 'state', 'processing')
  assert.equal(find(processing, 'icon').props!.name, 'file')
  assert.equal(find(processing, 'title').style!.base!.animate, 'shimmer')
  for (const s of STATES) assert.deepEqual(set(set(done, 'state', s), 'state', 'done'), done, s)
})

test('uploading hides the icon and shows the spinner; the spinner is the shadcn.spinner tree; the image media takes opacity 0.6 until it is done or idle', () => {
  const up = set(inserted(), 'state', 'uploading')
  assert.equal(find(up, 'icon').style!.base!.hidden, true)
  assert.equal(find(up, 'spinner').style!.base!.hidden, undefined)
  assert.equal(find(inserted(), 'spinner').style!.base!.hidden, true)
  const own = registry.block('shadcn.spinner')!.looks[0].tree
  assert.deepEqual([find(up, 'spinner').kind, find(up, 'spinner').children], [own.kind, own.children])
  const photo = (s: string) => find(set(inserted('image'), 'state', s), 'photo').style!.base!.opacity
  assert.deepEqual(STATES.map(photo), [1, 0.6, 0.6, 0.6, 1])
  assert.equal(find(up, 'title').style!.base!.animate, 'shimmer')
})

test('sizes write gap, padding, radius, text, the media and the icon: sm 10/6/14, xs 6/4/10 with a 28 px media of rounded-md and a 14 px icon; default restores', () => {
  const root = inserted()
  const sm = set(root, 'size', 'sm')
  assert.deepEqual([card(sm).style!.base!.gap, card(sm).style!.base!.padding, card(sm).style!.base!.radius, card(sm).style!.base!.size, card(sm).style!.base!.lineHeight, find(sm, 'media').style!.base!.width], [10, [6, 6, 6, 6], 14, 12, 16 / 12, px(32)])
  const xs = set(root, 'size', 'xs')
  assert.deepEqual([card(xs).style!.base!.gap, card(xs).style!.base!.padding, card(xs).style!.base!.radius, find(xs, 'media').style!.base!.width, find(xs, 'media').style!.base!.radius, find(xs, 'icon').style!.base!.size], [6, [4, 4, 4, 4], 10, px(28), 8, 14])
  assert.deepEqual([find(xs, 'spinner').style!.base!.width, find(xs, 'icon').style!.base!.size], [px(16), 14])
  assert.deepEqual([find(xs, 'vicon').style!.base!.size, find(set(root, 'size', 'sm'), 'vicon').style!.base!.size, find(xs, 'vspinner').style!.base!.width], [14, 24, px(24)])
  assert.deepEqual(set(xs, 'size', 'default'), root)
})

test('vertical hides the horizontal media, shows the 102 px square (sm 32, xs 28: shadcn\'s later width classes win), makes a 120 px column and the actions float at the top right; horizontal restores', () => {
  const root = inserted('image')
  const v = set(root, 'orientation', 'vertical')
  assert.deepEqual([card(v).style!.base!.direction, card(v).style!.base!.width, card(v).style!.base!.minWidth, find(v, 'hbox').style!.base!.hidden, find(v, 'vbox').style!.base!.hidden], ['column', px(120), px(0), true, undefined])
  assert.deepEqual([find(v, 'vphoto').style!.base!.width, find(v, 'vphoto').style!.base!.height], [px(102), px(102)])
  assert.deepEqual([find(v, 'actions').style!.base!.position, find(v, 'actions').style!.base!.inset, find(v, 'content').style!.base!.padding], ['absolute', { top: px(12), right: px(12) }, [0, 4, 0, 4]])
  assert.deepEqual(find(set(set(root, 'size', 'sm'), 'orientation', 'vertical'), 'vphoto').style!.base!.width, px(32))
  assert.deepEqual(find(set(set(root, 'size', 'xs'), 'orientation', 'vertical'), 'vphoto').style!.base!.width, px(28))
  assert.deepEqual(set(v, 'orientation', 'horizontal'), root)
})

test('size, then orientation, then width: the three write overlapping paths, so a later one wins; width fill takes the whole row and fit goes back to the content', () => {
  const root = inserted()
  assert.equal(card(set(root, 'width', 'fill')).style!.base!.width, 'fill')
  assert.equal(card(set(set(root, 'width', 'fill'), 'width', 'fit')).style!.base!.width, 'fit')
  // in a row the column is as wide as its card: `fill` widens both, `fit` gives the column back
  assert.deepEqual([set(root, 'width', 'fill').style!.base!.width, set(set(root, 'width', 'fill'), 'width', 'fit').style!.base!.width], ['fill', undefined])
  // orientation after width: the vertical orientation's own 120 px
  assert.deepEqual(card(set(set(root, 'width', 'fill'), 'orientation', 'vertical')).style!.base!.width, px(120))
  assert.equal(card(set(set(root, 'orientation', 'vertical'), 'width', 'fill')).style!.base!.width, 'fill')
  // size after orientation: the vertical media keeps the size's own square
  assert.deepEqual(find(set(set(inserted('image'), 'orientation', 'vertical'), 'size', 'sm'), 'vphoto').style!.base!.width, px(32))
})

test('the title, description and the shown parts are settings: description hides, actions hide, copy and remove show', () => {
  const root = set(set(inserted(), 'title', 'a.pdf'), 'description', 'PDF')
  assert.deepEqual([find(root, 'title').props!.runs, find(root, 'description').props!.runs], [[{ text: 'a.pdf' }], [{ text: 'PDF' }]])
  assert.equal(find(set(root, 'descriptionShown', ''), 'description').style!.base!.hidden, true)
  assert.equal(find(inserted(), 'actions').style!.base!.hidden, undefined)
  assert.equal(find(set(inserted(), 'actions', ''), 'actions').style!.base!.hidden, true)
  assert.equal(find(inserted(), 'a1').style!.base!.hidden, true)
  assert.equal(find(set(inserted(), 'copy', 'show'), 'a1').style!.base!.hidden, undefined)
  assert.equal(find(set(inserted(), 'remove', ''), 'a2').style!.base!.hidden, true)
  assert.equal(find(set(set(inserted(), 'remove', ''), 'remove', 'show'), 'a2').style!.base!.hidden, undefined)
})

test('the actions are shadcn.button as a ghost icon-xs button (a 24 px square), with a label and a link each as settings', () => {
  let btn = inserted('default', 'bt1', 'shadcn.button')
  for (const [k, v] of [['variant', 'ghost'], ['size', 'icon-xs']]) btn = set(btn, k, v)
  for (const id of ['a1', 'a2']) {
    const b = find(inserted(), id)
    assert.equal(b.kind, 'button')
    assert.deepEqual(b.style, { ...btn.style, base: { ...btn.style!.base, ...(id === 'a1' ? { hidden: true } : {}) } }, id)
    assert.equal(b.props!.iconOnly, true)
  }
  assert.deepEqual(find(inserted(), 'a2').props, { label: 'Remove', link: { page: '/' }, icon: 'close', iconOnly: true })
  const edited = set(set(inserted(), 'a2Label', 'Cancel upload'), 'a2Link', { page: '/cancel' })
  assert.deepEqual(find(edited, 'a2').props, { label: 'Cancel upload', link: { page: '/cancel' }, icon: 'close', iconOnly: true })
  assert.deepEqual(find(set(inserted(), 'a1Label', 'Copy'), 'a1').props!.label, 'Copy')
})

test('the trigger is a transparent link over the whole card (the card draws the 1 px ring outside itself while anything in it has focus); showing it gives the card the muted hover fill', () => {
  const root = inserted()
  const t = find(root, 'trigger')
  assert.deepEqual([t.kind, t.style!.base!.hidden, t.style!.base!.position, t.style!.base!.color, t.style!.base!.inset], ['button', true, 'absolute', TRANSPARENT, { top: px(0), right: px(0), bottom: px(0), left: px(0) }])
  assert.deepEqual(t.style!.focus, RING_ELSEWHERE) // shadcn's outline-none: the card's ring is the mark
  assert.deepEqual((card(root).style!.focusWithin!.shadow as { spread: number; color: unknown }[]).map((l) => [l.spread, l.color]), [[1, c('ring-50')]])
  assert.deepEqual([t.props!.icon, t.props!.iconOnly], ['chevron-right', true])
  const shown = set(set(root, 'trigger', 'show'), 'triggerLabel', 'Open report')
  assert.equal(find(shown, 'trigger').style!.base!.hidden, undefined)
  assert.equal(find(shown, 'trigger').props!.label, 'Open report')
  assert.deepEqual(card(shown).style!.hover!.bg, c('muted-50'))
  const hidden = set(shown, 'trigger', '')
  assert.equal(find(hidden, 'trigger').style!.base!.hidden, true)
  assert.equal(card(hidden).style!.hover!.bg, undefined)
  assert.deepEqual(find(set(root, 'triggerLink', { page: '/doc' }), 'trigger').props!.link, { page: '/doc' })
})

test('the trigger\'s radius follows the card (13, 13 and 9 px: the card\'s radius less its border); the card\'s focus ring is the same in every state, error included', () => {
  const root = inserted()
  assert.deepEqual(['default', 'sm', 'xs'].map((z) => find(set(root, 'size', z), 'trigger').style!.base!.radius), [13, 13, 9])
  for (const st of ['idle', 'uploading', 'processing', 'error', 'done']) assert.deepEqual(card(set(root, 'state', st)).style!.focusWithin, card(root).style!.focusWithin, st)
})

test('the uploading icon spins with core\'s CSS loop (animate spin on both spinners); every other state draws it hidden and still, and no state loads a script', () => {
  for (const look of ['default']) { // the image look has no spinner
    const up = set(inserted(look), 'state', 'uploading')
    assert.deepEqual([find(up, 'spinner').style!.base!.animate, find(up, 'vspinner').style!.base!.animate], ['spin', 'spin'], look)
    assert.deepEqual([find(up, 'spinner').motion, find(up, 'vspinner').motion], [undefined, undefined], look)
    const page = compilePage(siteWith(up), 'home', { registry })
    assert.ok(page.ok && page.stats.scriptBytes.timeline === undefined && /animation:s-lp-spin 1s linear infinite/.test(page.css), look)
    for (const s of STATES.filter((x) => x !== 'uploading')) {
      const n = set(set(inserted(look), 'state', 'uploading'), 'state', s)
      assert.deepEqual([find(n, 'spinner').style!.base!.animate, find(n, 'vspinner').style!.base!.animate], [undefined, undefined], `${look} ${s}`)
      const p = compilePage(siteWith(n), 'home', { registry })
      assert.ok(p.ok && p.stats.scriptBytes.timeline === undefined, `${look} ${s}`)
    }
  }
})

test('the title shimmers (animate shimmer, no textFill) while uploading and processing, and is plain in every other state; no state writes a motion on it', () => {
  for (const look of LOOKS) {
    for (const s of STATES) {
      const root = set(inserted(look), 'state', s)
      const b = find(root, 'title').style!.base!
      const loops = s === 'uploading' || s === 'processing'
      assert.equal(b.animate, loops ? 'shimmer' : undefined, `${look} ${s}`)
      assert.equal(b.textFill, undefined, `${look} ${s}`)
      assert.equal(find(root, 'title').motion, undefined, `${look} ${s}`)
      const page = compilePage(siteWith(root), 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      assert.equal(/animation:s-lp-shimmer 2s linear infinite/.test(page.css), loops, `${look} ${s}`)
    }
  }
  // leaving a shimmering state clears it again, whichever state it was left for
  for (const s of ['idle', 'error', 'done']) assert.equal(find(set(set(inserted(), 'state', 'processing'), 'state', s), 'title').style!.base!.animate, undefined, s)
})

test('the ui plug-in allows a tap target below 44 px on the two actions and the trigger', () => {
  for (const part of ['a1', 'a2', 'trigger']) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === 'shadcn.attachment' && a.part === part), part)
})

test('every look, in every state and both orientations, validates and compiles', () => {
  for (const [i, look] of LOOKS.entries()) {
    for (const s of STATES) {
      for (const o of ['horizontal', 'vertical']) {
        const root = set(set(inserted(look, `at${i}`), 'state', s), 'orientation', o)
        assert.deepEqual(validateSite(siteWith(root), registry), [], `${look} ${s} ${o}`)
        const page = compilePage(siteWith(root), 'home', { registry })
        assert.ok(page.ok, page.ok ? '' : `${look} ${s} ${o} ${JSON.stringify(page.problems)}`)
      }
    }
  }
})

const profile = { kinds: ['column', 'text', 'row', 'box', 'icon', 'image', 'shape', 'button'], blocks: ['shadcn.attachment'], layout: 'desktop' as const, elements: 120, depth: 8 }
const op = (look: string, id: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.attachment', look, id }) as never
test('a surface inserts every look; without the button kind it is refused with surface.kind, without the block with surface.block', () => {
  for (const [i, look] of LOOKS.entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    const a = r.surface.apply([op(look, `x${i}`)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: profile.kinds.filter((k) => k !== 'button') }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('default', 'x1')])
  assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('default', 'x1')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

// core Task 1.10: animate is a style decl, not a motion, so a surface takes every state, uploading too
test('a surface takes every state, uploading and processing included: the spinner and the title loop in css', () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok)
  const first = made.surface.apply([op('default', 'x1')])
  assert.ok(first.ok, JSON.stringify(!first.ok && first.problems))
  for (const state of STATES) {
    const r = made.surface.apply([{ op: 'setBlockSetting', tree: { page: 'home' }, id: 'x1', key: 'state', value: state } as never])
    assert.ok(r.ok, `${state}: ${JSON.stringify(!r.ok && r.problems)}`)
  }
})

test('the guide names the looks, the settings and the surface tier, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.attachment')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g) && !/surface\.motion|motion runtime/i.test(g) && /no script/.test(g) && /spinner turns/.test(g) && /title shimmers/.test(g) && !/does not turn/.test(g), g)
  for (const w of [...LOOKS, ...STATES, 'size', 'orientation', 'width', 'title', 'description', 'src', 'trigger', 'actions']) assert.ok(g.includes(w), w)
})

test('the card transitions its colours over 150 ms (transition-colors) in every state, with or without a trigger', () => {
  const want = { what: 'colour', ms: 150, ease: 'smooth' }
  for (const look of LOOKS) assert.deepEqual(card(inserted(look)).style?.base?.transition, want, look)
  for (const state of STATES) assert.deepEqual(card(set(inserted(), 'state', state)).style?.base?.transition, want, state)
  assert.deepEqual(card(set(inserted(), 'trigger', 'show')).style?.base?.transition, want)
})
