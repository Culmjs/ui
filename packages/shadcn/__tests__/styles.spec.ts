import test from 'node:test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createRegistry } from '@culmjs/core'
import ui, { makePlugin, NOT_YET } from '../src/index.ts'
import { buttonValues } from '../src/styles/button.ts'
import { cardValues } from '../src/styles/card.ts'
import { STYLES } from '../src/styles/index.ts'

// What the fan-out reads: the converted blocks, and the ones still New York in every style.
const CONVERTED = ['shadcn.button', 'shadcn.card']

test('NOT_YET and the converted blocks are every block, once', () => {
  assert.deepEqual([...CONVERTED, ...NOT_YET].sort(), (ui.blocks ?? []).map((b) => b.id).sort())
})

test('every style has a table for every converted block', () => {
  for (const s of STYLES) {
    assert.ok(buttonValues[s], `button ${s}`)
    assert.ok(cardValues[s], `card ${s}`)
  }
})

// core caps a plug-in at 32 colours; each style's palette is pinned at its own count.
const COLOURS: Record<string, number> = { 'new-york': 32, nova: 32, rhea: 32 }
for (const s of STYLES) {
  test(`${s}: the plug-in registers, keeps every block id, and its palette is ${COLOURS[s]} colours`, () => {
    const plugin = makePlugin(s)
    assert.deepEqual((plugin.blocks ?? []).map((b) => b.id), (ui.blocks ?? []).map((b) => b.id))
    assert.equal(plugin.styles!.colors!.length, COLOURS[s])
    assert.ok(plugin.styles!.colors!.length <= 32)
    createRegistry().use(plugin)
  })
}

test('the default export is the New York plug-in', () => {
  assert.deepEqual(JSON.stringify(ui), JSON.stringify(makePlugin('new-york')))
})

// every `{ style: 'shadcn-x' }` a style's blocks name is a colour of that style's palette
for (const s of STYLES) {
  test(`${s}: every palette colour a block names is in the style's palette`, () => {
    const plugin = makePlugin(s)
    const has = new Set(plugin.styles!.colors!.map((c) => c.id))
    const text = JSON.stringify(plugin.blocks)
    const named = new Set([...text.matchAll(/"style":"(shadcn-[a-z0-9-]+)"/g)].map((m) => m[1]))
    const shadows = new Set((plugin.styles!.shadows ?? []).map((x) => x.id))
    for (const n of named) assert.ok(has.has(n) || shadows.has(n), `${s}: ${n} is not in the palette`)
  })
  test(`${s}: every look sets every colour of the palette`, () => {
    const plugin = makePlugin(s)
    const ids = plugin.styles!.colors!.map((c) => c.id).sort()
    for (const look of plugin.looks ?? []) assert.deepEqual(look.styles!.colors!.map((c) => c.id).sort(), ids, look.id)
  })
}

// `@culmjs/ui-shadcn/<style>` is an entry of the package, built by prepack: src/<style>.ts is `export default makePlugin('<style>')`.
for (const s of STYLES.filter((x) => x !== 'new-york')) {
  test(`${s}: the package exports ./${s}, and the built entry is that style's plug-in`, { skip: !process.env.UI_KIT_BUILT && 'needs the built dist (npm run prepack)' }, async () => {
    const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
    assert.deepEqual(pkg.exports[`./${s}`], { types: `./dist/${s}.d.ts`, default: `./dist/${s}.js` })
    const built = (await import(new URL(`../dist/${s}.js`, import.meta.url).href)).default
    assert.equal(JSON.stringify(built), JSON.stringify(makePlugin(s)))
  })
}
