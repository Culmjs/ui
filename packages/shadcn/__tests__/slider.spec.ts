import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { c, TRANSPARENT } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const inserted = (): Node => {
  const r = insertBlock(registry, 'shadcn.slider', 'default', 'sl1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: boolean | string | number) => {
  const r = applySetting(registry, root, key, value as string)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.children = [n]
  site.pages[0].root.children = [f.root]
  return site
}

// shadcn's Slider is a Radix range input of a 6 px track, a range and a 16 px thumb (slider.html). Core takes a `range` input since beta10 Task 1.7 (pack cea19704): shadcn.slider is that field, drawn from its own style.
test('the default is a range field: a 6 px muted track, a white 16 px thumb, 50 of 0 to 100', () => {
  const n = inserted()
  assert.deepEqual([n.kind, n.name, n.props?.input, n.props?.min, n.props?.max, n.props?.step, n.props?.value], ['field', 'Slider', 'range', 0, 100, 1, 50])
  const b = n.style!.base!
  assert.equal(b.appearance, 'none')
  assert.deepEqual(b.input, { bg: TRANSPARENT, height: 6, radius: 999 })
  assert.deepEqual(b.mark, { color: '#ffffff', size: 16 })
  // the filled part: primary up to the value, the muted track after it
  assert.deepEqual(b.gradient!.stops.map((s) => [s.color, s.at]), [[c('primary'), 0], [c('primary'), 50], [c('muted'), 50], [c('muted'), 100]])
})

test('the Value setting moves the fill with the thumb (and only for min 0 and max 100: gap slider-live-fill), and reads back', () => {
  const n = set(inserted(), 'value', 25)
  assert.deepEqual(n.style!.base!.gradient!.stops.map((s) => s.at), [0, 25, 25, 100])
  assert.equal(readSettings(registry, n).value, 25)
  assert.ok(isAsInserted(registry, set(n, 'value', 50)))
})

test('value, min, max, step, disabled and label round trip', () => {
  let n = set(inserted(), 'value', 25)
  assert.equal(readSettings(registry, n).value, 25)
  n = set(set(n, 'min', 10), 'max', 40)
  assert.deepEqual([n.props!.min, n.props!.max], [10, 40])
  n = set(n, 'step', 5)
  assert.equal(n.props!.step, 5)
  n = set(inserted(), 'disabled', true)
  assert.equal(n.props!.disabled, true)
  n = set(n, 'disabled', false)
  assert.ok(isAsInserted(registry, n))
})

test('it validates in a form and compiles to a drawn range input with a thumb of 16 px', () => {
  const n = set(inserted(), 'value', 25)
  assert.deepEqual(validateSite(siteWith(n), registry), [])
  const page = compilePage(siteWith(n), 'home', { registry })
  assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
  assert.match(page.html, /<input[^>]*type="range"/)
  assert.match(page.html, /value="25"/)
  assert.match(page.css, /::-webkit-slider-thumb\{[^}]*--s-mk:16px/)
  assert.match(page.css, /::-moz-range-thumb\{[^}]*--s-mk:16px/)
  assert.match(page.css, /height:6px/)
})

test.todo('gap range-fill: core draws a range as a track and a thumb with no filled part, where shadcn\'s slider draws a primary range from the start to the thumb (SOURCE.md)')
test.todo('gap slider-thumb: core\'s thumb has a 2 px brand ring, where shadcn\'s has a 1 px border (primary, ring in nova), shadow-sm (shadow-md in rhea) and a 4 px ring on hover and focus (3 px in nova; rhea a 1 px ring-black/10); `mark` takes only a colour and a size (SOURCE.md)')
