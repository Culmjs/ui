// gap scroller-focus: a box that scrolls takes keyboard focus by itself in Chrome, and core gives it no focus style, so the browser's own outline shows (shadcn's is the same line in ring/50).
// Both tests fail when the gap closes: core accepting `style.focus` on the box, or the box's outline no longer the browser's (__browser__/focus-walk.ts reports the stops it skips).
import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, walk, type Node } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'

const registry = createRegistry()
const plugin = makePlugin('new-york')
registry.use(plugin)

function page(focus: boolean) {
  const r = insertBlock(registry, 'shadcn.ai.terminal', 'failed', 'b1')
  assert.ok(r.ok)
  const boxes: Node[] = []
  walk(r.root, (n) => { if ((n.style?.base as { overflow?: string })?.overflow === 'scroll-y') boxes.push(n) })
  assert.ok(boxes.length, 'no box scrolls')
  if (focus) for (const b of boxes) b.style = { ...b.style, focus: { outline: { color: '#ff0000' } } } as never
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.children = [r.root]
  return compilePage(site, 'home', { registry })
}

test('gap scroller-focus: core takes no focus style on a box that scrolls', () => {
  assert.ok(page(false).ok)
  const planted = page(true)
  assert.ok(!planted.ok && /style\.focus/.test(JSON.stringify(planted.problems)), planted.ok ? 'core takes it' : JSON.stringify(planted.problems))
})

test('gap scroller-focus: keyboard focus on a box that scrolls draws the browser\'s outline', { timeout: 60_000 }, async () => {
  const compiled = page(false)
  assert.ok(compiled.ok)
  const p = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 900)
  try {
    let style = ''
    for (let t = 0; t < 20 && !style; t++) {
      for (const type of ['rawKeyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
      style = await p.eval<string>(`(() => { const e = document.activeElement; return e && e.tagName === 'DIV' && e.scrollHeight > e.clientHeight ? getComputedStyle(e).outlineStyle : '' })()`)
    }
    assert.equal(style, 'auto')
  } finally {
    await p.close()
  }
})
