import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { apply, checkLook, compilePage, createRegistry, emptySite, memoryStore, restore } from '@culmjs/core'
import type { Node, SiteStyles } from '@culmjs/core'
import { oklchToHex } from '@culmjs/ui-base'
import ui, { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { sha } from './style-digests.ts'
import { LOOK_ORDER, looks } from '../src/looks.ts'
import { c, DESTRUCTIVE_TINT, NAMES, palette, VALUES } from '../src/palette.ts'

const registry = createRegistry()
registry.use(ui)

const SOURCE = readFileSync(new URL('../../base/gate/reference/SOURCE.md', import.meta.url), 'utf8')
const BASES = ['neutral', 'stone', 'zinc', 'gray', 'slate'] as const
const BASE_VARS = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring']

// SOURCE.md's copied CSS: base -> mode -> variable -> value.
const source: Record<string, { light: Record<string, string>; dark: Record<string, string> }> = {}
for (const [, name, body] of SOURCE.matchAll(/^### (\w+)\n\n```css\n([\s\S]*?)```/gm)) {
  const mode = { light: {} as Record<string, string>, dark: {} as Record<string, string> }
  let at = mode.light
  for (const line of body.split('\n')) {
    if (line.startsWith('.dark')) at = mode.dark
    const m = /^\s+--([a-z0-9-]+): (.*);$/.exec(line)
    if (m) at[m[1]] = m[2]
  }
  source[name] = mode
}
// SOURCE.md's opacity table: [variable, n, where].
const opacity = [...SOURCE.matchAll(/^\| ([a-z-]+-\d+) \| ([a-z-]+) \| (\d+) \| ([^|]+) \|/gm)].map(([, id, v, n, where]) => ({ id, v, n: Number(n), where: where.trim() }))
const inPalette = opacity.filter((o) => o.where === 'palette')

test('the 18 base colours, tinted, chart-1..5, the 8 sidebar colours and 4 shadows, all shadcn-*, each with a dark value; 32 colours, core\'s cap', () => {
  assert.equal(palette.namespace, 'shadcn')
  const colors = palette.colors!
  assert.equal(colors.length, 32)
  assert.ok(colors.length <= 32)
  assert.deepEqual(colors.map((x) => x.id), [...BASE_VARS, ...NAMES.slice(18)].map((n) => `shadcn-${n}`))
  assert.equal(inPalette.length, 13, 'SOURCE.md still lists the 13 opacity modifiers (now refs)')
  for (const x of colors) {
    assert.match(x.id, /^shadcn-/)
    assert.match(x.value, /^#[0-9a-f]{6}([0-9a-f]{2})?$/)
    assert.match(x.darkValue ?? '', /^#[0-9a-f]{6}([0-9a-f]{2})?$/, x.id)
  }
  assert.deepEqual(palette.shadows!.map((s) => s.id), ['shadcn-shadow-xs', 'shadcn-shadow-sm', 'shadcn-shadow-md', 'shadcn-shadow-lg'])
  assert.deepEqual(registry.styles().colors, colors)
})

test('shadow-sm, shadow-md and shadow-lg have 2 layers, shadow-xs 1', () => {
  const [xs, sm, md, lg] = palette.shadows!
  assert.equal((xs.value as unknown[]).length, 1)
  assert.equal((sm.value as unknown[]).length, 2)
  assert.equal((md.value as unknown[]).length, 2)
  assert.equal((lg.value as unknown[]).length, 2)
})

test('the shadows are Tailwind v4\'s shadow-xs, shadow-sm, shadow-md and shadow-lg from SOURCE.md', () => {
  const layers = (name: string) => {
    const css = new RegExp(`--shadow-${name}: ([^;]+);`).exec(SOURCE)![1]
    return css.split(/,\s*(?=\d)/).map((l) => {
      const [x, y, blur, spread, a] = /^(-?\d+)(?:px)? (-?\d+)(?:px)?(?: (\d+)(?:px)?)?(?: (-?\d+)(?:px)?)? rgb\(0 0 0 \/ ([\d.]+)\)$/.exec(l)!.slice(1)
      return { x: +x, y: +y, blur: +(blur ?? 0), spread: +(spread ?? 0), color: `#000000${Math.round(+a * 255).toString(16).padStart(2, '0')}` }
    })
  }
  assert.deepEqual(palette.shadows!.map((s) => s.value), [layers('xs'), layers('sm'), layers('md'), layers('lg')])
})

test('each of the 26 looks sets every palette colour: 7 base colours, 17 colour themes, then the legacy gray and slate', () => {
  assert.equal(looks.length, 26)
  assert.deepEqual(looks.map((l) => l.id), LOOK_ORDER.map((b) => `shadcn-${b}`))
  assert.deepEqual(LOOK_ORDER.slice(0, 7), ['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe'])
  assert.deepEqual(LOOK_ORDER.slice(-2), ['gray', 'slate'])
  for (const l of looks) {
    assert.deepEqual(l.styles!.colors!.map((x) => x.id), palette.colors!.map((x) => x.id), l.id)
    assert.deepEqual([l.corners, l.headingFont, l.bodyFont, l.dark], [10, 'sys:sans', 'sys:sans', 'auto'], l.id)
    assert.deepEqual(checkLook(l), [], l.id)
  }
  assert.deepEqual(registry.looks().map((l) => l.id), looks.map((l) => l.id))
  // the five that were there keep their values byte for byte (the ids are the same and so is every colour)
  assert.equal(JSON.stringify(looks.find((l) => l.id === 'shadcn-slate')!.styles), JSON.stringify({ colors: Object.keys(VALUES.slate).map((k) => ({ id: `shadcn-${k}`, value: VALUES.slate[k as keyof typeof VALUES.slate][0], darkValue: VALUES.slate[k as keyof typeof VALUES.slate][1] })) }))
})

test('every value equals the oklch→hex of SOURCE.md\'s value', () => {
  assert.deepEqual(Object.keys(source), [...BASES])
  assert.equal(inPalette.length + opacity.filter((o) => o.where === 'DESTRUCTIVE_TINT').length + opacity.filter((o) => o.where.startsWith('deferred')).length, opacity.length)
  for (const b of BASES) {
    const { light, dark } = source[b]
    const l = looks.find((x) => x.id === `shadcn-${b}`)!
    const want = (id: string, lv: string, dv: string, n = 100) => [oklchToHex(lv, n), oklchToHex(dv, n)]
    const got = new Map(l.styles!.colors!.map((x) => [x.id, [x.value, x.darkValue]]))
    for (const v of BASE_VARS) assert.deepEqual(got.get(`shadcn-${v}`), want(v, light[v], dark[v]), `${b} ${v}`)
    // an opacity modifier is a ref to its base colour at the alpha (no palette colour): the ref and the base colour give the value of SOURCE.md's table, the alpha to one level (the old entries were 8-bit hex)
    for (const o of inPalette) {
      assert.deepEqual(c(o.id), { style: `shadcn-${o.v}`, alpha: o.n / 100 }, o.id)
      const base = got.get(`shadcn-${o.v}`)!
      ;[0, 1].forEach((m) => {
        const hx = (x: string) => [0, 2, 4, 6].map((i) => (x.length >= 3 + i ? parseInt(x.slice(1 + i, 3 + i), 16) : 255))
        const [br, bg, bb, ba] = hx(base[m]!)
        const [wr, wg, wb, wa] = hx(want(o.id, light[o.v], dark[o.v], o.n)[m])
        assert.deepEqual([br, bg, bb], [wr, wg, wb], `${b} ${o.id} colour`)
        assert.ok(Math.abs((ba * o.n) / 100 - wa) <= 1, `${b} ${o.id} alpha: ${(ba * o.n) / 100} against ${wa}`)
      })
    }
    // shadcn-tinted is `oklch(from var(--primary) 0.93 calc(c*0.4) h)` (0.3 in dark): the primary's chroma and hue at a fixed lightness
    const tinted = (primary: string, lightness: number) => { const [, , C, H] = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(primary)!; return oklchToHex(`oklch(${lightness} ${Number(C) * 0.4} ${H})`) }
    assert.deepEqual(got.get('shadcn-tinted'), [tinted(light.primary, 0.93), tinted(dark.primary, 0.3)], `${b} tinted`)
    // the table in palette.ts is the same data
    for (const [id, [lv, dv]] of got) assert.deepEqual((VALUES[b] as Record<string, readonly string[]>)[id.slice(7)], [lv, dv])
    assert.deepEqual([l.bg, l.ink, l.brand, l.darkBg, l.darkInk, l.darkBrand], [oklchToHex(light.background), oklchToHex(light.foreground), oklchToHex(light.primary), oklchToHex(dark.background), oklchToHex(dark.foreground), oklchToHex(dark.primary)], `${b} bg ink brand`)
  }
  // the plug-in's own colours are the neutral base
  const n = looks[0].styles!.colors!
  assert.deepEqual(palette.colors!.map((x) => [x.id, x.value, x.darkValue]), n.map((x) => [x.id, x.value, x.darkValue]))
})

test('DESTRUCTIVE_TINT equals the oklch→hex of --destructive at each opacity, and --destructive is the same in all five bases', () => {
  for (const b of BASES) assert.deepEqual([source[b].light.destructive, source[b].dark.destructive], [source.neutral.light.destructive, source.neutral.dark.destructive], b)
  const rows = opacity.filter((o) => o.where === 'DESTRUCTIVE_TINT')
  assert.deepEqual(rows.map((o) => o.n), Object.keys(DESTRUCTIVE_TINT).map(Number))
  for (const o of rows) assert.deepEqual(DESTRUCTIVE_TINT[o.n as keyof typeof DESTRUCTIVE_TINT], { light: oklchToHex(source.neutral.light.destructive, o.n), dark: oklchToHex(source.neutral.dark.destructive, o.n) }, o.id)
})

test('a translucent variable keeps its alpha under an opacity modifier (dark input 15% x 30% = 4.5%)', () => {
  assert.equal(VALUES.neutral.input[1], '#ffffff26') // 15%
  assert.deepEqual(c('input-30'), { style: 'shadcn-input', alpha: 0.3 }) // core: color-mix(in oklab, var(--input) 30%, transparent) = 4.5% in dark, as Tailwind's
  assert.equal(VALUES.neutral.border[1], '#ffffff1a')
})

// A page whose one box is filled with shadcn-primary, compiled under a site's Look; its stylesheet.
const swatch = (look: (typeof looks)[number], styles?: Partial<SiteStyles>) => {
  const site = emptySite('t', look)
  const box = { id: 'n', kind: 'box', name: 'N', slot: {}, props: {}, style: { base: { bg: { style: 'shadcn-primary' } } } } as unknown as Node
  site.pages[0].root.children = [box]
  if (styles) site.styles = { text: [], shadows: [], space: { xs: 4, s: 8, m: 12, l: 20, xl: 32, '2xl': 48 }, colors: [], ...styles }
  const c = compilePage(site, 'home', { registry })
  assert.ok(c.ok, c.ok ? '' : JSON.stringify(c.problems))
  const css = c.html
  return {
    light: /\.s-site\{[^}]*--s-c-shadcn-primary:(#[0-9a-f]+)/.exec(css)?.[1],
    dark: /\.s-site\.s-scheme-dark\{[^}]*--s-c-shadcn-primary:(#[0-9a-f]+)/.exec(css)?.[1],
    auto: /\.s-site\.s-scheme-auto\{[^}]*--s-c-shadcn-primary:(#[0-9a-f]+)/.exec(css)?.[1],
  }
}

test('a page compiled under shadcn-slate writes slate\'s --primary where shadcn-neutral wrote neutral\'s', () => {
  const [neutral, slate] = ['shadcn-neutral', 'shadcn-slate'].map((id) => swatch(looks.find((l) => l.id === id)!))
  assert.deepEqual(neutral, { light: VALUES.neutral.primary[0], dark: VALUES.neutral.primary[1], auto: VALUES.neutral.primary[1] })
  assert.deepEqual(slate, { light: VALUES.slate.primary[0], dark: VALUES.slate.primary[1], auto: VALUES.slate.primary[1] })
  assert.notEqual(neutral.light, slate.light)
})

test('a site colour with id shadcn-primary wins over the Look and the plug-in, in light and dark', () => {
  const mine = { colors: [{ id: 'shadcn-primary', name: 'Mine', value: '#123456' as const, darkValue: '#654321' as const }] }
  for (const l of looks) assert.deepEqual(swatch(l, mine), { light: '#123456', dark: '#654321', auto: '#654321' }, l.id)
})

// Ported from the old themes spec: a Look is one setLook batch, and restore undoes it.
const PLAIN = { id: 'plain', name: 'Plain', family: 'Minimal', brand: '#2255aa', ink: '#111111', bg: '#ffffff', headingFont: 'sys:serif', bodyFont: 'sys:sans', corners: 4, dark: 'auto' } as const
const mine = { colors: [{ id: 'mine', name: 'Mine', value: '#112233' as const }] }

// A site with its own look and one colour style of its own, then a shadcn Look in one batch.
async function looked() {
  const store = memoryStore({ s: emptySite('s', PLAIN) })
  const styled = await apply(store, registry, { site: 's', baseRevision: 0, key: 'styles', ops: [{ op: 'setSiteStyles', styles: mine }] })
  assert.ok(styled.ok, styled.ok ? '' : JSON.stringify(styled.problems))
  const done = await apply(store, registry, { site: 's', baseRevision: styled.revision, key: 'look', ops: [{ op: 'setLook', look: looks[1] }] })
  return { store, before: styled.revision, done }
}

test('a Look is one setLook batch', async () => {
  const { store, done } = await looked()
  assert.ok(done.ok, done.ok ? '' : JSON.stringify(done.problems))
  const head = await store.head('s')
  assert.ok('doc' in head)
  assert.deepEqual(head.doc.look, looks[1])
  assert.deepEqual(head.doc.styles?.colors, mine.colors)
})

test('restore undoes it', async () => {
  const { store, before, done } = await looked()
  assert.ok(done.ok)
  const back = await restore(store, registry, { site: 's', to: before, baseRevision: done.revision, key: 'undo' })
  assert.ok(back.ok, back.ok ? '' : JSON.stringify(back.problems))
  const head = await store.head('s')
  assert.ok('doc' in head)
  assert.deepEqual(head.doc.look, PLAIN)
})

// The five Looks the plug-in had before W1.B (neutral, stone, zinc, gray, slate) are byte for byte what they were, in each style: a digest of each Look as `makePlugin(style)` lists it, recorded from e801d98.
// This is why New York's plug-in digest moved with a README Migration line and no block version bump: only the Looks list grew.
// re-recorded in the palette swap round (the 13 opacity entries left the palette, chart-1..5 and the sidebar colours joined it)
// neutral re-recorded on 2026-12-27: its chart-1..5 are the website's blue ramp, the owner's choice (themes.spec.ts)
const OLD_FIVE: Record<StyleName, Record<string, string>> = {
  'new-york': { 'shadcn-neutral': '748773a92113', 'shadcn-stone': 'c8143336129a', 'shadcn-zinc': '4b10fd0d6966', 'shadcn-gray': '4a139083baec', 'shadcn-slate': '4a74a33c70fe' },
  nova: { 'shadcn-neutral': '748773a92113', 'shadcn-stone': 'c8143336129a', 'shadcn-zinc': '4b10fd0d6966', 'shadcn-gray': '4a139083baec', 'shadcn-slate': '4a74a33c70fe' },
  rhea: { 'shadcn-neutral': '748773a92113', 'shadcn-stone': 'c8143336129a', 'shadcn-zinc': '4b10fd0d6966', 'shadcn-gray': '4a139083baec', 'shadcn-slate': '4a74a33c70fe' },
}
test('looks: the five Looks of before the themes round are unchanged in every style (so a plug-in that only added Looks needs no block version bump)', () => {
  for (const [style, expected] of Object.entries(OLD_FIVE) as [StyleName, Record<string, string>][]) {
    const lookList = makePlugin(style).looks ?? []
    for (const [id, digest] of Object.entries(expected)) {
      const l = lookList.find((x) => x.id === id)
      assert.ok(l, `${style} lists ${id}`)
      assert.equal(sha(l), digest, `${style} ${id} is what it was`)
    }
  }
})
