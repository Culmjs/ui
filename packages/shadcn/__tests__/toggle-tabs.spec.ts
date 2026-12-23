import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// shadcn.toggle, shadcn.toggle-group and shadcn.tabs: what the page the kit writes holds, in every style. The pixels are the exact specs' (__browser__/exact-toggle*, exact-toggle-group*, exact-tabs*).
const page = (style: StyleName, nodes: (r: ReturnType<typeof createRegistry>) => Node[]) => {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.children = nodes(registry)
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}
const made = (registry: ReturnType<typeof createRegistry>, block: string, look: string, id: string, settings: [string, string | boolean][] = []): Node => {
  const r = insertBlock(registry, block, look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root as Node
  for (const [k, v] of settings) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root as Node
  }
  return root
}
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>/g)].map((m) => m[0])

for (const style of STYLES) {
  test(`${style} shadcn.toggle: a button with its own on/off state that a click toggles, off at first and on when set`, () => {
    const off = buttons(page(style, (r) => [made(r, 'shadcn.toggle', 'default', 't')]))
    assert.equal(off.length, 1)
    assert.match(off[0], /data-s-pressed="off"/)
    assert.match(off[0], /data-s-on="click:toggle:pressed"/)
    const on = buttons(page(style, (r) => [made(r, 'shadcn.toggle', 'default', 't', [['pressed', true]])]))
    assert.match(on[0], /data-s-pressed="on"/)
  })

  test(`${style} shadcn.toggle: disabled is half opaque and has no trigger, and turning it off gives the trigger back`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const base = made(registry, 'shadcn.toggle', 'default', 't')
    const off = applySetting(registry, base, 'disabled', true)
    assert.ok(off.ok)
    assert.deepEqual(off.root.on, [])
    assert.equal(off.root.style?.base?.opacity, 0.5)
    const back = applySetting(registry, off.root, 'disabled', false)
    assert.ok(back.ok)
    assert.deepEqual(back.root.on, base.on)
    assert.equal(back.root.style?.base?.opacity, undefined)
  })

  test(`${style} shadcn.toggle: the icon sizes make room for the icon only (no gap), the others for the icon and the gap`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const base = made(registry, 'shadcn.toggle', 'default', 't')
    assert.ok(base.style?.has, 'default size: the label starts after the icon')
    const icon = applySetting(registry, base, 'size', 'icon')
    assert.ok(icon.ok)
    const room = (n: Node) => ((n.style?.has?.[0].decl as { padding: number[] }).padding as number[])
    assert.equal(room(icon.root)[3] - room(icon.root)[1], 16, 'an icon size: the icon, no gap')
    assert.ok(room(base)[3] - room(base)[1] > 16, 'the others: the icon and the gap')
    const back = applySetting(registry, icon.root, 'size', 'lg')
    assert.ok(back.ok && back.root.style?.has)
  })

  test(`${style} shadcn.tabs: a tablist of three tabs, the first selected, and only its panel shown; the active setting moves the selection`, () => {
    const html = page(style, (r) => [made(r, 'shadcn.tabs', 'default', 'tb')])
    assert.match(html, /role="tablist"/)
    assert.equal((html.match(/role="tab"/g) ?? []).length, 3)
    assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1)
    assert.match(html, /data-s-tab="t1"/)
    assert.equal((html.match(/role="tabpanel"/g) ?? []).length, 3)
    assert.match(page(style, (r) => [made(r, 'shadcn.tabs', 'default', 'tb', [['active', 'tab 2']])]), /data-s-tab="t2"/)
  })

  test(`${style} shadcn.tabs: every look compiles, and a tab's click sets the state to its own value`, () => {
    for (const look of ['default', 'line', 'vertical', 'vertical-line', 'icons']) {
      const html = page(style, (r) => [made(r, 'shadcn.tabs', look, 'tb')])
      for (const i of look === 'icons' ? [1, 2] : [1, 2, 3]) assert.ok(html.includes(`data-s-on="click:set:tab:t${i}"`), `${look}: tab ${i}`)
    }
  })

  test(`${style} shadcn.toggle-group: joined items share their corners and an outline item's left border is the one before's; spaced items are eight apart`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const joined = made(registry, 'shadcn.toggle-group', 'multiple', 'g', [['variant', 'outline']])
    const [a, b, c] = joined.children as Node[]
    assert.deepEqual(a.style?.base?.radius && (a.style.base.radius as number[]).map((x) => x > 0), [true, false, false, true])
    assert.deepEqual((b.style?.base?.radius as number[]).map((x) => x > 0), [false, false, false, false])
    assert.deepEqual((c.style?.base?.radius as number[]).map((x) => x > 0), [false, true, true, false])
    assert.equal(a.style?.base?.borderWidth, undefined)
    assert.deepEqual(b.style?.base?.borderWidth, [1, 1, 1, 0])
    assert.equal(joined.style?.base?.gap, 0)
    const spaced = made(registry, 'shadcn.toggle-group', 'spaced', 'g')
    assert.equal(spaced.style?.base?.gap, 8)
  })

  test(`${style} shadcn.toggle-group: single turns the clicked item on and the others off, multiple toggles its own`, () => {
    const html = page(style, (r) => [made(r, 'shadcn.toggle-group', 'single', 'g'), made(r, 'shadcn.toggle-group', 'multiple', 'h')])
    assert.ok(html.includes('click:set:pressed1:on') && html.includes('click:set:pressed2:off') && html.includes('click:toggle:pressed2'))
    assert.ok(buttons(html).length === 6)
  })

  test(`${style} shadcn.toggle-group: variant and size are the same in either order, and a spaced outline item keeps its whole border`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const look of ['multiple', 'spaced']) {
      const a = made(registry, 'shadcn.toggle-group', look, 'g', [['variant', 'outline'], ['size', 'lg']])
      const b = made(registry, 'shadcn.toggle-group', look, 'g', [['size', 'lg'], ['variant', 'outline']])
      assert.deepEqual(a, b, `${look}: order of settings`)
      const second = a.children![1]
      assert.deepEqual(second.style?.base?.borderWidth, look === 'spaced' ? undefined : [1, 1, 1, 0])
      assert.equal(second.style?.base?.border === undefined, false)
      // the fn read-back: what was set is what is read
      const back = applySetting(registry, a, 'variant', 'default')
      assert.ok(back.ok)
      assert.equal((back.root.children![1].style?.base as Record<string, unknown>).borderWidth, undefined)
      assert.equal((back.root.children![1].style?.base as Record<string, unknown>).border, undefined)
    }
  })

  test(`${style} shadcn.toggle: an icon that is a stroke and one that is a filled outline switch cleanly`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const t = made(registry, 'shadcn.toggle', 'default', 't', [['icon', 'italic']])
    assert.equal(t.children![0].props?.fill, 'currentColor')
    assert.equal(t.children![0].props?.stroke, undefined)
    const u = applySetting(registry, t, 'icon', 'bold')
    assert.ok(u.ok)
    assert.equal(u.root.children![0].props?.fill, 'none')
    assert.ok(u.root.children![0].props?.stroke)
  })
}

for (const style of STYLES) {
  test(`${style} shadcn.toggle: the fill setting shows a filled copy of the icon only while pressed, and follows the icon`, () => {
    const html = (settings: [string, string | boolean][]) => page(style, (r) => [made(r, 'shadcn.toggle', 'default', 't', settings)])
    const filled = (h: string) => (h.match(/<svg/g) ?? []).length
    // the filled copy is in every toggle, shown by the pressed state when fill is on; the rest are hidden by the page's own css
    const off = html([['icon', 'bookmark']])
    const on = html([['icon', 'bookmark'], ['fill', true]])
    assert.equal(filled(off), filled(on), 'the same shapes with and without fill')
    assert.ok(on.length > off.length, 'fill adds the pressed rule')
    assert.match(on, /<path[^>]*d="m19 21-7-4-7 4V5/)
  })

  test(`${style} shadcn.toggle: with fill on, the icon \`none\` gives the pressed pill its fill back`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const pill = (settings: [string, string | boolean][]) => made(registry, 'shadcn.toggle', 'default', 't', settings).style!.when![0].decl
    for (const variant of ['default', 'outline'])
      assert.deepEqual(pill([['variant', variant], ['fill', true], ['icon', 'none']]), pill([['variant', variant], ['icon', 'none']]), variant)
  })

  test(`${style} shadcn.toggle-group: an item holds the icon, the words or both; both is as wide as the icon, the gap and the words`, () => {
    const first = (mode: string) => {
      const registry = createRegistry()
      registry.use(makePlugin(style))
      const root = made(registry, 'shadcn.toggle-group', 'multiple', 'g', [['icons', mode], ['label1', 'Top']])
      return root.children![0]
    }
    const pad = (n: Node) => (n.style!.has![0].decl as { padding: number[] }).padding
    const show = pad(first('show'))
    const both = pad(first('both'))
    assert.equal(both[3] - show[3], style === 'new-york' ? 8 : 4, 'the toggle\'s gap')
    assert.ok(both[3] > show[3])
    assert.equal(first('hide').children![0].style!.base!.hidden, true)
  })

  test(`${style} shadcn.toggle-group: vertical is a column of items with the first's top and the last's bottom corners round`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const r = insertBlock(registry, 'shadcn.toggle-group', 'vertical', 'g')
    assert.ok(r.ok)
    const root = r.root as Node
    assert.equal(root.kind, 'column')
    const radius = (i: number) => root.children![i].style!.base!.radius as number[]
    assert.equal(radius(0)[0], radius(0)[1])
    assert.ok(radius(0)[0] > 0 && radius(0)[2] === 0)
    assert.ok(radius(2)[2] > 0 && radius(2)[0] === 0)
    assert.deepEqual(radius(1), [0, 0, 0, 0])
  })

  test(`${style} shadcn.toggle-group weights: three outline large items, spaced, each in its own font weight with the words Aa`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const root = made(registry, 'shadcn.toggle-group', 'weights', 'g')
    assert.deepEqual(root.children!.map((c) => c.style!.base!.weight), [300, 400, 700])
    assert.deepEqual(root.children!.map((c) => c.props!.label), ['Aa', 'Aa', 'Aa'])
    assert.equal(root.style!.base!.gap, 8)
  })

  test(`${style} shadcn.tabs icons: two tabs, Preview with the app-window icon and Code with the code icon`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const root = made(registry, 'shadcn.tabs', 'icons', 'b')
    const tabs = JSON.stringify(root).match(/"label":"(Preview|Code)"/g)
    assert.deepEqual(tabs, ['"label":"Preview"', '"label":"Code"'])
    assert.equal(JSON.stringify(root).includes('"label":"Team"'), false, 'no third tab')
  })
}

// A labelled shape is part of its button's accessible name (role=img): an icon beside words is decoration (no label), an icon alone names the button.
for (const style of STYLES)
  test(`${style}: an icon or an indicator beside words is not part of the button's name; alone it is the name`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    const said = (n: Node): string[] => [...(n.kind === 'shape' && n.props?.label && !n.style?.base?.hidden ? [String(n.props.label)] : []), ...(n.children ?? []).flatMap(said)]
    const change = (n: Node, k: string, v: string | boolean): Node => {
      const r = applySetting(registry, n, k, v)
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      return r.root
    }
    let t = made(registry, 'shadcn.toggle', 'default', 't')
    assert.deepEqual(said(t), [], 'words and an icon')
    t = change(t, 'label', '')
    assert.deepEqual(said(t), ['Toggle italic'], 'an icon alone')
    t = change(t, 'icon', 'bold')
    assert.deepEqual(said(t), ['Toggle bold'], 'the name follows the icon')
    assert.deepEqual(said(change(t, 'label', 'Bold')), [])
    assert.deepEqual(said(change(made(registry, 'shadcn.toggle', 'default', 'u'), 'icon', 'bookmark')), [])
    const g = made(registry, 'shadcn.toggle-group', 'multiple', 'g')
    assert.deepEqual(said(g), ['Toggle bold', 'Toggle italic', 'Toggle underline'], "shadcn's aria-labels")
    assert.deepEqual(said(change(change(g, 'label1', 'Top'), 'icons', 'both')), ['Toggle italic', 'Toggle underline'])
    const words = change(change(g, 'icons', 'both'), 'label1', 'Top') // the words set after the icons
    assert.deepEqual(said(words), ['Toggle italic', 'Toggle underline'])
    assert.deepEqual(said(change(words, 'label1', '')), ['Toggle bold', 'Toggle italic', 'Toggle underline'])
    assert.deepEqual(said(made(registry, 'shadcn.tabs', 'default', 'a')), [])
    assert.deepEqual(said(made(registry, 'shadcn.tabs', 'icons', 'b')), [])
  })
