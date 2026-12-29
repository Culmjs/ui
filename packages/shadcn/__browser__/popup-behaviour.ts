import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { SETTLE } from './settle.ts'
import { MODULES } from '../src/islands/generated.ts'

/** A page served from a file has no module files: a kit island's own text goes inline, mounting each of its places. The page's policy goes, which allows its own scripts only (islands.spec builds under it). */
export const mounted = (name: string) => (page: string) => {
  const run = MODULES[name]!.replace(/export\{(\w+) as default\};?$/, `for (const e of document.querySelectorAll("[data-i=shadcn-${name}]")) $1(e)`)
  return page.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, '').replace('</body>', () => `<script type="module">${run}</script></body>`)
}

// What a visitor does to a popup (a real mouse and keyboard in a real Chrome): the helpers the behaviour specs of the popup blocks share.
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type Spec = { block: string; look?: string; set?: Record<string, string>; id: string; edit?: (root: Node) => void }
export type Where = { /** the page as it is loaded (a module run in it) */ finish?: (html: string) => string; width?: number; height?: number; align?: 'start' | 'center' | 'end'; top?: number; padding?: number; row?: boolean; html?: (page: string) => string; /** the site's language reads right to left */ rtl?: boolean; /** the blocks stand in a form (a field needs one) */ form?: boolean; /** `centreMaxWidth`, as the site `culm init` makes */ centre?: boolean }

/** A page of the given blocks (each in its own wrapper, ids `b1`, `b2`...) at the given window; `run` gets the open page. */
export async function withBlocks(style: StyleName, specs: Spec[], where: Where, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  if (where.rtl) site.languages = [{ code: 'ar', dir: 'rtl' }]
  if (where.centre) site.centreMaxWidth = true
  const root = site.pages[0].root
  root.style = { base: { padding: [where.top ?? 120, where.padding ?? 24, 24, where.padding ?? 24], align: where.align ?? 'center', gap: 24, ...(where.row ? { direction: 'row' as const, justify: 'between' as const } : {}) } as never }
  root.children = specs.map((s) => {
    const r = insertBlock(registry, s.block, s.look ?? 'default', s.id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let node = r.root as Node
    for (const [k, v] of Object.entries(s.set ?? {})) {
      const a = applySetting(registry, node, k, v)
      assert.ok(a.ok, a.ok ? '' : JSON.stringify(a.problems))
      node = a.root as Node
    }
    s.edit?.(node)
    return node
  })
  if (where.form) root.children = [{ id: 'fm1', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [{ id: 'fw1', kind: 'column', name: 'Wrap', slot: {}, style: { base: { width: 'fill' } }, children: root.children }] } as Node]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-popup-beh-'))
  await writeFile(join(dir, 'page.html'), where.finish?.(compiled.html) ?? (where.html ?? ((h: string) => h))(compiled.html))
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, where.width ?? 900, where.height ?? 700)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}

const q = (s: string) => JSON.stringify(s)
/** Where an element rests: its motion is over first. */
export const rect = async (page: Page, sel: string) => {
  await page.eval(SETTLE)
  return page.eval<{ x: number; y: number; w: number; h: number; r: number; b: number }>(`(() => { const r = document.querySelector(${q(sel)}).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom } })()`)
}
export const centre = async (page: Page, sel: string) => { const r = await rect(page, sel); return { x: r.x + r.w / 2, y: r.y + r.h / 2 } }
export const clickOn = async (page: Page, sel: string) => { const p = await centre(page, sel); await page.click(p.x, p.y) }
export const isOpen = (page: Page, sel: string) => page.eval<boolean>(`document.querySelector(${q(sel)}).matches(':popover-open')`)
export const focusIs = (page: Page, sel: string) => page.eval<boolean>(`document.activeElement === document.querySelector(${q(sel)})`)
export const activeText = (page: Page) => page.eval<string>(`(document.activeElement.textContent || '').trim().slice(0, 40)`)
export const attr = (page: Page, sel: string, name: string) => page.eval<string | null>(`document.querySelector(${q(sel)}).getAttribute(${q(name)})`)
export async function press(page: Page, key: string) {
  const codes: Record<string, number> = { Escape: 27, Enter: 13, ArrowDown: 40, ArrowUp: 38, ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35, Tab: 9, ' ': 32 }
  const code = key === ' ' ? 'Space' : key
  // Enter and Space press a button only when the keydown carries the character, as a real keyboard's does
  const text = key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined
  if (text === undefined) return page.key(key, code, codes[key])
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: codes[key], text })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: codes[key] })
}
/** Wait (up to 2 s) for `fn` to be true: a popover opens a frame after the click. */
export async function until(fn: () => Promise<boolean>, what: string) {
  for (let i = 0; i < 80; i++) { if (await fn()) return; await wait(25) }
  assert.fail(what)
}

/** Mark the first `tag` inside `within` whose text is `words` with data-pick="n" and return its selector (items have no text-matching selector). */
export async function pick(page: Page, within: string, tag: string, words: string, n = 'x'): Promise<string> {
  const ok = await page.eval<boolean>(`(() => { const e = [...document.querySelector(${q(within)}).querySelectorAll(${q(tag)})].find((x) => x.textContent.trim() === ${q(words)}); if (!e) return false; document.querySelectorAll('[data-pick="${n}"]').forEach((x) => x.removeAttribute('data-pick')); e.setAttribute('data-pick', '${n}'); return true })()`)
  assert.ok(ok, `no ${tag} "${words}" in ${within}`)
  return `[data-pick="${n}"]`
}
/** Is the element drawn (its display is not none, and an svg has a box)? */
export const drawn = (page: Page, sel: string) => page.eval<boolean>(`(() => { const e = document.querySelector(${q(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && r.width > 0 })()`)

/** The style's behaviour: Radix (New York) closes a menu on a check or radio item, Base (Nova, Rhea) keeps it open. */
export const closesOnChoice = (style: StyleName) => style === 'new-york'

/** Is the trigger drawn with the style's open fill (`muted`, rgb(245, 245, 245) in the neutral look: core's `expanded` layer)? The scheme is light and the pointer is moved off the trigger first, so neither the dark fill nor a hover fill is counted. */
export const openFilled = async (page: Page, sel: string) => {
  await page.setScheme('light')
  await page.hover(2, 2)
  await wait(120)
  return page.eval<boolean>(`getComputedStyle(document.querySelector(${q(sel)})).backgroundColor === 'rgb(245, 245, 245)'`)
}
