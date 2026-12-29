import test from 'node:test'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createRegistry } from '@culmjs/core'
import { existsSync } from 'node:fs'
import type { BlockDef, Node } from '@culmjs/core'
import ui, { COMPOSED, CONVERTED, makePlugin, NOT_YET } from '../src/index.ts'
import { buttonKit } from '../src/blocks/button.ts'
import { BUTTON_SIZES, BUTTON_VARIANTS, buttonValues, type ButtonValues } from '../src/styles/button.ts'
import { cardValues } from '../src/styles/card.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { DEFINITIONS, PLUGINS, sha, TREES } from './style-digests.ts'

const others = STYLES.filter((s): s is Exclude<StyleName, 'new-york'> => s !== 'new-york')

// What the fan-out reads: the converted blocks, and the ones still New York in every style.
test('NOT_YET and the converted blocks are every block, once', () => {
  assert.deepEqual([...CONVERTED, ...COMPOSED, ...NOT_YET].sort(), (ui.blocks ?? []).map((b) => b.id).sort())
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
// The one exception: a node a style adds because its markup has an element New York's does not (the avatar's `after:` ring, which the message and the group draw too; Base's AlertAction). New York's tree must not change, so these ids (and the settings that show them)
// exist only in the styles named here, listed per block and per style; every other id and setting path is still the same everywhere. The list is held to what the exception means (the tests after the shape rule).
const STYLE_ONLY: Record<string, Partial<Record<StyleName, { ids: string[]; settings?: string[]; some?: string[]; wrapper?: boolean }>>> = {
  // Base's and Rhea's demo lists the placeholder as an item (value none); New York's does not. Only the demo looks have it
  'shadcn.avatar': { nova: { ids: ['ring'] }, rhea: { ids: ['ring'] } },
  'shadcn.avatar-group': { nova: { ids: ['r1', 'r2', 'r3'] }, rhea: { ids: ['r1', 'r2', 'r3'] } },
  // ring2 is the second message of the group look only (avatar2 is there in New York too)
  'shadcn.message': { nova: { ids: ['ring', 'ring2'], some: ['ring2'] }, rhea: { ids: ['ring', 'ring2'], some: ['ring2'] } },
  // rhea's closed lg buttons clip their logo and avatar in a box of their own; what is in it is New York's (`wrapper`)
  'shadcn.sidebar-07': { rhea: { ids: ['teamcl', 'usercl', 'mteamcl', 'musercl'], wrapper: true } },
  'shadcn.alert': { nova: { ids: ['action', 'actionbutton'], settings: ['showAction', 'actionLabel'] }, rhea: { ids: ['action', 'actionbutton'], settings: ['showAction', 'actionLabel'] } },
  // Rhea's radios hold their dot as a node (its size differs in dark); New York's and Nova's disc is the dot itself
  'shadcn.questionnaire': { rhea: { ids: ['c11d', 'c12d', 'c13d', 'c31d', 'c32d', 'c33d'] } },
}
const ids = (n: Node): string[] => [n.id, ...(n.children ?? []).flatMap(ids)]
// Nova's and Rhea's responsive Field look carries a FieldGroup above the Field (`root`), because an `atWidth` follows the `queryWidth` block above it: the Field there is `field`, an id New York's tree (where the Field is the root) does not hold.
// The one exception: Nova and Rhea have an `xs` item size (`cn-item-size-xs`) that New York's item.tsx does not have, so the size select of shadcn.item and shadcn.item-group has one more option there.
const NO_XS = new Set(['shadcn.item', 'shadcn.item-group'])
// Base's Select demo lists the placeholder as an item (`blank`), Radix's does not: the two demo looks have a sixth row in Nova and Rhea.
// Nova's and Rhea's CommandDialog shows no close button (`showCloseButton = false` in bases/base/ui/command.tsx): New York's alone has the node.
const NY_ONLY: Record<string, string> = { 'shadcn.command': 'close' }
const shape = (b: BlockDef, st: StyleName) => {
  const only = STYLE_ONLY[b.id]?.[st]
  return {
    looks: b.looks.map((l) => [l.id, ids(l.tree).filter((i) => !only?.ids.includes(i) && !(b.id === 'shadcn.field-layout' && l.id === 'responsive' && i === 'field') && i !== NY_ONLY[b.id] && !(b.id === 'shadcn.select' && ['default', 'popper'].includes(l.id) && /^r5[tc]?$/.test(i)))]),
    settings: (b.settings ?? [])
      .filter((x) => !only?.settings?.includes(x.key))
      .map((x) => [
        x.key,
        x.type,
        (x.options ?? []).map((o) => o.value).filter((v) => !(NO_XS.has(b.id) && x.key === 'size' && v === 'xs')),
        (x.actions ?? []).map((a) => (a.do === 'choose' ? ['choose', Object.keys(a.options).filter((k) => !(NO_XS.has(b.id) && x.key === 'size' && k === 'xs'))] : [a.do, 'path' in a ? a.path : undefined, 'nodes' in a ? a.nodes : undefined])),
      ]),
  }
}
for (const id of CONVERTED)
  for (const s of others)
    test(`${id}: ${s} has New York's node ids and setting paths`, () => {
      const find = (st: StyleName) => makePlugin(st).blocks!.find((b) => b.id === id)!
      assert.deepEqual(shape(find(s), s), shape(find('new-york'), 'new-york'))
    })

// What the node ids of STYLE_ONLY promise: they are absent from New York in every look; present in every look of the style that lists them; their descendants are listed too; and no setting writes them, except the settings the entry lists, which write nothing else.
const nodeOf = (path: string) => path.split('.')[0]
const writtenIds = (st: NonNullable<BlockDef['settings']>[number]): string[] =>
  (st.actions ?? []).flatMap((a) => (a.do === 'choose' ? Object.values(a.options).flatMap((o) => Object.keys(o.write ?? {}).map((x) => nodeOf(x))) : a.do === 'show' ? ([a.nodes].flat() as string[]) : 'path' in a ? ([a.path].flat() as string[]).map((x) => nodeOf(x)) : []))
for (const [id, byStyle] of Object.entries(STYLE_ONLY))
  for (const [s, only] of Object.entries(byStyle) as [StyleName, { ids: string[]; settings?: string[]; some?: string[]; wrapper?: boolean }][])
    test(`${id}: the style-only nodes of ${s} are leaves of the exception, in every look, and absent from New York`, () => {
      const here = makePlugin(s).blocks!.find((b) => b.id === id)!
      const ny = makePlugin('new-york').blocks!.find((b) => b.id === id)!
      for (const l of ny.looks) assert.deepEqual(ids(l.tree).filter((i) => only.ids.includes(i)), [], `${id} ${l.id}: New York holds a style-only id`)
      for (const l of here.looks) {
        const all = ids(l.tree)
        for (const i of only.ids.filter((x) => !only.some?.includes(x))) assert.ok(all.includes(i), `${id} ${l.id} in ${s} lacks ${i}`)
        const hold = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(hold)]
        for (const n of hold(l.tree).filter((x) => !only.wrapper && only.ids.includes(x.id))) for (const k of (n.children ?? []).flatMap(ids)) assert.ok(only.ids.includes(k), `${id} ${l.id}: ${k} is under style-only ${n.id} and is not listed`)
      }
      for (const i of only.some ?? []) assert.ok(here.looks.some((l) => ids(l.tree).includes(i)), `${id} in ${s}: no look holds ${i}`)
      for (const st of here.settings ?? []) {
        const writes = writtenIds(st)
        if (only.settings?.includes(st.key)) assert.deepEqual(writes.filter((w) => !only.ids.includes(w)), [], `${id}: the style-only setting ${st.key} writes a node New York has`)
        else assert.deepEqual(writes.filter((w) => only.ids.includes(w)), [], `${id}: the setting ${st.key} writes a style-only node and is not listed`)
      }
      for (const k of only.settings ?? []) assert.ok(!(ny.settings ?? []).some((x) => x.key === k), `New York has the style-only setting ${k}`)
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
// No block draws New York's button in Nova and Rhea any more (gap embedded-button-style is closed, built; not a gap): the list is empty, a block that joins it fails, so a new block must take buttonKit(style).styleOf.
const px = (v: unknown) => (v as { n: number } | undefined)?.n
const heightsOf = (s: StyleName) => new Set(Object.values(buttonKit(s).sizes).map((l) => px(l.base!.height) ?? px(l.base!.width)))
// A button of shadcn.toggle, shadcn.toggle-group or shadcn.tabs is shadcn's own component (toggle.tsx, tabs.tsx), not Button, so it is not this check's subject (W2 n1). Keyed on the block, so another block's Button with a state or a `when` layer is still checked.
const OWN_CONTROLS = new Set(['shadcn.toggle', 'shadcn.toggle-group', 'shadcn.tabs'])
const kitButtons = (n: Node, own = false): Node[] => [
  ...(n.kind === 'button' && !own && n.style?.base?.height && n.style.base.weight === 500 && n.style.base.justify === 'center' && n.style.base.align === 'center' && n.style.base.nowrap === true ? [n] : []),
  ...(n.children ?? []).flatMap((c) => kitButtons(c, own)),
]
const EMBED_NEW_YORK: string[] = []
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

// A block that draws an avatar takes the style's (`avatarKit(style)`), not New York's `avatarBlock`. In Nova and Rhea a style's avatar is a Fallback with its 1 px ring (`Edge`) beside it: a Fallback with no Edge next to it is New York's.
// (This replaces a list of blocks that import avatar.ts: message.ts still imports it, for avatarKit.)
for (const s of others)
  test(`${s}: every avatar fallback of every block has its ring`, () => {
    const bad: string[] = []
    // the ring is a sibling of the Fallback (the group, the message) or of the Fallback's circle (the avatar)
    const walk = (id: string, look: string, n: Node, up: Node[]) => {
      if (n.name === 'Fallback' && ![up[0], up[1]].some((p) => (p?.children ?? []).some((k) => k.name === 'Edge'))) bad.push(`${id} ${look}: ${n.id}`)
      for (const k of n.children ?? []) walk(id, look, k, [n, ...up])
    }
    for (const b of makePlugin(s).blocks ?? []) for (const l of b.looks) walk(b.id, l.id, l.tree, [])
    assert.deepEqual(bad, [], "a block draws New York's avatar in this style (take avatarKit(style).avatar)")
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
