import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { LOOK } from './fixture.ts'

// shadcn.scroll-fade and shadcn.shimmer: every look and every setting compiles, set and set back, in three styles
const VALUES: Record<string, unknown[]> = {
  edges: ['start', 'end', 'both'], size: ['4', '24', 'none', 'default'], height: [200, 0], width: [240],
  words: ['A much longer line of words that an owner typed, long enough to go over two lines'], words2: ['more'], color: ['primary', 'destructive/60', '#378add', ''],
  duration: [1000, 2000], spread: [16, 0], angle: [45, 20], once: [true, false], reverse: [true, false], off: [true, false],
}
const depth = (n: Node): number => 1 + Math.max(0, ...(n.children ?? []).map(depth))
const problems = (r: ReturnType<typeof createRegistry>, root: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [{ id: 'sec', kind: 'box', name: 'Box', slot: {}, props: {}, style: { base: {} }, children: [root] } as Node]
  const o = compilePage(site, site.pages[0].id, { registry: r, limits: { css: false } })
  return o.ok ? [] : o.problems.map((p) => p.message)
}

for (const style of STYLES)
  for (const id of ['shadcn.scroll-fade', 'shadcn.shimmer']) {
    const r = createRegistry({ limits: { appScripts: 48000 } })
    r.use(makePlugin(style))
    const block = r.block(id)!
    test(`${id} ${style}: every look compiles, at most 8 deep, with every setting set and set back`, () => {
      for (const look of block.looks) {
        const x = insertBlock(r, id, look.id, 'x')
        assert.ok(x.ok, `${look.id}: ${JSON.stringify(x)}`)
        assert.ok(depth(x.root) <= 8, `${look.id} is ${depth(x.root)} deep`)
        assert.deepEqual(problems(r, x.root), [], look.id)
        const first = readSettings(r, x.root)
        for (const s of block.settings) {
          let root: typeof x.root = x.root
          for (const v of VALUES[s.key]) {
            const set = applySetting(r, root, s.key, v as never)
            assert.ok(set.ok, `${look.id} ${s.key}=${v}: ${JSON.stringify(set)}`)
            root = set.root
            assert.deepEqual(problems(r, root), [], `${look.id} ${s.key}=${v}`)
          }
          if (first[s.key] !== undefined) {
            const back = applySetting(r, root, s.key, first[s.key]!)
            assert.ok(back.ok)
            assert.deepEqual(problems(r, back.root), [], `${look.id} ${s.key} back`)
          }
        }
      }
    })
  }

test('shimmer refuses a colour it does not know, in words', () => {
  const r = createRegistry({ limits: { appScripts: 48000 } })
  r.use(makePlugin())
  const x = insertBlock(r, 'shadcn.shimmer', 'demo', 'x')
  assert.ok(x.ok)
  for (const bad of ['blue-500', 'primary/120', '#12', 'red; background:url(x)']) assert.throws(() => applySetting(r, x.root, 'color', bad), /theme colour/, bad)
})

test('scroll-fade: the rest mask follows the settings and content', () => {
  const r = createRegistry({ limits: { appScripts: 48000 } })
  r.use(makePlugin())
  const view = (root: Node) => root.children![0].children![1].style!.base as { mask?: { edge: string; strength: number }; edgeFade?: boolean }
  const look = (l: string) => (insertBlock(r, 'shadcn.scroll-fade', l, 'x') as { root: Node }).root
  assert.deepEqual(view(look('demo')).mask, { edge: 'bottom', strength: 12 })
  assert.equal(view(look('overflow')).mask, undefined)
  assert.equal(view(look('horizontal')).edgeFade, true)
  const one = applySetting(r, look('horizontal'), 'edges', 'end')
  assert.ok(one.ok)
  assert.equal(view(one.root).edgeFade, undefined)
  assert.equal(view(one.root).mask!.edge, 'right')
  const none = applySetting(r, look('demo'), 'size', 'none')
  assert.ok(none.ok)
  assert.equal(view(none.root).mask, undefined)
})
