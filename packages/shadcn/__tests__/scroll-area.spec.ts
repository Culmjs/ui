import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

test('every look scrolls on its own axis, with no scrollbar of the browser and two tracks not drawn without script', () => {
  for (const [look, axis] of [['vertical', 'scroll-y'], ['rtl', 'scroll-y'], ['horizontal', 'scroll-x']]) {
    const r = insertBlock(registry, 'shadcn.scroll-area', look!, 's1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const [view, ...bars] = r.root.children!
    const base = (view!.style as { base: Record<string, unknown> }).base
    assert.deepEqual([base.overflow, base.scrollbar], [axis, 'none'])
    assert.deepEqual(bars.map((b) => [b.id.split('.').pop(), (b.style as { base: Record<string, unknown> }).base.hidden]), [['bary', true], ['barx', true]])
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    assert.deepEqual(validateSite(site, registry), [])
    const out = compilePage(site, 'home', { registry })
    assert.ok(out.ok)
    assert.match(out.html, /data-i="shadcn-scrollbar"/)
  }
})

for (const gap of [
  'scroll-area-noscript: without script no scrollbar, the wheel stays in the box at its end, and the browser\'s focus outline',
]) test.todo(`gap ${gap}`)
