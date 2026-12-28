import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

test('both looks scroll on their own axis with the thin scrollbar, and load no script', () => {
  for (const [look, axis] of [['vertical', 'scroll-y'], ['horizontal', 'scroll-x']]) {
    const r = insertBlock(registry, 'shadcn.scroll-area', look!, 's1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    const base = (r.root.style as { base: Record<string, unknown> }).base
    assert.deepEqual([base.overflow, base.scrollbar], [axis, 'thin'])
    const scripts = (children: typeof r.root[]) => {
      const page = emptySite('Ada', LOOK)
      page.pages[0].root.children = children
      const out = compilePage(page, 'home', { registry })
      assert.ok(out.ok)
      return out.html.match(/<script[\s\S]*?<\/script>/g)
    }
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    assert.deepEqual(validateSite(site, registry), [])
    assert.deepEqual(scripts([r.root]), scripts([]), 'the Look\'s own scripts and no more')
  }
})

for (const gap of [
  'scroll-area-thumb: the scrollbar is the browser\'s thin one, not shadcn\'s scripted thumb',
  'scroll-area-focus: core takes no focus layer on a scrolling column, so shadcn\'s ring is not drawn',
]) test.todo(`gap ${gap}`)
