import test from 'node:test'
import { readdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createRegistry } from '@culmjs/core'
import { existsSync } from 'node:fs'
import type { BlockDef, Node } from '@culmjs/core'
import ui, { CONVERTED, makePlugin, NOT_YET } from '../src/index.ts'
import { buttonKit } from '../src/blocks/button.ts'
import { BUTTON_SIZES, BUTTON_VARIANTS, buttonValues, type ButtonValues } from '../src/styles/button.ts'
import { cardValues } from '../src/styles/card.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { DEFINITIONS, PLUGINS, sha, TREES } from './style-digests.ts'

const others = STYLES.filter((s): s is Exclude<StyleName, 'new-york'> => s !== 'new-york')

// What the fan-out reads: the converted blocks, and the ones still New York in every style.
test('NOT_YET and the converted blocks are every block, once', () => {
  assert.deepEqual([...CONVERTED, ...NOT_YET].sort(), (ui.blocks ?? []).map((b) => b.id).sort())
})

// A converted block is converted all the way: in every style but New York it has a reference page, an exact spec and a recorded digest (STYLES.md, "Converting a block").
for (const id of CONVERTED) {
  const name = id.replace('shadcn.', '')
  for (const s of others) {
    test(`${id} in ${s}: the reference page, the exact spec and the recorded digests exist`, () => {
      const base = '../../base/gate/reference'
      assert.ok(existsSync(new URL(`${base}/shadcn-${s}/${name}.html`, import.meta.url)), `packages/base/gate/reference/shadcn-${s}/${name}.html`)
      assert.ok(existsSync(new URL(`../__browser__/exact-${name}.${s}.spec.ts`, import.meta.url)), `__browser__/exact-${name}.${s}.spec.ts`)
      assert.ok(TREES[s][id], `style-digests.ts: TREES.${s} has no ${id}`)
      assert.ok(DEFINITIONS[s][id], `style-digests.ts: DEFINITIONS.${s} has no ${id}`)
      assert.ok(existsSync(new URL(`${base}/shadcn-${s}/motion.json`, import.meta.url)), `shadcn-${s}/motion.json (the generator writes it)`)
    })
  }
  test(`${id}: has a definition digest in New York too`, () => assert.ok(DEFINITIONS['new-york'][id]))
}
test('style-digests.ts holds no block that is not converted', () => {
  for (const s of others) assert.deepEqual(Object.keys(TREES[s]).sort(), [...CONVERTED].sort(), s)
  for (const s of STYLES) assert.deepEqual(Object.keys(DEFINITIONS[s]).sort(), [...CONVERTED].sort(), s)
})

// The whole plug-in and each converted block's definition (looks, settings, guide) per style: the trees' digests (versions.spec.ts) do not cover the settings, so a lost variant option or a changed `choose` path fails here.
for (const s of STYLES) {
  test(`${s}: the plug-in's JSON matches its recorded digest`, () => {
    const now = sha(makePlugin(s))
    assert.equal(
      now,
      PLUGINS[s],
      `${s}: the plug-in changed (digest ${now}, recorded ${PLUGINS[s]}). Re-record it in style-digests.ts in the same commit. New York's moves only with a block version bump and a README Migration line: a New York site's plug-in must not change otherwise`,
    )
  })
  for (const id of CONVERTED)
    test(`${id} in ${s}: the definition matches its recorded digest`, () => {
      const now = sha(makePlugin(s).blocks!.find((b) => b.id === id))
      assert.equal(now, DEFINITIONS[s][id], `${id} in ${s}: the definition changed (digest ${now}, recorded ${DEFINITIONS[s][id]}): a setting, a guide or a tree changed. Re-record it in style-digests.ts; if the tree changed, bump the version too`)
    })
}

// The tree rule: a converted block has the same node ids in every look and the same settings (key, type, action kind, and the paths a `set` or `show` writes) in every style, so a setting made in one style
// is the same setting in another. A `choose` has the same option keys; what an option writes is the style's own.
// The one exception: a node a style adds because its markup has an element New York's does not (avatar's `after:` ring, a pseudo-element over the picture, which New York's avatar lacks). New York's tree must not change, so these ids exist only in nova and rhea; every other id and setting path is still New York's.
const STYLE_ONLY: Record<string, string[]> = { 'shadcn.avatar': ['ring'], 'shadcn.avatar-group': ['r1', 'r2', 'r3'] }
const ids = (n: Node): string[] => [n.id, ...(n.children ?? []).flatMap(ids)]
const shape = (b: BlockDef) => ({
  looks: b.looks.map((l) => [l.id, ids(l.tree).filter((i) => !STYLE_ONLY[b.id]?.includes(i))]),
  settings: (b.settings ?? []).map((st) => [
    st.key,
    st.type,
    (st.options ?? []).map((o) => o.value),
    (st.actions ?? []).map((a) => (a.do === 'choose' ? ['choose', Object.keys(a.options)] : [a.do, 'path' in a ? a.path : undefined, 'nodes' in a ? a.nodes : undefined])),
  ]),
})
for (const id of CONVERTED)
  for (const s of others)
    test(`${id}: ${s} has New York's node ids and setting paths`, () => {
      const find = (st: StyleName) => makePlugin(st).blocks!.find((b) => b.id === id)!
      assert.deepEqual(shape(find(s)), shape(find('new-york')))
    })

// A table is typed by its keys: a style without a variant or a size does not compile (the @ts-expect-error lines fail `tsc` when the table type stops asking for every key), and each table holds exactly the keys.
test('a button table needs every variant and every size', () => {
  // @ts-expect-error a table without `ghost` and the sizes after `sm` is not a ButtonValues
  const missing: ButtonValues['variants'] = { default: {}, secondary: {}, outline: {}, destructive: {}, link: {} }
  // @ts-expect-error a size table without `icon-lg`
  const missingSize: ButtonValues['sizes'] = { default: { h: 1, px: 1, gap: 1, font: 1, line: 1 } }
  void [missing, missingSize]
  for (const s of STYLES) {
    assert.deepEqual(Object.keys(buttonValues[s].variants), [...BUTTON_VARIANTS], s)
    assert.deepEqual(Object.keys(buttonValues[s].sizes), [...BUTTON_SIZES], s)
    assert.deepEqual(Object.keys(buttonKit(s).variants), [...BUTTON_VARIANTS], s)
    assert.deepEqual(Object.keys(buttonKit(s).sizes), [...BUTTON_SIZES], s)
  }
})

// A block that draws a button takes the style's button (`buttonKit(style).styleOf`), not New York's. A kit button is a `button` node with the button's base (weight 500, centred, no wrap, a height). In another style it must carry
// every layer the style's table starts a button with (`start`: Nova and Rhea have `pressed`, `darkHover` and `darkFocus`, New York only `dark`) and not one of New York's own heights: the layers tell the buttons apart
// whatever the numbers are (a style whose button is as tall as New York's still fails), the heights catch a button built by hand from New York's numbers.
// 11 blocks still draw New York's button in Nova and Rhea (they wait for core's `bgClip`, which the button needs: gap embedded-button-style), so the test pins them: the list is exact, a block that joins it fails, and a block that leaves it must be removed.
const px = (v: unknown) => (v as { n: number } | undefined)?.n
const heightsOf = (s: StyleName) => new Set(Object.values(buttonKit(s).sizes).map((l) => px(l.base!.height) ?? px(l.base!.width)))
// A button of shadcn.toggle, shadcn.toggle-group or shadcn.tabs is shadcn's own component (toggle.tsx, tabs.tsx), not Button, so it is not this check's subject (W2 n1). Keyed on the block, so another block's Button with a state or a `when` layer is still checked.
const OWN_CONTROLS = new Set(['shadcn.toggle', 'shadcn.toggle-group', 'shadcn.tabs'])
const kitButtons = (n: Node, own = false): Node[] => [
  ...(n.kind === 'button' && !own && n.style?.base?.height && n.style.base.weight === 500 && n.style.base.justify === 'center' && n.style.base.align === 'center' && n.style.base.nowrap === true ? [n] : []),
  ...(n.children ?? []).flatMap((c) => kitButtons(c, own)),
]
const EMBED_NEW_YORK = ['shadcn.alert-dialog', 'shadcn.button-group', 'shadcn.collapsible', 'shadcn.dialog', 'shadcn.empty', 'shadcn.field-layout', 'shadcn.form', 'shadcn.input-group', 'shadcn.item', 'shadcn.item-group', 'shadcn.pagination']
for (const s of others) {
  const embedding = (ui.blocks ?? [])
    .filter((b) => {
      const own = [...heightsOf(s)]
      const nyOnly = [...heightsOf('new-york')].filter((h) => !own.includes(h))
      return makePlugin(s).blocks!.find((x) => x.id === b.id)!.looks.some((l) =>
        kitButtons(l.tree, OWN_CONTROLS.has(b.id)).some((n) => Object.keys(buttonValues[s].start).some((k) => !(k in n.style!)) || nyOnly.includes(px(n.style!.base!.height))),
      )
    })
    .map((b) => b.id)
  test(`${s}: every button node of every block is ${s}'s button, but the pinned blocks that still draw New York's`, () => {
    assert.deepEqual(embedding.filter((id) => !EMBED_NEW_YORK.includes(id)), [], "a block draws New York's button in this style and is not pinned: take buttonKit(style).styleOf (STYLES.md)")
    assert.deepEqual(EMBED_NEW_YORK.filter((id) => !embedding.includes(id)), [], 'a pinned block no longer draws New York\'s button: remove it from EMBED_NEW_YORK and from the todo')
    for (const id of CONVERTED) assert.ok(!embedding.includes(id), `${id} is converted and must draw ${s}'s button`)
  })
}
// The detector is not vacuous: New York's own button in Nova carries no pressed layer and is caught even at New York's height
test('the embedded-button check tells New York\'s button from Nova\'s by its layers, not only by its height', () => {
  const ny = buttonKit('new-york').styleOf()
  assert.ok(Object.keys(buttonValues.nova.start).some((k) => !(k in ny)), 'New York\'s button lacks a layer Nova\'s starts with')
  assert.ok(Object.keys(buttonValues.nova.start).every((k) => k in buttonKit('nova').styleOf()), "Nova's button has every one")
})
test.todo(`gap embedded-button-style: in Nova and Rhea, ${EMBED_NEW_YORK.length} blocks draw New York's button (${EMBED_NEW_YORK.map((b) => b.replace('shadcn.', '')).join(', ')}): they wait for core's bgClip, which the Nova and Rhea button needs, then each takes buttonKit(style).styleOf`)

// A block that draws an avatar takes the style's (`avatarKit(style)`), not New York's `avatarBlock`. The pinned list is exact: a block that joins it fails, one that leaves it must be removed (gap embedded-avatar-style).
const EMBED_NEW_YORK_AVATAR = ['message.ts']
test("the blocks that import New York's avatar are the pinned ones", async () => {
  const dir = new URL('../src/blocks/', import.meta.url)
  const files = (await readdir(dir)).filter((f) => f.endsWith('.ts') && f !== 'avatar.ts')
  const importing: string[] = []
  for (const f of files) if (/from '\.\/avatar\.ts'/.test(await readFile(new URL(f, dir), 'utf8'))) importing.push(f)
  assert.deepEqual(importing.sort(), EMBED_NEW_YORK_AVATAR, "a block draws New York's avatar and is not pinned (take avatarKit(style)), or a pinned one no longer does (remove it and the todo)")
})
test.todo(`gap embedded-avatar-style: in Nova and Rhea, ${EMBED_NEW_YORK_AVATAR.length} block draws New York's avatar (${EMBED_NEW_YORK_AVATAR.map((b) => b.replace('.ts', '')).join(', ')}): the message's avatar is the fallback look at New York's size, with no 1 px ring; it waits for the message's conversion, then takes avatarKit(style).avatar`)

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
