import test from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { refPage } from './exact-style.ts'

// text-parity: for every block of the kit that has a reference page, in a style, light and dark, at 1280 and 390 px: every visible text, placeholder, typed value, icon and control of the kit's page against the reference page's matching element. The pixel pins (exact-*.spec.ts) hide a wrong text colour, a size of 16 for 14 or a weight, because the compared inputs are empty and a few hundred pixels are under the limit; this reads the computed style by name.
// Compared per element: colour (sRGB through a canvas, so oklab and color-mix compare), size, weight, line height, letter spacing, family, font style, decoration, text transform, opacity (icons and controls; an icon's is read at the shape that is drawn), the size of the box (icons and controls) and the place within 1 px, taken from the reference's place of the same element after the whole page's common offset (a page centred or padded another way is not a fault; one element in another place is).
// The same file is the one for the sidebar's and the screens' tests: an entry is a reference page and the kit page built for it (`kids`, or a whole `html`), optionally clicked open on the kit page only (the reference's open pages are static markup).

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
export const WIDTHS = [1280, 390] as const
export const SCHEMES = ['light', 'dark'] as const
const TYPED = 'Ab'

/** Run in a page: every visible text, placeholder, icon and control with its computed look. Colours are sRGB through a canvas (it resolves oklab and color-mix); a text's colour carries the opacity of its ancestors, an icon's and a control's opacity is its own item. */
const PROBE = `(async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(r))
  await frame(); await frame()
  for (const a of document.getAnimations()) { try { a.finish() } catch (e) {} }
  await frame()
  const cv = document.createElement('canvas'); cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (s, extra = 1) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], Math.round(d[3] / 255 * extra * 100) / 100].join(',') }
  const opac = (el) => { let o = 1; for (let a = el; a; a = a.parentElement) o *= +getComputedStyle(a).opacity; return Math.round(o * 100) / 100 }
  const shown = (el) => { for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || a.matches('[popover]:not(:popover-open), script, style, template')) return false; if (a.matches('details:not([open])')) { const sm = el.closest('summary'); if (!(sm && sm.parentElement === a)) return false } } return true }
  const CLIP = /(clip|hidden|auto|scroll)/
  const visibleRect = (el, r) => {
    let l = r.left, t = r.top, rt = r.right, b = r.bottom
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a)
      if (!CLIP.test(s.overflowX + s.overflowY)) continue
      const q = a.getBoundingClientRect()
      if (CLIP.test(s.overflowX)) { l = Math.max(l, q.left); rt = Math.min(rt, q.right) }
      if (CLIP.test(s.overflowY)) { t = Math.max(t, q.top); b = Math.min(b, q.bottom) }
    }
    return { w: rt - l, h: b - t, l, t }
  }
  const ok = (el, r) => { const v = visibleRect(el, r); return !(v.w < 2 || v.h < 2 || v.l + v.w < 0 || v.t + v.h < 0 || v.l >= innerWidth) }
  const num = (x) => Math.round(x * 100) / 100
  // a decoration is drawn on the descendants of the element that sets it (not on an inline-block, a float or a positioned one): read it as drawn
  const decoOf = (el) => {
    const lines = new Set()
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const s = getComputedStyle(a)
      for (const l of s.textDecorationLine.split(' ')) if (l && l !== 'none') lines.add(l)
      if (/inline-(block|flex|grid|table)/.test(s.display) || s.position === 'absolute' || s.position === 'fixed' || s.cssFloat !== 'none') break
    }
    return [...lines].sort().join(' ') || 'none'
  }
  const look = (cs, extra = 1, over = {}, el) => {
    const g = (k) => (k in over ? over[k] : cs[k])
    return {
      color: rgba(g('color'), extra), size: parseFloat(g('fontSize')), weight: g('fontWeight'),
      lh: g('lineHeight') === 'normal' ? 'normal' : num(parseFloat(g('lineHeight'))),
      ls: g('letterSpacing') === 'normal' ? 0 : num(parseFloat(g('letterSpacing'))),
      family: g('fontFamily').replace(/["'\\s]/g, '').toLowerCase(), fs: g('fontStyle'), deco: 'deco' in over ? over.deco : decoOf(el), tt: g('textTransform'),
    }
  }
  const ROLE = (el) => {
    const r = el.getAttribute('role'); if (r) return r === 'alertdialog' ? 'dialog' : r
    const t = el.tagName.toLowerCase(), ty = (el.getAttribute('type') || 'text').toLowerCase()
    if (t === 'a' || t === 'summary') return 'button'
    if (t === 'button') return 'button'
    if (t === 'textarea') return 'textbox'
    if (t === 'select') return 'combobox'
    if (t === 'input') return ({ checkbox: 'checkbox', radio: 'radio', range: 'slider', button: 'button', submit: 'button', reset: 'button', image: 'button' })[ty] || 'textbox'
    return t
  }
  // the accessible name, as far as these pages need it: aria-label first, then the content, in which an icon or a picture speaks by its aria-label or alt, then the label element
  const SAID = (n) => n.nodeType === 3 ? n.textContent : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' || getComputedStyle(n).display === 'none' ? '' : n.getAttribute('aria-label') || (n.tagName === 'IMG' ? n.alt : [...n.childNodes].map(SAID).join(''))
  const NAME = (el) => {
    const lab = el.getAttribute('aria-label') || (el.tagName === 'SELECT' ? '' : [...el.childNodes].map(SAID).join('').trim()) || (el.labels && el.labels[0] && el.labels[0].textContent) || el.getAttribute('placeholder') || el.getAttribute('name') || ''
    return lab.replace(/\\s+/g, ' ').trim().slice(0, 40)
  }
  const out = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n; (n = walker.nextNode()); ) {
    const key = n.textContent.replace(/\\s+/g, ' ').trim(); if (!key) continue
    const el = n.parentElement
    if (!shown(el)) continue
    const o = opac(el); if (o < 0.05) continue
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (!r.width || !ok(el, r)) continue
    const cs = getComputedStyle(el)
    const svg = el instanceof SVGElement
    if (window.__words) {
      for (const m of n.textContent.matchAll(/\\S+/g)) {
        const w = document.createRange(); w.setStart(n, m.index); w.setEnd(n, m.index + m[0].length); const q = w.getBoundingClientRect(); if (!q.width) continue
        out.push({ kind: 'text', key: m[0], x: num(q.left), y: num(q.top), ...look(cs, o, svg ? { color: cs.fill, lineHeight: 'normal' } : {}, el) })
      }
      continue
    }
    out.push({ kind: 'text', key, x: num(r.left), y: num(r.top), ...look(cs, o, svg ? { color: cs.fill, lineHeight: 'normal' } : {}, el) })
  }
  for (const i of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (!shown(i)) continue
    const o = opac(i); const r = i.getBoundingClientRect(); if (!r.width || o < 0.05 || !i.getAttribute('placeholder').trim()) continue
    const cs = getComputedStyle(i), ph = getComputedStyle(i, '::placeholder')
    out.push({ kind: 'placeholder', key: i.getAttribute('placeholder'), x: num(r.left), y: num(r.top), ...look(cs, o * (+ph.opacity || 1), { color: ph.color, fontSize: ph.fontSize, fontWeight: ph.fontWeight, letterSpacing: ph.letterSpacing, fontFamily: ph.fontFamily, fontStyle: ph.fontStyle, deco: 'none', textTransform: ph.textTransform }) })
  }
  for (const s of document.querySelectorAll('svg')) {
    if (!shown(s) || (s.parentElement && s.parentElement.closest('svg'))) continue
    const r = s.getBoundingClientRect(); if (!r.width || opac(s) < 0.05 || !ok(s, r)) continue
    const g = [...s.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')].find((e) => getComputedStyle(e).stroke !== 'none' || (getComputedStyle(e).fill !== 'none' && getComputedStyle(e).fill !== 'rgba(0, 0, 0, 0)'))
    if (!g) continue
    const cs = getComputedStyle(g)
    const o = opac(g) // a path's own opacity (and a group's) counts, not only what is on the svg and above
    const stroked = cs.stroke !== 'none'
    const vb = (s.getAttribute('viewBox') || '0 0 24 24').split(/[ ,]+/).map(Number)
    out.push({ kind: 'icon', key: stroked ? 'stroke' : 'fill', x: num(r.left), y: num(r.top), w: num(r.width), h: num(r.height), color: rgba(stroked ? cs.stroke : cs.fill, +(stroked ? cs.strokeOpacity : cs.fillOpacity) || 1), sw: stroked ? num(parseFloat(cs.strokeWidth) * r.width / (vb[2] || 24)) : 0, op: o })
  }
  const SEL = 'button, summary, a[href], input:not([type=hidden]), textarea, select, [role=checkbox], [role=radio], [role=switch], [role=slider], [role=tab], [role=menuitem], [role=option], dialog[open], [role=dialog], [role=alertdialog]'
  for (const c of document.querySelectorAll(SEL)) {
    if (!shown(c)) continue
    const r = c.getBoundingClientRect(); if (!r.width || !r.height || !ok(c, r)) continue
    const cs = getComputedStyle(c)
    const box = c.matches('dialog, [role=dialog], [role=alertdialog]'), txt = !box && c.matches('input, textarea, select')  // a button's or a link's words are the text items inside it
    out.push({ kind: 'control', key: ROLE(c), name: box ? '' : NAME(c), x: num(r.left), y: num(r.top), w: num(r.width), h: num(r.height), op: opac(c), txt, ...look(cs, 1, {}, c) })
  }
  return out
})()`

/** Run in a page: focus each visible text field in turn and type into it (real key events insert the text); returns how many were typed into. */
const FIELDS = `(() => [...document.querySelectorAll('input, textarea')].filter((i) => {
  const ty = (i.getAttribute('type') || 'text').toLowerCase()
  if (!['text', 'email', 'password', 'search', 'tel', 'url', 'number', ''].includes(ty) || i.disabled || i.readOnly) return false
  for (let a = i; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 1) return false } // an opacity below 1 is a disabled look (a node has no disabled attribute: gap disabled-attribute)
  const r = i.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.left + r.width > 0 && r.left < innerWidth && !(i.getAttribute('aria-hidden') === 'true') && !i.closest('[aria-hidden=true]')
}).map((i) => { i.setAttribute('data-tp', ''); return 1 }).length)()`
const TYPED_PROBE = `(() => {
  const out = []; let n = 0
  const cv = document.createElement('canvas'); cv.width = cv.height = 1
  const cx = cv.getContext('2d', { willReadFrequently: true })
  const rgba = (s) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], Math.round(d[3] / 255 * 100) / 100].join(',') }
  const num = (x) => Math.round(x * 100) / 100
  for (const i of document.querySelectorAll('[data-tp]')) {
    const cs = getComputedStyle(i), r = i.getBoundingClientRect()
    const lab = (i.labels && i.labels[0] && i.labels[0].textContent) || i.getAttribute('aria-label') || i.getAttribute('placeholder') || i.getAttribute('name') || ''
    out.push({ kind: 'value', key: 'field ' + (++n), x: num(r.left), y: num(r.top), w: num(r.width), h: num(r.height), color: rgba(cs.color), size: parseFloat(cs.fontSize), weight: cs.fontWeight, lh: cs.lineHeight === 'normal' ? 'normal' : num(parseFloat(cs.lineHeight)), ls: cs.letterSpacing === 'normal' ? 0 : num(parseFloat(cs.letterSpacing)), family: cs.fontFamily.replace(/["'\\s]/g, '').toLowerCase(), fs: cs.fontStyle, deco: cs.textDecorationLine, tt: cs.textTransform })
  }
  return out
})()`

export type Item = { kind: 'text' | 'placeholder' | 'icon' | 'control' | 'value'; key: string; x: number; y: number; w?: number; h?: number; txt?: boolean; name?: string; color: string; size?: number; weight?: string; lh?: number | string; ls?: number; family?: string; fs?: string; deco?: string; tt?: string; op?: number; sw?: number }
export type Fault = { el: string; prop: string; ours: string; theirs: string }

const rgbaOf = (s: string) => s.split(',').map(Number)
const colourDiffers = (a: string, b: string) => {
  const x = rgbaOf(a), y = rgbaOf(b)
  return Math.abs(x[0] - y[0]) > 1 || Math.abs(x[1] - y[1]) > 1 || Math.abs(x[2] - y[2]) > 1 || Math.abs(x[3] - y[3]) > 0.03
}
const median = (a: number[]) => (a.length ? [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] : 0)
const nameOf = (i: Item) => (i.kind === 'control' ? `control ${i.key} ${JSON.stringify(i.name ?? '')}` : `${i.kind} ${JSON.stringify(i.key)}`)

/** Pair the reference's items with the kit's and say what differs. Texts, placeholders and values pair by kind, key and occurrence in document order. A control pairs by role AND accessible name, the nearest of those (after the pages' offset); one the reference leaves unnamed pairs by role, and its name is not compared (a name only the kit has shows nothing). One left over pairs only with a control of its role in the same place and of the same size, and the two names are then a fault. Nothing else is paired: a control that has no partner is reported as not drawn. An item the reference draws that the kit does not is a fault, and so is a control only the kit has, unless the reference draws that name there (in a role the probe does not read, or as plain words); the kit's other extras are not. Icons are paired by place (the kit draws one path where lucide has several, and Nova's and Rhea's icon sets differ). */
export function diff(ref: Item[], got: Item[]): Fault[] {
  const faults: Fault[] = []
  const groups = new Map<string, Item[]>()
  for (const i of got) if (i.kind !== 'icon' && i.kind !== 'control') groups.set(`${i.kind}|${i.key}`, [...(groups.get(`${i.kind}|${i.key}`) ?? []), i])
  const seen = new Map<string, number>()
  const pairs: [Item, Item][] = []
  const missing: Item[] = []
  for (const r of ref) {
    if (r.kind === 'icon' || r.kind === 'control') continue
    const k = `${r.kind}|${r.key}`
    const n = seen.get(k) ?? 0
    seen.set(k, n + 1)
    const c = groups.get(k)?.[n]
    if (c) pairs.push([r, c])
    else missing.push(r)
  }
  // the common offset of the two pages (padding, centring), from what both draw under one name: the texts, and the controls of one role and name in document order
  const named = new Map<string, Item[]>()
  for (const i of got) if (i.kind === 'control') named.set(`${i.key}|${i.name}`, [...(named.get(`${i.key}|${i.name}`) ?? []), i])
  const both = [...pairs]
  for (const r of ref) if (r.kind === 'control') { const c = named.get(`${r.key}|${r.name}`)?.shift(); if (c) both.push([r, c]) }
  const dx = median(both.map(([r, c]) => c.x - r.x))
  const dy = median(both.map(([r, c]) => c.y - r.y))
  const free = new Set(got.filter((i) => i.kind === 'control'))
  const done = new Set<Item>()
  const far = (r: Item, c: Item) => Math.hypot(c.x - dx - r.x, c.y - dy - r.y)
  /** pair what fits, the closest pair of all first (so one control cannot take another's partner because it came first) */
  const take = (refs: Item[], fits: (r: Item, c: Item) => boolean, paired: (r: Item, c: Item) => void = () => {}) => {
    const all = refs.flatMap((r) => [...free].filter((c) => c.key === r.key && fits(r, c)).map((c) => [r, c, far(r, c)] as const))
    for (const [r, c] of all.sort((p, q) => p[2] - q[2])) if (!done.has(r) && free.has(c)) { done.add(r); free.delete(c); pairs.push([r, c]); paired(r, c) }
  }
  const controls = ref.filter((r) => r.kind === 'control')
  take(controls.filter((r) => r.name !== ''), (r, c) => c.name === r.name)
  take(controls.filter((r) => r.name === ''), () => true)
  take(controls.filter((r) => r.name !== '' && !done.has(r)), (r, c) => far(r, c) <= 4 && Math.abs(c.w! - r.w!) <= 4 && Math.abs(c.h! - r.h!) <= 4, (r, c) => faults.push({ el: nameOf(r), prop: 'name', ours: JSON.stringify(c.name ?? ''), theirs: JSON.stringify(r.name) }))
  missing.push(...controls.filter((r) => !done.has(r)))
  // the reference has that name inside the kit's box (4 px of slack): a role the probe does not read, or a row whose words the kit covers with a transparent button
  const there = (c: Item) => ref.some((r) => (r.name ?? r.key).slice(0, 40) === c.name && r.x >= c.x - dx - 4 && r.x <= c.x - dx + c.w! + 4 && r.y >= c.y - dy - 4 && r.y <= c.y - dy + c.h! + 4)
  for (const c of free) if (!there(c)) faults.push({ el: nameOf(c), prop: 'drawn', ours: 'drawn', theirs: 'missing' })
  // icons: the nearest unused kit icon within 14 px of the reference's place, after the offset
  const used = new Set<Item>()
  for (const r of ref) {
    if (r.kind !== 'icon') continue
    let best = 14, c: Item | undefined
    for (const i of got) if (i.kind === 'icon' && !used.has(i)) { const d = Math.hypot(i.x - dx - r.x, i.y - dy - r.y); if (d < best) { best = d; c = i } }
    if (c) { used.add(c); pairs.push([r, c]) } else missing.push(r)
  }
  for (const r of missing) faults.push({ el: r.kind === 'icon' ? `icon at ${r.x - 0},${r.y - 0} (${r.w}x${r.h})` : nameOf(r), prop: 'drawn', ours: 'missing', theirs: 'drawn' })
  for (const [r, c] of pairs) {
    const el = r.kind === 'icon' ? `icon at ${r.x},${r.y} (${r.w}x${r.h})` : nameOf(r)
    const f = (prop: string, ours: unknown, theirs: unknown) => faults.push({ el, prop, ours: String(ours), theirs: String(theirs) })
    // an icon at opacity .5 and one painted in a colour of alpha .5 draw the same pixels: the colour is read as drawn
    const drawn = (i: Item) => (i.kind === 'icon' ? i.color.split(',').slice(0, 3).concat(String(Math.round(+i.color.split(',')[3] * i.op! * 100) / 100)).join(',') : i.color)
    if ((r.kind !== 'control' || r.txt) && colourDiffers(drawn(r), drawn(c))) f('colour', drawn(c), drawn(r))
    if (r.kind === 'icon') {
      if (Math.abs(r.w! - c.w!) > 0.5 || Math.abs(r.h! - c.h!) > 0.5) f('size', `${c.w}x${c.h}`, `${r.w}x${r.h}`)
      if (r.sw && c.sw && Math.abs(r.sw - c.sw) > 0.15) f('stroke', c.sw, r.sw)
    } else if (r.kind === 'control' && !r.txt) {
      if (Math.abs(r.w! - c.w!) > 1 || Math.abs(r.h! - c.h!) > 1) f('size of box', `${c.w}x${c.h}`, `${r.w}x${r.h}`)
      if (Math.abs(r.op! - c.op!) > 0.03) f('opacity', c.op, r.op)
    } else {
      if (Math.abs(r.size! - c.size!) > 0.05) f('size', c.size, r.size)
      if (String(r.weight) !== String(c.weight)) f('weight', c.weight, r.weight)
      if (typeof r.lh === 'number' && typeof c.lh === 'number' ? Math.abs(r.lh - c.lh) > 0.5 : r.lh !== c.lh) f('line height', c.lh, r.lh)
      if (Math.abs(r.ls! - c.ls!) > 0.05) f('letter spacing', c.ls, r.ls)
      if (r.family !== c.family) f('family', c.family, r.family)
      if (r.fs !== c.fs) f('font style', c.fs, r.fs)
      if (r.deco !== c.deco) f('decoration', c.deco, r.deco)
      if (r.tt !== c.tt) f('text transform', c.tt, r.tt)
      if (r.kind === 'control') {
        if (Math.abs(r.w! - c.w!) > 1 || Math.abs(r.h! - c.h!) > 1) f('size of box', `${c.w}x${c.h}`, `${r.w}x${r.h}`)
        if (Math.abs(r.op! - c.op!) > 0.03) f('opacity', c.op, r.op)
      }
    }
    if (Math.abs(c.x - dx - r.x) > 1 || Math.abs(c.y - dy - r.y) > 1) f('position', `${num(c.x - dx)},${num(c.y - dy)}`, `${r.x},${r.y}`)
  }
  return faults
}
const num = (x: number) => Math.round(x * 100) / 100

/** A known gap: an understood, named difference. It matches a fault on the entry, the element, the property and both values; it fails the test the day nothing matches it any more. */
export type Known = { gap: string; entry: string; el: string; prop: string; ours: string; theirs: string }

export type Kid = [block: string, look: string, set?: Record<string, string | boolean>, props?: Record<string, unknown>]
export type Entry = {
  /** `<block>` or `<block> <what>`: the name of the entry in the table of findings and in `Known` */
  id: string
  /** the reference page (packages/base/gate/reference/<style>/<ref>.html) */
  ref: string | ((style: StyleName) => string)
  /** the reference page built another way (the chat pages take the attachment utilities' css) */
  refPage?: (style: StyleName, ref: string) => Promise<string>
  /** the kit's compiled page, edited (the photo in place of its placeholder address) */
  post?: (html: string) => string
  /** the kit's blocks, in the reference's order: a column with padding 24 and gap 16 (core's page), or inside a `shadcn.form` look `signup` (`wrap: 'form'`) */
  kids?: Kid[] | ((style: StyleName) => Kid[])
  wrap?: 'form'
  root?: { padding?: number; gap?: number; centre?: boolean; align?: 'start' }
  /** or the whole page's html, from the harness */
  html?: (h: Harness) => string
  /** css added to the reference page only (the entry compares a part of it) */
  refCss?: string
  /** css added to the kit's page only (a workaround the pixel specs also use, named where it is used) */
  css?: string | ((style: StyleName) => string)
  /** selectors clicked in order on the kit's page (the reference page is the open markup) */
  click?: string[]
  /** a state read on both pages: the pointer over the first element this selector matches (one selector for both pages: `reference, kit`), or the keyboard focus (Tab) on it; such an entry reads no typed text */
  hover?: string
  focus?: string
  /** texts whose words match this are left out of both pages (the diff marks of a code block: shadcn draws them as `::after`, the kit as a text) */
  ignore?: RegExp
  /** read the texts word by word (a code block draws a line to a node, the reference a whole text to one) */
  words?: boolean
  /** ms to wait after the clicks (a drawer slides for 500 ms)  */
  settle?: number
  /** the widths the entry reads (default both: a state entry reads 1280 only) */
  widths?: readonly number[]
  /** styles the entry applies to (default all three) */
  styles?: StyleName[]
}
export type Harness = ReturnType<typeof harness>

export function harness(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  const insert = (k: Kid, n: number): Node => {
    const r = insertBlock(registry, k[0], k[1], `k${n + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [name, v] of Object.entries(k[2] ?? {})) {
      const s = applySetting(registry, root, name, v)
      assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
      root = s.root
    }
    if (k[3]) root.props = { ...root.props, ...k[3] } as typeof root.props
    return root
  }
  const page = (children: Node[], o: Entry['root'] = {}) => {
    const site = emptySite('Ada', look)
    site.centreMaxWidth = o.centre ?? false
    const root = site.pages[0].root
    root.style = { base: { padding: o.padding ?? 24, gap: o.gap ?? 16, ...(o.align ? { align: o.align } : {}) } }
    root.children = children
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok, c.ok ? '' : JSON.stringify(c))
    return c.html
  }
  const kitPage = (e: Entry) => {
    if (e.html) return e.html({ style, registry, insert, page, kitPage } as Harness)
    const kids = (typeof e.kids === 'function' ? e.kids(style) : (e.kids ?? [])).map(insert)
    if (e.wrap === 'form') {
      const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
      assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
      f.root.style = { base: { gap: 16 } }
      f.root.children = kids
      return page([f.root], { centre: true, ...e.root })
    }
    return page(kids, e.root)
  }
  return { style, registry, insert, page, kitPage }
}

/** The centre of the first element a selector matches that has a box. There must be one: a click or a hover on a closed layer's element goes to the page's corner and tests nothing. */
async function centre(p: Page, sel: string, what: string) {
  const r = await p.eval<{ x: number; y: number } | null>(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].map((n) => n.getBoundingClientRect()).find((r) => r.width && r.height); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null })()`)
  assert.ok(r, `${what}: ${sel} matches no element with a box`)
  return r
}

/** Everything the page shows in one state: the items at each width and scheme, then each text field typed into. */
async function readPage(p: Page, file: string, click: string[] | undefined, e: Entry) {
  const out: Record<string, Item[]> = {}
  for (const width of e.widths ?? WIDTHS) {
    await p.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
    await p.send('Page.navigate', { url: pathToFileURL(file).href })
    for (let i = 0; i < 200 && !(await p.eval<boolean>(`location.href === ${JSON.stringify(pathToFileURL(file).href)} && document.readyState === 'complete'`)); i++) await wait(25)
    await p.eval('document.fonts.ready.then(() => true)')
    await wait(150)
    for (const sel of click ?? []) {
      const r = await centre(p, sel, `${e.id} click`)
      await p.click(r.x, r.y)
      await p.hover(1, 1)
    }
    if (click?.length) await wait(e.settle ?? 300)
    await p.eval(`window.__words = ${!!e.words}`)
    if (e.focus) {
      await centre(p, e.focus, `${e.id} focus`)
      await p.focusVisible(e.focus)
    }
    if (e.hover) {
      const r = await centre(p, e.hover, `${e.id} hover`)
      await p.hover(r.x, r.y)
      await wait(150)
    }
    for (const scheme of SCHEMES) {
      await p.setScheme(scheme)
      await wait(120)
      out[`${width} ${scheme}`] = await p.eval<Item[]>(PROBE)
    }
    // type into every text field, once, and read what is drawn
    const n = e.hover || e.focus ? 0 : await p.eval<number>(FIELDS)
    if (n) {
      for (const i of await p.eval<number[]>(`[...document.querySelectorAll('[data-tp]')].map((_, i) => i)`)) {
        await p.eval(`document.querySelectorAll('[data-tp]')[${i}].focus()`)
        await p.send('Input.insertText', { text: TYPED })
      }
      await p.eval(`document.activeElement && document.activeElement.blur()`)
      for (const scheme of SCHEMES) {
        await p.setScheme(scheme)
        await wait(120)
        out[`${width} ${scheme}`].push(...(await p.eval<Item[]>(TYPED_PROBE)))
      }
    }
  }
  return out
}

/** Inject: no transition and no animation (the end state is read), a still caret. */
const STILL = '<style>*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}</style></head>'
const still = (h: string) => h.replace('</head>', STILL)

/** The measured differences of an entry: `entry, el, prop, ours, theirs` and the cells (`1280 light`, ...) they were seen in. */
export type Found = Known & { cells: string[] }

async function run(p: Page, dir: string, style: StyleName, e: Entry, kit?: string): Promise<Found[]> {
  const rfile = join(dir, 'r.html'), cfile = join(dir, 'c.html')
  const refName = typeof e.ref === 'function' ? e.ref(style) : e.ref
  writeFileSync(rfile, still(await (e.refPage ?? refPage)(style, refName)).replace('</head>', `<style>${e.refCss ?? ''}</style></head>`))
  writeFileSync(cfile, still((e.post ?? ((h: string) => h))(kit ?? harness(style).kitPage(e))).replace('</head>', `<style>${typeof e.css === 'function' ? e.css(style) : (e.css ?? '')}</style></head>`))
  const ref = await readPage(p, rfile, undefined, e)
  const got = await readPage(p, cfile, e.click, e)
  if (process.env.TEXT_DUMP) writeFileSync(join(process.env.TEXT_DUMP, `${style}-${e.id.replace(/\W+/g, '_')}.json`), JSON.stringify({ ref, got }, null, 1))
  const found = new Map<string, Found>()
  for (const cell of Object.keys(ref)) {
    assert.ok(ref[cell].length >= 1, `${e.id}: the reference page shows no text at ${cell}`)
    const keep = (i: Item) => !(e.ignore && i.kind === 'text' && e.ignore.test(i.key))
    for (const f of diff(ref[cell].filter(keep), got[cell].filter(keep))) {
      if (e.words && f.el.startsWith('text ') && f.prop !== 'drawn') f.el = 'text (a word)' // every word of a code block says the same thing
      assert.ok(!(f.prop === 'drawn' && f.el.startsWith('text ')), `${e.id}: the kit's page does not hold the reference's ${f.el} at ${cell}: the entry's composition is not the reference's`)
      const k = `${f.el}|${f.prop}|${f.ours}|${f.theirs}`
      const o = found.get(k) ?? { gap: '', entry: e.id, ...f, cells: [] }
      if (!o.cells.includes(cell)) o.cells.push(cell)
      found.set(k, o)
    }
  }
  return [...found.values()]
}

const fmt = (f: Known) => `${f.entry}: ${f.el} ${f.prop} ${f.ours} for ${f.theirs}`

/** The suite of a style. `known` lists what is understood; with `TEXT_PARITY_OUT=<file>` every finding is also appended there as JSON lines (the table of findings). `only` (env TEXT_ONLY, a regexp on the entry id) runs some entries. */
/** Three changes planted in the kit's page, one of colour, one of size, one of place: the test must find each (it can fail). `entry` is a clean one (no known gap, no fault). */
export const PLANTS: [name: string, css: string, prop: string][] = [
  ['a text colour', 'main p{color:rgb(200,0,0)!important}', 'colour'],
  ['a text size', 'main p{font-size:15px!important}', 'size'],
  ['the place of one element', 'main > div > :last-child{position:relative;left:6px}', 'position'],
]

export function textParity(style: StyleName, entries: Entry[], known: Known[] = [], gaps: Record<string, string> = {}) {
  for (const n of new Set(known.map((k) => k.gap))) if (gaps[n]) test.todo(`gap ${n} (${style}, text parity): ${gaps[n]}`)
  const only = process.env.TEXT_ONLY ? new RegExp(process.env.TEXT_ONLY) : undefined
  const mine = entries.filter((e) => (e.styles ?? ['new-york', 'nova', 'rhea']).includes(style) && (!only || only.test(e.id)))
  const all: Found[] = []
  let page: Page, dir: string
  test(`${style}: Chrome opens`, async () => {
    dir = mkdtempSync(join(tmpdir(), 'culm-text-'))
    page = await openPage('about:blank', 1280, 900)
  })
  for (const e of mine)
    test(`${style} ${e.id}: every text, placeholder, typed value, icon and control has shadcn's look and place (light and dark, 1280 and 390 px)`, { timeout: 300_000 }, async () => {
      const found = await run(page, dir, style, e)
      all.push(...found)
      if (process.env.TEXT_PARITY_OUT) for (const f of found) appendFileSync(process.env.TEXT_PARITY_OUT, JSON.stringify({ style, ...f }) + '\n')
      const unknown = found.filter((f) => !known.some((k) => k.entry === f.entry && k.el === f.el && k.prop === f.prop && k.ours === f.ours && k.theirs === f.theirs))
      assert.deepEqual(unknown.map((f) => `${fmt(f)} [${f.cells.join(', ')}]`), [])
    })
  if (!only)
    test(`${style}: every known gap still occurs (the list only goes down)`, () => {
      for (const k of known.filter((k) => entries.some((e) => e.id === k.entry && (e.styles ?? ['new-york', 'nova', 'rhea']).includes(style))))
        assert.ok(all.some((f) => f.entry === k.entry && f.el === k.el && f.prop === k.prop && f.ours === k.ours && f.theirs === k.theirs), `${k.gap} no longer found: ${fmt(k)}`)
    })
  if (entries.some((e) => e.id === 'label') && (!only || process.env.TEXT_PLANTS === '1') && process.env.TEXT_PLANTS !== '0') // the first file holds the clean `label` entry the plants are made on
    test(`${style}: the test can fail (three planted changes: colour, size, place)`, { timeout: 300_000 }, async () => {
      const label = entries.find((e) => e.id === 'label')!
      assert.deepEqual(await run(page, dir, style, label), [], 'the clean entry has no fault')
      const button = (name: string): Item => ({ kind: 'control', key: 'button', name, x: 0, y: 0, w: 40, h: 20, op: 1, color: '0,0,0,1' })
      assert.deepEqual(diff([], [button('extra')]).map((f) => f.ours), ['drawn'], 'a control only the kit has')
      const words: Item = { kind: 'text', key: 'extra', x: 10, y: 4, color: '0,0,0,1' }
      assert.deepEqual(diff([words], [words, button('extra')]).filter((f) => f.ours === 'drawn'), [], 'the reference has that name at that place')
      for (const [name, css, prop] of PLANTS) {
        const found = await run(page, dir, style, { ...label, css })
        assert.ok(found.some((f) => f.prop === prop), `planted ${name}: no ${prop} fault found (${found.map((f) => f.prop).join(', ')})`)
      }
    })
  test(`${style}: Chrome closes`, async () => {
    await page?.close()
    if (dir) rmSync(dir, { recursive: true, force: true })
  })
  return { run: (e: Entry, kit?: string) => run(page, dir, style, e, kit), get page() { return page }, get dir() { return dir } }
}
