import test from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, isAsInserted, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { oklchToHex } from '@culmjs/ui-base'
import { ALPHA_NAMES, c, DESTRUCTIVE_TINT, TRANSPARENT, VALUES } from '../src/palette.ts'
import { LOOK } from './fixture.ts'

const registry = createRegistry()
registry.use(ui)

const LOOKS = ['default', 'link', 'group', 'confirm']
const VARIANTS = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive']
const inserted = (look = 'default', id = 'bu1'): Node => {
  const r = insertBlock(registry, 'shadcn.bubble', look, id)
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return r.root
}
const set = (root: Node, key: string, value: Parameters<typeof applySetting>[3]) => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, r.ok ? '' : `${key}=${String(value)} ${JSON.stringify(r.problems)}`)
  return r.root
}
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)]
const find = (n: Node, id: string) => nodes(n).find((x) => x.id === `bu1.${id}`)!
const px = (n: number) => ({ n, unit: 'px' })
const pct = (n: number) => ({ n, unit: '%' })
const siteWith = (n: Node) => {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [n]
  return site
}

test('the block has the looks default, link, group and confirm', () => {
  assert.deepEqual(registry.block('shadcn.bubble')!.looks.map((l) => l.id), LOOKS)
})

test('the bubble is a column of 4 px gap at most 80% wide, holding a 14 px content of 22.75 px lines, 14 px corners, a 1 px transparent border and 8 over 12 padding', () => {
  const root = inserted()
  assert.deepEqual([root.kind, root.style!.base], ['column', { gap: 8, minWidth: px(0) }])
  assert.deepEqual(find(root, 'bubble').style!.base, { position: 'relative', gap: 4, width: 'fit', minWidth: px(0), maxWidth: pct(80) })
  const content = find(root, 'content')
  assert.equal(content.kind, 'text')
  assert.deepEqual(content.style!.base, { size: 14, lineHeight: 1.625, width: 'fit', maxWidth: pct(100), minWidth: px(0), overflow: 'clip', radius: 14, padding: [8, 12, 8, 12], border: { width: 1, color: TRANSPARENT }, bg: c('primary'), color: c('primary-foreground') })
})

test('the link look holds the content as a button (an <a> with a link to the home page) with the hover and focus layers; the text look has neither', () => {
  const link = find(inserted('link'), 'link')
  assert.equal(link.kind, 'button')
  assert.deepEqual(link.props, { label: 'Hello! How can I help you today?', link: { page: '/' } })
  assert.deepEqual(link.style!.hover, { bg: c('primary-80') })
  assert.deepEqual(link.style!.focus, { borderColor: c('ring'), outline: 'none', shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('ring-50') }] })
  assert.equal(find(inserted('default'), 'content').style!.hover, undefined)
})

test('linkLabel and link set the button; text sets the text content, and neither reaches the other look', () => {
  let root = set(set(inserted('link'), 'linkLabel', 'Reply'), 'link', { page: '/help' })
  assert.deepEqual(find(root, 'link').props, { label: 'Reply', link: { page: '/help' } })
  root = set(inserted('default'), 'text', 'Hi')
  assert.deepEqual(find(root, 'content').props!.runs, [{ text: 'Hi' }])
})

test('each variant writes its fill and text colour on the content and the link; the hover is the primary at 80% or a veil of a palette colour; only destructive has a dark fill', () => {
  const fills: Record<string, unknown> = { default: c('primary'), secondary: c('secondary'), muted: c('muted'), tinted: c('tinted'), outline: c('background'), ghost: undefined, destructive: DESTRUCTIVE_TINT[10].light }
  for (const v of VARIANTS) {
    const root = set(inserted('link'), 'variant', v)
    const link = find(root, 'link')
    assert.deepEqual(link.style!.base!.bg, fills[v], v)
    assert.deepEqual(find(set(inserted('default'), 'variant', v), 'content').style!.base!.bg, fills[v], v)
    assert.equal(readSettings(registry, root).variant, v)
    assert.deepEqual(link.style!.dark ?? {}, v === 'destructive' ? { bg: DESTRUCTIVE_TINT[20].dark } : {}, v)
  }
  const hover = (v: string) => find(set(inserted('link'), 'variant', v), 'link').style!.hover as Record<string, unknown>
  assert.deepEqual(hover('default'), { bg: c('primary-80') })
  const veil = (color: unknown, alpha: number) => ({ angle: 0, stops: [{ color, at: 0, alpha }, { color, at: 100, alpha }] })
  assert.deepEqual(hover('secondary'), { bg: c('secondary-80'), gradient: veil(c('primary'), 0.0745) })
  assert.deepEqual(hover('muted'), { bg: c('secondary-80'), gradient: veil(c('primary'), 0.0745) })
  assert.deepEqual(hover('tinted'), { bg: c('secondary-80'), gradient: veil(c('primary'), 0.1373) })
  assert.deepEqual(hover('outline'), { gradient: veil(c('foreground'), 0.04), color: c('foreground') })
  assert.deepEqual(hover('ghost'), { bg: c('input-30'), gradient: veil(c('border'), 0.102), color: c('foreground') })
  assert.deepEqual(hover('destructive'), { gradient: veil(c('destructive'), 0.111) })
})

test('a link whose variant sets no text colour takes ink; one that sets it keeps it', () => {
  for (const v of ['muted', 'outline', 'ghost']) assert.equal(find(set(inserted('link'), 'variant', v), 'link').style!.base!.color, 'ink', v)
  assert.deepEqual(find(set(inserted('link'), 'variant', 'secondary'), 'link').style!.base!.color, c('secondary-foreground'))
})

test('outline draws a border colour, tinted the new tinted slot, ghost no corners, padding or fill and a bubble the full width; the others restore the transparent border', () => {
  const outline = set(inserted(), 'variant', 'outline')
  assert.deepEqual(find(outline, 'content').style!.base!.border, { width: 1, color: c('border') })
  const ghost = set(outline, 'variant', 'ghost')
  assert.deepEqual([find(ghost, 'content').style!.base!.radius, find(ghost, 'content').style!.base!.padding, find(ghost, 'content').style!.base!.border, find(ghost, 'bubble').style!.base!.maxWidth], [0, 0, { width: 1, color: TRANSPARENT }, pct(100)])
  const back = set(ghost, 'variant', 'default')
  assert.equal(isAsInserted(registry, back), true)
  assert.equal(applySetting(registry, back, 'variant', 'nope').ok, false)
})

test('align end places the bubble at the end of its column and reads back; start takes it off', () => {
  let root = set(inserted(), 'align', 'end')
  assert.equal(find(root, 'bubble').style!.base!.place, 'end')
  assert.equal(readSettings(registry, root).align, 'end')
  root = set(root, 'align', 'start')
  assert.equal(find(root, 'bubble').style!.base!.place, undefined)
  assert.equal(isAsInserted(registry, root), true)
})

test('the group look is three bubbles in a column of 8 px, the last with the reactions; variant and align reach all three', () => {
  let root = set(set(inserted('group'), 'variant', 'muted'), 'align', 'end')
  assert.deepEqual((root.children ?? []).map((b) => b.id), ['bu1.bubble', 'bu1.bubble2', 'bu1.bubble3'])
  for (const [b, ct] of [['bubble', 'content'], ['bubble2', 'content2'], ['bubble3', 'content3']]) {
    assert.equal(find(root, b).style!.base!.place, 'end', b)
    assert.deepEqual(find(root, ct).style!.base!.bg, c('muted'), ct)
  }
  assert.ok(find(root, 'bubble3').children!.some((n) => n.id === 'bu1.reactions'))
  assert.equal(find(inserted('group'), 'bubble').children!.length, 1)
})

test('reactions: hidden until shown, a 14 px pill of muted over a 3 px card ring at the bottom end; side and reactionAlign move it; the emoji are settings', () => {
  let root = inserted()
  const r = find(root, 'reactions').style!.base!
  assert.deepEqual(r, { hidden: true, position: 'absolute', z: 10, inset: { bottom: px(0), right: px(12) }, move: { x: px(0), y: pct(75) }, width: 'fit', gap: 4, align: 'center', justify: 'center', radius: 999, bg: c('muted'), padding: [2, 6, 2, 6], size: 14, lineHeight: 20 / 14, shadow: [{ x: 0, y: 0, blur: 0, spread: 3, color: c('card') }] })
  root = set(root, 'reactions', 'show')
  assert.equal(find(root, 'reactions').style!.base!.hidden, undefined)
  root = set(set(root, 'side', 'top'), 'reactionAlign', 'start')
  const s = find(root, 'reactions').style!.base!
  assert.deepEqual([s.inset, s.move], [{ top: px(0), left: px(12) }, { x: px(0), y: pct(-75) }])
  assert.deepEqual([readSettings(registry, root).side, readSettings(registry, root).reactionAlign], ['top', 'start'])
  root = set(set(set(root, 'reaction', 'X'), 'reaction2', 'Y'), 'moreReactions', 'show')
  assert.deepEqual([find(root, 'r1').props!.runs, find(root, 'r2').props!.runs, find(root, 'r2').style!.base!.hidden], [[{ text: 'X' }], [{ text: 'Y' }], undefined])
})

// R6: the confirm look's button is shadcn.button's ghost xs, cloned, with a link to the home page.
test('the confirm look holds shadcn.button as a ghost xs (same style as the block with those settings) in reactions with no padding, shown; its label and link are settings', () => {
  let btn = insertBlock(registry, 'shadcn.button', 'default', 'b1')
  assert.ok(btn.ok)
  let root = btn.root
  for (const [k, v] of [['variant', 'ghost'], ['size', 'xs']]) { const r = applySetting(registry, root, k, v); assert.ok(r.ok); root = r.root }
  const confirm = inserted('confirm')
  const action = find(confirm, 'action')
  assert.deepEqual(action.style, root.style)
  assert.deepEqual(action.props, { label: 'Yes, run it', link: { page: '/' } })
  assert.deepEqual([find(confirm, 'reactions').style!.base!.padding, find(confirm, 'reactions').style!.base!.hidden], [0, false])
  const edited = set(set(confirm, 'actionLabel', 'No'), 'actionLink', { page: '/stop' })
  assert.deepEqual(find(edited, 'action').props, { label: 'No', link: { page: '/stop' } })
})

test('the ui plug-in allows a tap target below 44 px on the link (40.75 px tall: shadcn\'s padding and line) and on the confirm look\'s button (24 px)', () => {
  for (const part of ['link', 'action']) assert.ok(ui.allow!.some((a) => a.rule === 'tap-target' && a.block === 'shadcn.bubble' && a.part === part), part)
})

test('every look and variant validates, compiles and holds only palette colours, the destructive tints and transparent', () => {
  const literal = new Set<string>([TRANSPARENT, DESTRUCTIVE_TINT[10].light, DESTRUCTIVE_TINT[20].dark])
  for (const [i, look] of LOOKS.entries()) {
    for (const v of VARIANTS) {
      const root = set(inserted(look, `bu${i}`), 'variant', v)
      assert.deepEqual(validateSite(siteWith(root), registry), [], `${look} ${v}`)
      const page = compilePage(siteWith(root), 'home', { registry })
      assert.ok(page.ok, page.ok ? '' : `${look} ${v} ${JSON.stringify(page.problems)}`)
      for (const m of JSON.stringify(root).match(/"#[0-9a-f]{6,8}"/g) ?? []) assert.ok(literal.has(m.slice(1, -1)), `${look} ${v}: ${m}`)
    }
  }
})

const profile = { kinds: ['column', 'text', 'row', 'button'], blocks: ['shadcn.bubble'], layout: 'desktop' as const, elements: 40, depth: 8 }
const op = (look: string, id: string) => ({ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: 'shadcn.bubble', look, id }) as never
test('a surface inserts every look; without the button kind the link look is refused with surface.kind, without the block with surface.block', () => {
  for (const [i, look] of LOOKS.entries()) {
    const r = createSurface({ registry, profile, look: LOOK })
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    const a = r.surface.apply([op(look, `x${i}`)])
    assert.ok(a.ok, `${look}: ${JSON.stringify(!a.ok && a.problems)}`)
  }
  const narrow = createSurface({ registry, profile: { ...profile, kinds: ['column', 'text', 'row'] }, look: LOOK })
  assert.ok(narrow.ok)
  const n = narrow.surface.apply([op('link', 'x1')])
  assert.ok(!n.ok && n.problems.every((p) => p.rule === 'surface.kind'))
  const none = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(none.ok)
  const m = none.surface.apply([op('default', 'x1')])
  assert.ok(!m.ok)
  assert.equal(m.problems[0].rule, 'surface.block')
})

test('the guide names the looks, the settings and the surface tier, within 500 characters', () => {
  const g = registry.blocks().find((b) => b.id === 'shadcn.bubble')!.guide!
  assert.ok(g.length <= 500 && /safe in a surface/i.test(g), g)
  for (const w of [...LOOKS, 'text', 'linkLabel', 'link', 'variant', 'align', 'reactions', 'reaction', 'reaction2', 'side', 'reactionAlign', ...VARIANTS]) assert.ok(g.includes(w), w)
})

// The hover fits (a fill and a veil) are gate-measured on the neutral base only. On the other four they are modelled here: the page background under an 8-bit alpha composite, against the browser's own hover colour
// (`color-mix(in oklch, <base>, var(--foreground) 5%)` and `oklch(from var(--primary) 0.88 calc(c*0.5) h)`, 0.35 in dark, as oklch to hex). Largest channel difference over secondary, tinted, outline and ghost, light and dark: SOURCE.md, Gaps: bubble-hover-bases.
const SOURCE = readFileSync(new URL('../../base/gate/reference/SOURCE.md', import.meta.url), 'utf8')
const css = (base: string) => { const sec = SOURCE.slice(SOURCE.indexOf(`### ${base}\n`)); return sec.slice(sec.indexOf('```css'), sec.indexOf('```', sec.indexOf('```css') + 6)) }
const parseBase = (base: string) => {
  const out: Record<'light' | 'dark', Record<string, [number, number, number]>> = { light: {}, dark: {} }
  let mode: 'light' | 'dark' = 'light'
  for (const line of css(base).split('\n')) {
    if (line.startsWith('.dark')) mode = 'dark'
    const m = /--([a-z-]+): oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/.exec(line)
    if (m) out[mode][m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])]
  }
  return out
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const alphaOf = (h: string) => (h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1)
const over = (fg: number[], a: number, bg: number[]) => bg.map((b, i) => Math.round(b * (1 - a) + Math.round(fg[i] * a)))
const chroma = (p: [number, number, number], l: number, k: number) => oklchToHex(`oklch(${l} ${p[1] * k} ${p[2]})`)
const mix5 = (a: [number, number, number], b: [number, number, number]) => {
  const ha = a[1] < 1e-4 ? b[2] : a[2], hb = b[1] < 1e-4 ? a[2] : b[2]
  let d = hb - ha; if (d > 180) d -= 360; if (d < -180) d += 360
  return oklchToHex(`oklch(${a[0] * 0.95 + b[0] * 0.05} ${a[1] * 0.95 + b[1] * 0.05} ${(ha + d * 0.05 + 360) % 360})`)
}
const BASE_ERRORS = { neutral: 1, stone: 3, zinc: 4, gray: 15, slate: 18 }
test('on the other four bases the hover fits are off by the recorded levels (neutral is gate-exact): bubble-hover-bases', () => {
  for (const [base, recorded] of Object.entries(BASE_ERRORS)) {
    const p = parseBase(base)
    const V = VALUES[base as keyof typeof VALUES] as Record<string, readonly [string, string]>
    let worst = 0
    for (const [si, mode] of (['light', 'dark'] as const).entries()) {
      const v = p[mode]
      // an opacity modifier is a ref now: the base colour at the alpha, as the old 8-bit hex entry was
      const tok = (k: string) => {
        const m = /^(.+)-(\d+)$/.exec(k)
        if (!m || !(ALPHA_NAMES as readonly string[]).includes(k)) return V[k][si]
        const base = V[m[1]][si]
        const a = (base.length > 7 ? parseInt(base.slice(7, 9), 16) : 255) * (Number(m[2]) / 100)
        return `${base.slice(0, 7)}${Math.round(a).toString(16).padStart(2, '0')}`
      }
      const bg = rgb(oklchToHex(`oklch(${v.background.join(' ')})`))
      const t = (k: string) => over(rgb(tok(k)), alphaOf(tok(k)), bg)
      const sec80 = t('secondary-80')
      const fits: [number[], number[]][] = [
        [over(rgb(tok('primary')), 0.0745, sec80), rgb(mix5(v.secondary, v.foreground))],
        [over(rgb(tok('primary')), 0.1373, sec80), rgb(chroma(v.primary, mode === 'light' ? 0.88 : 0.35, 0.5))],
        [over(rgb(tok('foreground')), 0.04, bg), mode === 'light' ? rgb(tok('muted')) : t('input-30')],
        [over(rgb(tok('border')), 0.102 * alphaOf(tok('border')), t('input-30')), mode === 'light' ? rgb(tok('muted')) : over(rgb(tok('muted')), 0.5, bg)],
      ]
      for (const [got, want] of fits) worst = Math.max(worst, ...got.map((x, i) => Math.abs(x - want[i])))
    }
    assert.ok(Math.abs(worst - recorded) <= 1, `${base}: ${worst} levels, recorded ${recorded}`)
  }
})
test.todo('gap bubble-hover-bases: the hover fills of secondary, muted, tinted, outline and ghost are fits measured in the gate on the neutral base; modelled on the other four bases they are off by (largest channel difference, levels of 255) stone 3, zinc 4, gray 15 and slate 18, the tinted hover in dark most (core has no colour computed from a variable and no per-scheme hover)')

test('the link look transitions its colours over 150 ms (`[button,a]:transition-colors`) in every variant; the text look, which never hovers, has none', () => {
  const want = { what: 'colour', ms: 150, ease: 'smooth' }
  for (const v of VARIANTS) assert.deepEqual(find(set(inserted('link'), 'variant', v), 'link').style?.base?.transition, want, v)
  assert.equal(find(inserted('default'), 'content').style?.base?.transition, undefined)
})
