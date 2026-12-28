import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

test('every look scrolls on its own axis, with the thin scrollbar as the base the island hides', () => {
  for (const [look, axis] of [['vertical', 'scroll-y'], ['rtl', 'scroll-y'], ['horizontal', 'scroll-x']]) {
    const r = insertBlock(registry, 'shadcn.scroll-area', look!, 's1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const [view, bar] = r.root.children![0]!.children!
    const base = (view!.style as { base: Record<string, unknown> }).base
    assert.deepEqual([base.overflow, base.scrollbar], [axis, 'thin'])
    assert.equal((bar!.style as { base: Record<string, unknown> }).base.hidden, true, 'no track without script')
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    assert.deepEqual(validateSite(site, registry), [])
    const out = compilePage(site, 'home', { registry })
    assert.ok(out.ok)
    assert.match(out.html, /data-i="shadcn-scrollbar"/)
  }
})

for (const gap of [
  'scroll-area-focus: core takes no focus layer on a scrolling column, so shadcn\'s ring is not drawn',
]) test.todo(`gap ${gap}`)
