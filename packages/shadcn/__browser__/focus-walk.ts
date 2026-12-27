import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk, type Node } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { everyComposition } from '../__tests__/fixture.ts'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// Every focusable element of every block in every look is focused by keyboard, with no css removing anything.
// shadcn's controls are `outline-none` and show a ring: none may draw the browser's (or core's) outline, and each must still show a mark
// (its pixels change on focus, and so does a border, shadow or fill of it or of a box around it), light and dark.
// A composition (a look with a setting) is walked too when it gives a focusable node a style no earlier one gave it.
// CULM_FOCUS_TSV=<file> writes a row for every element.

/** [what `style block composition element` matches, why the outline stays]. A row that matches must draw it: one of these may never be left with no mark. */
const KEPT: [RegExp, string][] = [
  [/ shadcn\.badge link.* a "/, 'shadcn draws the browser outline on a badge link'],
  [/ shadcn\.(?!(login|signup)-04 .* a "")(breadcrumb|marker|login-0\d|signup-0\d) .* a "(?!Login with|Continue with|Sign up with)/, 'shadcn draws the browser outline on a plain link'],
  [/ shadcn\.sidebar(-\d\d)? .* crumb a /, 'a breadcrumb link: shadcn keeps the browser outline on it, in ring/50'],
  [/^rhea shadcn\.accordion /, 'shadcn draws nothing: kept, a deliberate difference'],
  [/^(nova|rhea) .*(invalid=true .*(input|select|textarea)\[|form with-error input\[email\])/, 'the ring of an invalid control is drawn at rest, so focus changes nothing in shadcn: kept, in the ring colour'],
  [/^new-york shadcn\.input-group (?!.* button)/, 'gap group-focus: New York\'s group draws no ring'],
  [/ shadcn\.menubar .*"(File|Edit|View|Profiles)"/, 'gap menubar-focus-outline: the open fill is no mark to core'],
  [/ shadcn\.slider /, 'gap outline-none: the ring of the browser\'s range thumb cannot be drawn'],
  [/ shadcn\.sonner .*"Undo"/, 'the toast library draws its own ring; no reference page, the kit draws none'],
]

type Row = { at: string; el: string; outline: string; mark: string }

const FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])'
const INIT = `(() => {
  window.W = [...document.querySelectorAll('${FOCUSABLE}')].filter((e) => !e.disabled && !(e.name === 'website' && e.tabIndex === -1)) // the form's honeypot
  W.forEach((e, i) => (e.dataset.walk = i))
  window.shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  // what a popover, a dialog, a closed row, a state or a setting hides is shown, outermost first
  window.reveal = (e) => {
    const up = [e]
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) up.unshift(p)
    for (const p of up) {
      if (p.tagName === 'DETAILS') p.open = true
      if (p.popover) { if (!p.matches(':popover-open')) p.showPopover() }
      else if (p.tagName === 'DIALOG') { if (!p.open) p.showModal() }
      else if (getComputedStyle(p).display === 'none') p.style.setProperty('display', 'flex', 'important')
      if (getComputedStyle(p).visibility === 'hidden') p.style.setProperty('visibility', 'visible', 'important')
    }
    return shown(e)
  }
  // the border, shadow, fill and words of the element, its ::before and ::after and the boxes around it
  window.look = (e) => {
    const out = []
    for (let p = e; p && p !== document.body; p = p.parentElement)
      for (const pseudo of [null, '::before', '::after']) { const s = getComputedStyle(p, pseudo); out.push(s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.backgroundImage, s.textDecorationLine, s.color, s.opacity, s.outlineStyle + s.outlineColor + s.outlineWidth) }
    return out.join('|')
  }
  return W.length
})()`

export function focusWalk(style: StyleName) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const neutral = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!

  const build = (c: Record<string, unknown>): Node => {
    const r = insertBlock(registry, c.block as string, c.look as string, 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [key, value] of Object.entries(c)) {
      if (key === 'block' || key === 'id' || key === 'look') continue
      const s = applySetting(registry, root, key, value as never)
      assert.ok(s.ok, `${c.block} ${key}`)
      root = s.root
    }
    return root
  }
  // the pages to walk: every block in every look, and each composition with a focusable node styled as none before it
  const byBlock = new Map<string, { name: string; root: Node }[]>()
  const seen = new Set<string>()
  const looks = new Set<string>()
  for (const c of everyComposition(plugin)) {
    const root = build(c)
    // what a setting hides is not on the page (a `when` shows what a state hides: that stays)
    const prune = (n: Node) => {
      if (n.children) n.children = n.children.filter((k) => !(k.style?.base?.hidden && !JSON.stringify(k.style).includes('"hidden":false') && !(k.style as { when?: unknown }).when && !JSON.stringify(k).includes('"opens":'))).map((k) => (prune(k), k))
    }
    prune(root)
    // a focusable node's style, with the rings its ancestors draw for it
    const styles: string[] = []
    const visit = (n: Node, above: unknown[]) => {
      if (n.kind === 'button' || n.kind === 'field' || n.kind === 'details' || (n.props as { link?: unknown })?.link) styles.push(JSON.stringify([n.kind, n.style, (n.props as { input?: string })?.input, above]))
      const within = (n.style as { focusWithin?: unknown })?.focusWithin
      n.children?.forEach((k) => visit(k, within ? [...above, within] : above))
    }
    visit(root, [])
    const fresh = styles.filter((s) => !seen.has(s))
    fresh.forEach((s) => seen.add(s))
    const look = `${c.block} ${c.look}`
    if (looks.has(look) && !fresh.length) continue
    looks.add(look)
    const settings = Object.entries(c).filter(([k]) => !['block', 'id', 'look'].includes(k)).map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`)
    const list = byBlock.get(c.block as string) ?? []
    list.push({ name: [c.look, ...settings].join(' '), root })
    byBlock.set(c.block as string, list)
  }

  let page: Page
  let dir = ''
  let n = 0
  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'culm-focus-'))
    page = await openPage('about:blank', 1280, 1600)
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  })
  after(async () => {
    await page?.close()
    await rm(dir, { recursive: true, force: true })
  })

  const media = (scheme: 'light' | 'dark') => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: scheme }] })
  const tab = async () => {
    for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  }
  const active = () => page.eval<number>(`Number(document.activeElement?.dataset.walk ?? -1)`)

  /** The element that has keyboard focus: its outline as computed, and whether it shows a mark without the outline. */
  async function measure(i: number, at: string): Promise<Row> {
    const read = await page.eval<{ el: string; outline: string; browser: boolean; visible: boolean }>(`(() => {
      const e = W[${i}], s = getComputedStyle(e)
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      const name = (e.getAttribute('aria-label') || e.textContent || e.name || '').trim().replace(/\\s+/g, ' ').slice(0, 30)
      const outline = s.outlineStyle === 'none' || parseFloat(s.outlineWidth) === 0 ? 'none' : s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineOffset
      // the browser's own ring, or core's button rule (2px brand, 2px off): any other outline is the block's own focus style
      return { el: (e.closest('nav li') ? 'crumb ' : '') + e.tagName.toLowerCase() + (e.type ? '[' + e.type + ']' : '') + ' "' + name + '"', outline, visible: e.matches(':focus-visible'), browser: outline !== 'none' && (s.outlineStyle === 'auto' || (s.outlineStyle === 'solid' && s.outlineWidth === '2px' && s.outlineOffset === '2px')) }
    })()`)
    assert.ok(read.visible, `${at} ${read.el}: not focus-visible`)
    const marks: string[] = []
    for (const scheme of ['light', 'dark'] as const) {
      await media(scheme)
      const on = await page.eval<{ look: string; x: number; y: number; width: number; height: number }>(`(() => {
        const e = W[${i}]
        document.documentElement.style.caretColor = 'transparent'; e.style.caretColor = 'transparent'
        if (${read.browser}) e.style.setProperty('outline', 'none', 'important')
        // RING_ELSEWHERE is not a mark: the one an ancestor draws has to be there
        if (getComputedStyle(e).boxShadow.includes('rgba(0, 0, 0, 0.004)')) e.style.setProperty('box-shadow', 'none', 'important')
        const r = e.getBoundingClientRect()
        return { look: look(e), x: Math.max(0, r.x + scrollX - 8), y: Math.max(0, r.y + scrollY - 8), width: r.width + 16, height: r.height + 16 }
      })()`)
      const clip = { x: on.x, y: on.y, width: on.width, height: on.height }
      const focused = await page.shot(clip)
      const off = await page.eval<string>(`(() => { W[${i}].blur(); return look(W[${i}]) })()`)
      const blurred = await page.shot(clip)
      if (focused !== blurred && on.look !== off) marks.push(scheme)
      await page.eval(`(() => { W[${i}].style.removeProperty('outline'); W[${i}].style.removeProperty('box-shadow'); reveal(W[${i}]); W[${i}].focus({ focusVisible: true, preventScroll: true }); return true })()`)
    }
    await media('light')
    return { at, el: read.el, outline: read.browser ? read.outline : read.outline === 'none' ? 'none' : `own ${read.outline}`, mark: marks.join('+') || 'NONE' }
  }

  async function walkPage(root: Node, at: string): Promise<{ rows: Row[]; unreached: string[] }> {
    const site = emptySite('Ada', { ...neutral, dark: 'auto' })
    site.centreMaxWidth = true
    // room for what stands outside its block (a carousel's end buttons)
    site.pages[0].root.style = { base: { padding: 96 } }
    let needsForm = false
    let hasForm = false
    walk(root, (node) => { needsForm ||= node.kind === 'field'; hasForm ||= node.kind === 'form' })
    site.pages[0].root.children = [needsForm && !hasForm ? ({ kind: 'form', id: 'fm1', name: 'Form', slot: {}, props: { formId: 'f1' }, children: [root] } as unknown as Node) : root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    const file = join(dir, `${++n}.html`)
    await writeFile(file, compiled.html)
    await page.send('Page.navigate', { url: pathToFileURL(file).href })
    for (let t = 0; t < 200 && !(await page.eval<boolean>(`location.pathname.endsWith('/${n}.html') && document.readyState === 'complete'`).catch(() => false)); t++) await new Promise((r) => setTimeout(r, 25))
    await page.eval('document.fonts.ready.then(() => true)')
    const count = await page.eval<number>(INIT)
    const rows = new Map<number, Row>()
    // Tab first, as a visitor goes
    for (let t = 0; t < count + 3; t++) {
      await tab()
      const i = await active()
      if (i < 0) continue
      if (rows.has(i)) break
      rows.set(i, await measure(i, at))
    }
    // then what is closed or out of the Tab order (a popover, a dialog, a closed row, a roving menu item): opened, and focused as the keyboard would
    const reach = async () => {
      for (let i = 0; i < count; i++) {
        if (rows.has(i)) continue
        if (!(await page.eval<boolean>(`(() => { for (const d of document.querySelectorAll('[popover]:popover-open')) d.hidePopover(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); return reveal(W[${i}]) })()`))) continue
        await tab()
        if (!(await page.eval<boolean>(`(() => { W[${i}].focus({ focusVisible: true }); return document.activeElement === W[${i}] })()`))) continue
        rows.set(i, await measure(i, at))
      }
    }
    await reach()
    const unreached: string[] = []
    for (let i = 0; i < count; i++) if (!rows.has(i)) unreached.push(await page.eval<string>(`W[${i}].tagName + ' ' + (W[${i}].getAttribute('aria-label') || W[${i}].textContent).trim().slice(0, 30)`))
    return { rows: [...rows.values()], unreached }
  }

  for (const [block, pages] of byBlock)
    test(`${style} ${block}: keyboard focus shows shadcn's mark and no outline of the browser's`, { timeout: 600_000 }, async () => {
      const bad: string[] = []
      for (const { name, root } of pages) {
        const { rows, unreached } = await walkPage(root, `${style} ${block} ${name}`)
        if (process.env.CULM_FOCUS_TSV) for (const r of rows) appendFileSync(process.env.CULM_FOCUS_TSV, `${style}\t${block}\t${name}\t${r.el}\t${r.outline}\t${r.mark}\n`)
        if (process.env.CULM_FOCUS_TSV) for (const u of unreached) appendFileSync(process.env.CULM_FOCUS_TSV, `${style}\t${block}\t${name}\t${u}\tUNREACHED\t-\n`)
        for (const u of unreached) bad.push(`${name} ${u}: never focused`)
        for (const r of rows) {
          if (KEPT.some(([m]) => m.test(`${style} ${block} ${name} ${r.el}`))) {
            if (r.outline === 'none') bad.push(`${name} ${r.el}: kept by name, but draws no outline`)
            continue
          }
          if (!/^(none|own )/.test(r.outline)) bad.push(`${name} ${r.el}: outline ${r.outline}`)
          if (r.mark !== 'light+dark') bad.push(`${name} ${r.el}: mark ${r.mark}`)
        }
      }
      assert.deepEqual(bad, [])
    })
}
