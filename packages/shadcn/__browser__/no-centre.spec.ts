import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import ui from '../src/index.ts'
import { openPage } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-neutral')!

function block(id: string, blockId: string, blockLook: string, settings: [string, string | boolean][] = []): Node {
  const r = insertBlock(registry, blockId, blockLook, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  // a tick box or radio group needs a posted name no other field in the form has
  if (root.props?.input === 'checkbox' || root.props?.input === 'radio') root.props = { ...root.props, post: id }
  return root
}

// Every text control (and tick box) of the kit in one form, on a site with no `centreMaxWidth` (what emptySite and every surface without a document give). There core puts a field's height and padding on its <label>, not its control, which keeps core's own 44 px minimum: no size key may leave the control outside its label, or one field on top of the next.
const CONTROLS = [
  ['shadcn.input', 'default', []],
  ['shadcn.input', 'default', [['type', 'number']]],
  ['shadcn.input', 'default', [['type', 'date']]],
  ['shadcn.native-select', 'default', []],
  ['shadcn.native-select', 'default', [['size', 'sm']]],
  ['shadcn.textarea', 'default', []],
  ['shadcn.field', 'text', []],
  ['shadcn.field', 'email', []],
  ['shadcn.field', 'message', []],
  ['shadcn.input-group', 'start', []],
  ['shadcn.input-group', 'end', []],
  ['shadcn.input-group', 'icon', []],
  ['shadcn.input-group', 'block-start', []],
  ['shadcn.input-group', 'block-end', []],
  ['shadcn.input-group', 'textarea', []],
  ['shadcn.checkbox', 'default', []],
  ['shadcn.radio-group', 'default', []],
  ['shadcn.switch', 'default', []],
  ['shadcn.switch', 'default', []],
] as const

test('on a site without centreMaxWidth every text control sits inside its field or group and no field overlaps the next', { timeout: 60_000 }, async () => {
  const site = emptySite('Ada', look)
  assert.ok(!site.centreMaxWidth)
  const root = site.pages[0].root
  root.style = { base: { padding: 24 } }
  const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
  assert.ok(f.ok)
  f.root.style = { base: { gap: 16 } }
  f.root.children = CONTROLS.map(([b, l, s], i) => block(`c${i}`, b, l, [...s] as [string, string][]))
  root.children = [f.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 900)
  try {
    const boxes = await page.eval<{ top: number; bottom: number; inside: boolean; what: string }[]>(`[...document.querySelectorAll('form > :not(.s-trap):not([type=hidden])')].map((w) => {
      const r = w.getBoundingClientRect()
      // the controls and buttons of a field wrapper (a <label>) or of a group (a <div> of fields): none may leave its box
      const inner = [...w.querySelectorAll('input:not([type=hidden]),textarea,select,button')].map((c) => c.getBoundingClientRect())
      return { top: r.top, bottom: r.bottom, what: w.tagName + ' ' + (w.textContent || '').slice(0, 20), inside: inner.every((c) => c.top >= r.top - 0.5 && c.bottom <= r.bottom + 0.5) }
    })`)
    assert.equal(boxes.length, CONTROLS.length)
    const bad = boxes.flatMap((b, i) => [
      ...(b.inside ? [] : [`${i} ${b.what}: the control is outside its field or group`]),
      ...(i > 0 && boxes[i - 1].bottom > b.top + 0.5 ? [`${i - 1} and ${i} overlap by ${(boxes[i - 1].bottom - b.top).toFixed(1)} px`] : []),
    ])
    assert.deepEqual(bad, [])
  } finally {
    await page.close()
  }
})
