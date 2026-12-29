import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage, pauseAnimations, type Page } from '../src/chrome.ts'

/** The spec's pass rule: at most 10 pixels per clip with any channel |Δ| > 2, anti-aliased pixels included. */
export const MAX_OVER = 10
const NOISE = 2
const WIDTHS = [1280, 834, 390]
const SCHEMES = ['light', 'dark'] as const
const PAD = 6 // the focus ring is 3 px and a shadow reaches 3 px; both sides get the same clip
const SETTLE_MS = 400 // shadcn's transition-all lasts 150 ms

export type State = 'rest' | 'hover' | 'focus-visible'
export type Cell = { width: number; scheme: (typeof SCHEMES)[number]; state: State; over: number; corner?: number }
/** A box of a clip, `x0, y0` up to but not `x1, y1`. */
export type Box = [number, number, number, number]

/** Two base64 PNGs drawn on a canvas and compared with getImageData (R2: no PNG decoder, no pixelmatch). A size mismatch counts every pixel. */
export async function compare(page: Page, a: string, b: string, corners: Box[] = []): Promise<{ over: number; total: number; corner?: number }> {
  return page.eval(`(async () => {
    const decode = (b64) => new Promise((res, rej) => {
      const img = new Image()
      img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); res(g.getImageData(0, 0, img.width, img.height)) }
      img.onerror = () => rej(new Error('screenshot did not decode'))
      img.src = 'data:image/png;base64,' + b64
    })
    const [x, y] = await Promise.all([decode(${JSON.stringify(a)}), decode(${JSON.stringify(b)})])
    if (x.width !== y.width || x.height !== y.height) { const n = Math.max(x.width * x.height, y.width * y.height); return { over: n, total: n } }
    let over = 0, corner = 0
    const at = (i) => { const p = i / 4, x0 = p % x.width, y0 = Math.floor(p / x.width); return ${JSON.stringify(corners)}.some(([a0, b0, a1, b1]) => x0 >= a0 && x0 < a1 && y0 >= b0 && y0 < b1) }
    for (let i = 0; i < x.data.length; i += 4)
      if (Math.max(Math.abs(x.data[i] - y.data[i]), Math.abs(x.data[i + 1] - y.data[i + 1]), Math.abs(x.data[i + 2] - y.data[i + 2]), Math.abs(x.data[i + 3] - y.data[i + 3])) > ${NOISE}) at(i) ? corner++ : over++
    return { over, total: x.width * x.height, corner }
  })()`)
}

const DEFAULT_H = 900
// module state, set by each `gate()` call from `opts.height`: two gates must not run at once in one process (node:test runs the cells of a file in sequence, so a file is safe)
let VIEWPORT_H = DEFAULT_H

async function load(page: Page, url: string, width: number, pause?: number) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height: VIEWPORT_H, deviceScaleFactor: 1, mobile: false })
  await page.send('Page.navigate', { url })
  let loaded = false
  for (let i = 0; i < 200 && !loaded; i++) {
    loaded = await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)
    if (!loaded) await new Promise((r) => setTimeout(r, 25))
  }
  // Going on would shoot the page before it (the reference twice, if this one is the Culm page), and two equal shots read 0 px over.
  if (!loaded) throw new Error(`gate: ${url} did not finish loading at ${width} px within 5 s`)
  await page.eval('document.fonts.ready.then(() => true)')
  if (pause !== undefined) await pauseAnimations(page, pause)
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** SETTLE_MS is wall-clock time: on a busy machine a fade can still be running after it. Wait for the page's own clock: two frames, then the end of every finite running animation and transition (one a scroll drives, as an edge fade is, ends only when somebody scrolls). */
const settled = (page: Page) =>
  page.eval(`(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r))
    await frame(); await frame()
    await Promise.all(document.getAnimations().filter((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {})))
    await frame()
    return true
  })()`)

/** One page's shots of `selector`, every scheme and state, at the width in force. */
async function shoot(page: Page, selector: string, states: State[], width: number, focus = selector, hoverOn = selector, edge = false) {
  const out = new Map<string, string>()
  for (const scheme of SCHEMES) {
    await page.setScheme(scheme)
    for (const state of states) {
      // blur alone leaves the Tab key's starting point where it was: the second scheme's focus-visible would walk on from there
      // the body takes no focus behind an open modal (it is inert), so what has the focus is blurred first
      await page.eval('(() => { document.activeElement?.blur(); const b = document.body; b.tabIndex = -1; b.focus({ preventScroll: true }); b.blur(); b.removeAttribute("tabindex") })()')
      await page.hover(1, 1)
      if (state === 'focus-visible') await page.focusVisible(focus)
      const r = await page.eval<{ x: number; y: number; w: number; h: number }>(
        `(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`,
      )
      // A clip outside the viewport shoots blank on both pages and two blank clips read 0 (and a hover there misses): refuse it.
      // `edge`: the element is flush with the viewport (a bottom sheet): the padding stops at the edge, on both pages alike
      if (!edge && (Math.ceil(r.y + r.h) + PAD > VIEWPORT_H || Math.ceil(r.x + r.w) + PAD > width))
        throw new Error(`gate: ${selector} (${scheme}, ${state}, ${width} px) ends at ${Math.ceil(r.x + r.w) + PAD} x ${Math.ceil(r.y + r.h) + PAD} with its ${PAD} px of padding, outside the ${width} x ${VIEWPORT_H} viewport: the shot would be blank`)
      if (state === 'hover') {
        // the pointer goes to `hoverOn` (a part inside the clipped box, as a row's trigger) when it is not the clipped element itself
        const h = hoverOn === selector ? r : await page.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const b = document.querySelector(${JSON.stringify(hoverOn)}).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`)
        await page.hover(h.x + h.w / 2, h.y + h.h / 2)
      }
      await wait(SETTLE_MS)
      await settled(page)
      const x = Math.max(0, Math.floor(r.x) - PAD)
      const y = Math.max(0, Math.floor(r.y) - PAD)
      const right = edge ? Math.min(width, Math.ceil(r.x + r.w) + PAD) : Math.ceil(r.x + r.w) + PAD
      const bottom = edge ? Math.min(VIEWPORT_H, Math.ceil(r.y + r.h) + PAD) : Math.ceil(r.y + r.h) + PAD
      out.set(`${scheme}|${state}`, await page.shot({ x, y, width: right - x, height: bottom - y }))
    }
  }
  return out
}

/**
 * Two self-contained HTML pages, the element `selector` on each, every width x scheme x state: the pixels over the noise floor per cell.
 * Light and dark are prefers-color-scheme emulation at deviceScaleFactor 1.
 */
export async function gate(opts: {
  reference: string
  culm: string
  selector: string
  states: State[]
  /** Opt in: freeze every animation `pause` ms into its cycle on both pages before each shot (0 is the first frame). Without it nothing is frozen. */
  pause?: number
  /** Opt in: selectors clicked in order with a real mouse click on the Culm page only, after each load and before each shot: how an open state is reached (the reference page is the static open markup). */
  click?: string[]
  /** Opt in: the selector the focus-visible state tabs to, when the element that takes focus is not the clipped one (a trigger button or a `summary` inside the item that is shot). Default: `selector`. */
  focus?: string
  /** Opt in: the element is flush with an edge of the viewport (a bottom sheet), so the clip's padding stops at the edge instead of the gate refusing a clip that leaves the viewport. */
  edge?: boolean
  /** Opt in: ms to wait after the clicks, for an open state that slides for longer than 400 ms (a drawer's 500 ms): the box is read at the end of the slide. */
  settle?: number
  /** Opt in: the widths to run, of 1280, 834 and 390 (default all three). A part wider than the phone (the navigation menu's 396 px panel) has no cell there: the clip would leave the viewport. */
  widths?: number[]
  /** Opt in: the selector the hover state moves the pointer to, when the clipped element is wider than the part that answers a hover (a row whose trigger is `w-fit`). Default: `selector`. */
  hover?: string
  /** Opt in: the viewport's height (default 900), for a cell that sits lower on a page of tall cells. */
  height?: number
  /** Opt in: the selector on the reference page when its element is not the Culm page's own (a screen's provider is a button there and a link here). */
  referenceSelector?: string
  /** Opt in: boxes of the clip whose differing pixels are counted apart, as `corner`, not as `over`: how a corner is pinned by its place. */
  corners?: Box[]
}): Promise<Cell[]> {
  VIEWPORT_H = opts.height ?? DEFAULT_H
  const dir = await mkdtemp(join(tmpdir(), 'culm-gate-'))
  await writeFile(join(dir, 'reference.html'), opts.reference)
  await writeFile(join(dir, 'culm.html'), opts.culm)
  const url = (f: string) => pathToFileURL(join(dir, f)).href
  const page = await openPage('about:blank', WIDTHS[0], VIEWPORT_H)
  try {
    const shots: { width: number; ref: Map<string, string>; culm: Map<string, string> }[] = []
    for (const width of opts.widths ?? WIDTHS) {
      await load(page, url('reference.html'), width, opts.pause)
      const ref = await shoot(page, opts.referenceSelector ?? opts.selector, opts.states, width, opts.referenceSelector ?? opts.focus, opts.referenceSelector ?? opts.hover, opts.edge)
      await load(page, url('culm.html'), width, opts.pause)
      for (const s of opts.click ?? []) {
        const r = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await page.click(r.x, r.y)
      }
      // An open state that slides (a details with core's opening transition) has the clip's box read mid-slide otherwise: the shot's size is the box's size at that moment.
      if (opts.click?.length) await wait(opts.settle ?? SETTLE_MS)
      shots.push({ width, ref, culm: await shoot(page, opts.selector, opts.states, width, opts.focus, opts.hover, opts.edge) })
    }
    await load(page, 'about:blank', WIDTHS[0])
    const cells: Cell[] = []
    for (const { width, ref, culm } of shots)
      for (const scheme of SCHEMES)
        for (const state of opts.states) {
          const k = `${scheme}|${state}`
          const { over, corner } = await compare(page, ref.get(k)!, culm.get(k)!, opts.corners)
          cells.push({ width, scheme, state, over, ...(corner && { corner }) })
          // CULM_DUMP=<dir> keeps each cell's two shots: how a cell over the limit is looked at
          if (process.env.CULM_DUMP) {
            await mkdir(process.env.CULM_DUMP, { recursive: true })
            for (const [side, m] of [['ref', ref], ['culm', culm]] as const) await writeFile(join(process.env.CULM_DUMP, `${width}-${scheme}-${state}-${side}.png`), Buffer.from(m.get(k)!, 'base64'))
          }
        }
    return cells
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
