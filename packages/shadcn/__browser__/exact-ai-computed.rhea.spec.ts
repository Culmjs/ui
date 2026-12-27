import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { buildReference, openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { CELLS } from './ai-cells.ts'

// What the pixels cannot name: for every cell of exact-ai.rhea.spec.ts, the computed colour, size, weight and line height of every visible text, and the position and size of every icon, read from the reference's element and the kit's, in both schemes at 1280 and 390 px.
// A text is told by its words (in order); a text the element clips (an ellipsis) is measured by the element's box, and the width of a text that wraps to 4 px (a paragraph break is a newline in shadcn and a <br> here); colour is read through a canvas (the reference's oklch and the kit's hex both become rgb); a box is relative to its cell, 0.75 px of tolerance. A hidden label (1 px wide: `sr-only`, an icon-only button's label) is not a visible text.
const REF = new URL('../../base/gate/reference/shadcn-rhea/', import.meta.url)
const SHARED = new URL('../../base/gate/reference/shadcn/', import.meta.url)
type Cell = { name: string; block: string; look: string; settings?: [string, string][]; before?: string[]; click?: string[] }
const row = 'button, a'
const PAGES: Record<string, Cell[]> = {
  'ai-checkpoint': [{ name: 'checkpoint', block: 'shadcn.ai.checkpoint', look: 'checkpoint' }],
  'ai-confirmation': [{ name: 'confirmation', block: 'shadcn.ai.confirmation', look: 'confirmation' }],
  'ai-suggestion': [{ name: 'suggestions', block: 'shadcn.ai.suggestion', look: 'row' }],
  'ai-reasoning': [
    { name: 'thought for 5s, open', block: 'shadcn.ai.reasoning', look: 'thought', click: [row] },
    { name: 'thought with a duration, closed', block: 'shadcn.ai.reasoning', look: 'duration', before: ['main > div > :nth-child(1) button'] },
    { name: 'thinking, open', block: 'shadcn.ai.reasoning', look: 'thinking', before: ['main > div > :nth-child(1) button'] },
  ],
  'ai-tool': [
    { name: 'ran, closed', block: 'shadcn.ai.tool', look: 'ran' },
    { name: 'failed, closed', block: 'shadcn.ai.tool', look: 'failed', settings: [['title', 'Failed to run pnpm dev']] },
    { name: 'running', block: 'shadcn.ai.tool', look: 'running' },
    { name: 'denied', block: 'shadcn.ai.tool', look: 'denied' },
    { name: 'failed, open', block: 'shadcn.ai.tool', look: 'failed', click: [row] },
  ],
  'ai-model-selector': [
    { name: 'form, closed', block: 'shadcn.ai.model-selector', look: 'selector' },
    { name: 'model menu open', block: 'shadcn.ai.model-selector', look: 'selector', click: ['button[commandfor$=modelpanel]'] },
    { name: 'effort menu open', block: 'shadcn.ai.model-selector', look: 'selector', click: ['button[commandfor$=effortpanel]'] },
  ],
  'ai-prompt-input': [
    { name: 'form, closed', block: 'shadcn.ai.prompt-input', look: 'prompt' },
    { name: 'model menu open', block: 'shadcn.ai.prompt-input', look: 'prompt', click: ['button[commandfor$=modelpanel]'] },
    { name: 'effort menu open', block: 'shadcn.ai.prompt-input', look: 'prompt', click: ['button[commandfor$=effortpanel]'] },
  ],
  'ai-file-tree': [
    { name: 'tree, open', block: 'shadcn.ai.file-tree', look: 'open' },
    { name: 'tree, closed', block: 'shadcn.ai.file-tree', look: 'closed' },
  ],
  'ai-sources': [{ name: 'sources, open', block: 'shadcn.ai.sources', look: 'sources', click: [row] }],
}
for (const [page, cells] of Object.entries(CELLS)) PAGES[page] = cells as Cell[]
const MEASURE = (sel: string) => `(() => {
  const cell = document.querySelector(${JSON.stringify(sel)}); const cr = cell.getBoundingClientRect()
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true })
  const rgb = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data] }
  // a text is an element's own words (its text nodes joined: React splits "Failed to run" and the command into two), measured over all of them
  const texts = []
  for (const e of [cell, ...cell.querySelectorAll('*')]) {
    const own = [...e.childNodes].filter((n) => n.nodeType === 3)
    if (!own.some((n) => n.textContent.trim())) continue
    const t = own.map((n) => n.textContent).join('').replace(/\\s+/g, " ").trim()
    const r = document.createRange(); r.setStartBefore(own[0]); r.setEndAfter(own[own.length - 1]); const b = r.getBoundingClientRect()
    const cs = getComputedStyle(e)
    // not visible: no box (display: none, clipped to a pixel: sr-only) or a transparent colour (the transparent button laid over a row)
    const eb = e.getBoundingClientRect()
    if (b.width <= 1.5 || b.height <= 1.5 || eb.width <= 1.5 || eb.height <= 1.5 || cs.visibility === 'hidden' || cs.display === 'none') continue
    const color = rgb(cs.color); if (color[3] === 0) continue
    texts.push({ t, color, opacity: Number(cs.opacity), size: parseFloat(cs.fontSize), weight: cs.fontWeight, line: cs.lineHeight === 'normal' ? 'normal' : parseFloat(cs.lineHeight), x: b.left - cr.left, y: b.top - cr.top, w: Math.min(b.width, eb.width), h: Math.min(b.height, eb.height), clip: b.width > eb.width + 1 })
  }
  // what an svg is drawn in: its stroke, else its text colour (a shape names its stroke itself)
  const paint = (s) => ((c) => (c === 'none' ? getComputedStyle(s).color : c))(getComputedStyle(s).stroke)
  // an inert subtree is not drawn here: shadcn's chat keeps its "scroll to end" button in one, at opacity 0
  const icons = [...cell.querySelectorAll('svg')].filter((s) => s.getClientRects().length && !s.closest('[inert]') && s.getBoundingClientRect().width > 1.5 && rgb(paint(s))[3] !== 0).map((s) => { const b = s.getBoundingClientRect(); return { x: b.left - cr.left, y: b.top - cr.top, w: b.width, h: b.height, color: rgb(paint(s)) } })
  return { texts, icons, box: { w: cr.width, h: cr.height } }
})()`
type M = { texts: { t: string; color: number[]; opacity: number; size: number; weight: string; line: number | string; x: number; y: number; w: number; h: number; clip: boolean }[]; icons: { x: number; y: number; w: number; h: number; color: number[] }[]; box: { w: number; h: number } }

const registry = createRegistry()
const plugin = makePlugin('rhea')
registry.use(plugin)
const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
const culmPage = (cells: Cell[]): string => {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  root.children = cells.map((c, i) => {
    const r = insertBlock(registry, c.block, c.look, `c${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let node = r.root as Node
    for (const [k, v] of c.settings ?? []) {
      const s = applySetting(registry, node, k, v)
      assert.ok(s.ok)
      node = s.root as Node
    }
    return node
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok)
  return compiled.html
}
// shadcn's `tabular-nums` on the duration is the one known difference (gap tabular-nums, proved in exact-ai-proofs.rhea.spec.ts): it is switched off on the reference here so the rest of the row is compared
const NO_MOTION = '<style>*{transition:none!important;caret-color:transparent!important}main *{animation-play-state:paused!important}[data-slot=trace-description]{font-variant-numeric:normal!important}</style>'
const load = async (page: Page, url: string, width: number, scheme: 'light' | 'dark') => {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height: 1400, deviceScaleFactor: 1, mobile: false })
  await page.send('Page.navigate', { url })
  for (let i = 0; i < 200 && !(await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) await new Promise((r) => setTimeout(r, 25))
  await page.setScheme(scheme)
  // the reference page puts the `dark` class on <html> from a media-query change event: let it run before anything is read
  await new Promise((r) => setTimeout(r, 250))
  await page.eval('document.fonts.ready.then(() => true)')
}
const near = (a: number, b: number, tol = 0.75) => Math.abs(a - b) <= tol
const same = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) <= 1)

/** The effort button's two words are two text nodes in shadcn (the muted "Effort" and "Medium", gap 8) and one label in the kit (gap ai-split-text): the reference's pair is one text, at the first word's place, for the comparison. */
const joinEffort = (m: M): M => {
  const med = m.texts.findIndex((t) => t.t === 'Medium')
  const eff = m.texts.findIndex((t) => t.t === 'Effort' && Math.abs(t.y - m.texts[med]?.y) < 2)
  if (med < 0 || eff < 0) return m
  const a = m.texts[eff]
  const b = m.texts[med]
  const merged = { ...b, t: 'Effort Medium', x: a.x, w: b.x + b.w - a.x }
  return { ...m, texts: m.texts.flatMap((t, i) => (i === eff ? [] : i === med ? [merged] : [t])) }
}
/** The chat's line number is a text in the kit and a css counter in shadcn: the kit's is left to the pixels. */
const noLineNumber = (m: M): M => ({ ...m, texts: m.texts.filter((t) => t.t !== '1') })

for (const [pageName, cells] of Object.entries(PAGES)) {
  let refUrl = ''
  let culmUrl = ''
  let dir = ''
  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'culm-ai-computed-'))
    const theme = [readFileSync(new URL('theme.css', REF), 'utf8'), readFileSync(new URL('attachment-utilities.css', SHARED), 'utf8')].join('\n')
    const ref = await buildReference(readFileSync(new URL(`${pageName}.html`, REF), 'utf8'), theme)
    // the chat's reference has what core cannot draw switched off, as in the pixel proofs (gap ai-chat-markdown): the inline code's padding and `list-inside`
    const off = pageName === 'ai-chat' ? '<style>main p code,main li code{padding:0!important}main ul{list-style-position:outside!important;padding-left:20px!important}</style>' : ''
    await writeFile(join(dir, `${pageName}-ref.html`), ref.replace('</head>', `${NO_MOTION}${off}</head>`))
    await writeFile(join(dir, `${pageName}-culm.html`), culmPage(cells).replace('</head>', `${NO_MOTION}</head>`))
    refUrl = pathToFileURL(join(dir, `${pageName}-ref.html`)).href
    culmUrl = pathToFileURL(join(dir, `${pageName}-culm.html`)).href
  })
  test(`${pageName}: the computed text and icons of every cell are shadcn's, in light and dark at 1280 and 390 px`, { timeout: 600_000 }, async () => {
    const page = await openPage('about:blank', 1280, 1400)
    const problems: string[] = []
    try {
      // the terminal's and the stack trace's code is wrapped by shadcn at 390 px and not by the kit (gaps ai-code-wrap, code-block-wrap), and so is the test results' and the subagent's: their boxes are compared at 1280 px only
      for (const width of ['ai-terminal', 'ai-stack-trace', 'ai-test-results', 'ai-subagent'].includes(pageName) ? [1280] : [1280, 390])
        for (const scheme of ['light', 'dark'] as const) {
          await load(page, refUrl, width, scheme)
          const refs: M[] = []
          for (const [i] of cells.entries()) refs.push(((m) => (['ai-model-selector', 'ai-prompt-input'].includes(pageName) ? joinEffort(m) : m))(await page.eval<M>(MEASURE(`main > div > :nth-child(${i + 1})`))))
          for (const [i, c] of cells.entries()) {
            await load(page, culmUrl, width, scheme)
            for (const s of [...(c.before ?? []), ...(c.click ?? []).map((x) => `main > div > :nth-child(${i + 1}) ${x}`)]) {
              const r = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
              await page.click(r.x, r.y)
              await new Promise((res) => setTimeout(res, 450))
            }
            // the pointer that clicked is still over the row: `hover:text-foreground` is not the rest state
            await page.hover(1, 1)
            await new Promise((res) => setTimeout(res, 300))
            const k = ((m) => (pageName === 'ai-chat' ? noLineNumber(m) : m))(await page.eval<M>(MEASURE(`main > div > :nth-child(${i + 1})`)))
            const ref = refs[i]
            const at = `${c.name} ${width} ${scheme}`
            if (ref.texts.length !== k.texts.length) problems.push(`${at}: ${ref.texts.length} texts in shadcn's, ${k.texts.length} in the kit's (${ref.texts.map((t) => t.t).join(' | ')} / ${k.texts.map((t) => t.t).join(' | ')})`)
            else
              for (const [j, t] of ref.texts.entries()) {
                const u = k.texts[j]
                const who = `${at}: "${t.t}"`
                // a paragraph break is a newline in shadcn's pre-wrap text and a <br> here: the words are compared without whitespace, the boxes below say where they sit
                if (t.t.replace(/\s+/g, '') !== u.t.replace(/\s+/g, '')) problems.push(`${who}: words "${u.t}"`)
                if (!same(t.color, u.color)) problems.push(`${who}: colour ${t.color} against ${u.color}`)
                if (!near(t.opacity, u.opacity, 0.01)) problems.push(`${who}: opacity ${t.opacity} against ${u.opacity}`)
                if (t.size !== u.size) problems.push(`${who}: size ${t.size} against ${u.size}`)
                if (t.weight !== u.weight) problems.push(`${who}: weight ${t.weight} against ${u.weight}`)
                if (typeof t.line === 'number' && typeof u.line === 'number' ? !near(t.line, u.line, 0.05) : t.line !== u.line) problems.push(`${who}: line height ${t.line} against ${u.line}`)
                // a text the element clips with an ellipsis has the height of its glyph box in shadcn's span and of the clamp in the kit's: not compared
                for (const key of ['x', 'y', 'w', 'h'] as const) if (!(key === 'h' && (t.clip || u.clip)) && !near(t[key], u[key], key === 'w' ? (t.h > 1.6 * (typeof t.line === 'number' ? t.line : 20) ? 4 : 1.5) : 0.75)) problems.push(`${who}: ${key} ${t[key].toFixed(2)} against ${u[key].toFixed(2)}`)
              }
            if (ref.icons.length !== k.icons.length) problems.push(`${at}: ${ref.icons.length} icons in shadcn's, ${k.icons.length} in the kit's`)
            else
              for (const [j, ic] of ref.icons.entries()) {
                const u = k.icons[j]
                for (const key of ['x', 'y', 'w', 'h'] as const) if (!near(ic[key], u[key])) problems.push(`${at}: icon ${j + 1} ${key} ${ic[key].toFixed(2)} against ${u[key].toFixed(2)}`)
                if (!same(ic.color, u.color)) problems.push(`${at}: icon ${j + 1} colour ${ic.color} against ${u.color}`)
              }
            if (!near(ref.box.h, k.box.h, 1)) problems.push(`${at}: cell height ${ref.box.h} against ${k.box.h}`)
          }
        }
    } finally {
      await page.close()
      await rm(dir, { recursive: true, force: true })
    }
    assert.deepEqual(problems, [])
  })
}


// gap ai-chat-scroller, its gutter: shadcn's thread keeps the room of its scrollbar while nothing overflows (`scrollbar-gutter: stable`) and core has no such declaration, so where scrollbars are always drawn (a Mac with a mouse, Windows) the kit's thread is 11 px wider. The test browser gives scrollbars no room, so this test turns them on; where the browser still draws overlay ones there is nothing to see and the test is skipped.
test("gap ai-chat-scroller: with classic scrollbars shadcn's thread keeps an 11 px gutter and the kit's none", { timeout: 240_000 }, async (t) => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  const dir = await mkdtemp(join(tmpdir(), 'culm-ai-gutter-'))
  process.env.CULM_CHROME_ARGS = '--disable-features=OverlayScrollbar,OverlayScrollbarsMac,FluentOverlayScrollbar'
  let page: Page | undefined
  try {
    page = await openPage('about:blank', 1280, 1400)
    const bar = await page.eval<number>(`(() => { const d = document.body.appendChild(document.createElement('div')); d.style.cssText = 'overflow-y:scroll;width:100px;height:100px'; return d.offsetWidth - d.clientWidth })()`)
    if (bar === 0) return t.skip('this browser draws overlay scrollbars: a gutter takes no room here')
    await writeFile(join(dir, 'ref.html'), await buildReference(readFileSync(new URL('ai-chat.html', REF), 'utf8'), theme))
    await writeFile(join(dir, 'culm.html'), culmPage(PAGES['ai-chat']))
    const threads = async (file: string) => {
      await load(page!, pathToFileURL(join(dir, file)).href, 1280, 'light')
      return page!.eval<[number, string][]>(`[...document.querySelectorAll('main *')].filter((e) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowY) && e.clientHeight > 200).map((e) => [e.offsetWidth - e.clientWidth, getComputedStyle(e).scrollbarWidth])`)
    }
    assert.deepEqual(await threads('ref.html'), [[11, 'thin']])
    assert.deepEqual(await threads('culm.html'), [[0, 'thin']], 'if the kit keeps a gutter now, close the gap')
  } finally {
    delete process.env.CULM_CHROME_ARGS
    await page?.close()
    await rm(dir, { recursive: true, force: true })
  }
})
