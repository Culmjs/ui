// The AI cells of the docs page that are an arrangement of blocks (scripts/parity-have.mts), each against the captured live preview (packages/base/gate/reference/shadcn-rhea/ai-demo-<name>.html), Rhea, light and dark at 1280, 834 and 390 px.
// The kit's side is the page parity-site.mts builds, with its scheme class on `auto` so that the dark cells are the frame in Dark. Nothing else sees a part gone, moved or added in one of these cells.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildReference, gate, MAX_OVER, openPage, type Page } from '@culmjs/ui-base'
import { HAVE } from '../../../scripts/parity-have.mts'

const ROOT = join(import.meta.dirname, '../../..')
const REF = new URL('../../base/gate/reference/', import.meta.url)
const NO_MOTION = '*{transition:none!important}'
// shadcn wraps its code and a core `pre` does not (gap code-block-wrap): with the wrap left on, these two cells are some 190,000 px over and a pin that size hides anything
const NOWRAP = 'pre,pre code,[data-slot=code-block-content],[data-slot=code-block-code]{white-space:pre!important}'

// Pinned where a named gap stays, as one quiet run measured them (CULM_PINS=1 prints): [light 1280, 834, 390, dark 1280, 834, 390]. No entry: MAX_OVER.
// The 834 cells of the open bodies are higher than the others: the icon shapes (gap ai-icon-set) anti-alias apart there. With every svg hidden the counts are the same as with a fade on load, and with `will-change:opacity` on the body the old counts come back (read 2026-12-27).
const PINS: Record<string, number[]> = {
  queue: [6, 58, 6, 7, 71, 7], // the check marks (gap ai-icon-set)
  plan: [283, 335, 283, 278, 342, 278], // `tabular-nums` on the description (gap tabular-nums)
  terminal: [0, 0, 16, 0, 0, 16], // with the reference's code not wrapped (gap code-block-wrap); the 16 px at 390 is not isolated
  'stack-trace': [402, 438, 232, 399, 438, 229], // the title cut at a word (gap ai-ellipsis); one more than at 16 px from the top: the frame's box draws it at 40, and the old frame with that padding alone counts the same
  'test-results': [351, 353, 441, 352, 356, 445], // with the reference's code not wrapped (gap code-block-wrap); what stays is not isolated here
  subagent: [260, 299, 542, 260, 308, 542], // split text (gap ai-split-text); at 390 also the title's ellipsis (gap ai-ellipsis)
}
// the capture's name, and the docs frames it is drawn in: the demo's own cell and the element page's
const CASES: [string, string[]][] = [
  ['tool-states', ['tool-states']],
  ...['checkpoint', 'plan', 'task', 'queue', 'chain-of-thought', 'terminal', 'stack-trace', 'test-results', 'subagent'].map((n): [string, string[]] => [n, [`${n}-demo`, n]]),
]

let dir = ''
let theme = ''
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-arranged-'))
  execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), join(dir, 'site')], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } })
  theme = ['shadcn-rhea/theme.css', 'shadcn/attachment-utilities.css'].map((f) => readFileSync(new URL(f, REF), 'utf8')).join('\n')
}, { timeout: 600_000 })
after(async () => { if (dir) await rm(dir, { recursive: true, force: true }) })

/** The capture without the `.preview` wrapper (its `p-10` centring box is the docs page's room, not the demo's). Every class of the demo stays: its height, padding and Replay at the foot are the cell's. */
const referenceOf = (name: string, css: string) => {
  const inner = readFileSync(new URL(`shadcn-rhea/ai-demo-${name}.html`, REF), 'utf8').replace(/<!--[\s\S]*?-->\s*/, '').trim()
    .replace(/^<div[^>]*class="preview[^"]*"[^>]*>/, '').replace(/<\/div>$/, '')
  return buildReference(`<main><div class="flex flex-col gap-4 p-4">${inner}</div></main>`, theme).then((html) => html.replace('</head>', `<style>${css}</style></head>`))
}

test('every arranged AI cell has a capture here', () => {
  const arranged = Object.entries(HAVE).filter(([, g]) => g.group === 'column' && g.parts.length > 1 && JSON.stringify(g).includes('"shadcn.ai.')).map(([n]) => n)
  assert.deepEqual(CASES.flatMap(([, frames]) => frames).sort(), arranged.sort())
})

// The gate below crops each cell, so it cannot see where the frame puts it. The capture's `.preview` wrapper says where shadcn does: `justify-center p-10 h-auto`.
test("every arranged AI frame is placed as its capture's preview box places it: 40 px above and below, centred across", { timeout: 300_000 }, async () => {
  const page = await openPage('about:blank', 1280, 2400)
  try {
    for (const [name, frames] of CASES) {
      const wrapper = /class="preview[^"]*"/.exec(readFileSync(new URL(`shadcn-rhea/ai-demo-${name}.html`, REF), 'utf8'))?.[0] ?? ''
      assert.match(wrapper, /justify-center p-10 .* h-auto"$/, `${name}: the capture's box`)
      for (const frame of frames) {
        const url = pathToFileURL(join(dir, 'site/dist/view/rhea', frame, 'index.html')).href
        await page.send('Page.navigate', { url })
        for (let i = 0; i < 200 && !(await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) await new Promise((r) => setTimeout(r, 25))
        const got = await page.eval<number[]>(`(() => { const b = document.querySelector('main>div>*').getBoundingClientRect(); return [b.top, document.querySelector('main>div').getBoundingClientRect().height - b.bottom, (b.left + b.right) / 2 - innerWidth / 2].map(Math.round) })()`)
        assert.ok(Math.abs(got[0] - 40) <= 1 && Math.abs(got[1] - 40) <= 1 && Math.abs(got[2]) <= 1, `${frame}: [above, below, off centre] ${got}`)
      }
    }
  } finally {
    await page.close()
  }
})

for (const [name, frames] of CASES)
  for (const frame of frames)
    test(`${frame}: the docs frame is the captured preview, light and dark`, { timeout: 300_000 }, async () => {
      const reference = await referenceOf(name, NO_MOTION + (name === 'terminal' || name === 'test-results' ? NOWRAP : ''))
      const built = readFileSync(join(dir, 'site/dist/view/rhea', frame, 'index.html'), 'utf8')
      assert.ok(built.includes('class="s-site s-scheme-light'), 'the frame opens light')
      const culm = built.replace('class="s-site s-scheme-light', 'class="s-site s-scheme-auto').replace('</head>', `<style>${NO_MOTION}</style></head>`)
      // tool-states' animations held 1 s in: the running title's shimmer is at the same place on both pages (a scroll-driven edge fade, in other cells, takes no time)
      const cells = await gate({ reference, culm, selector: 'main > div > :nth-child(1)', states: ['rest'], height: 2400, pause: name === 'tool-states' ? 1000 : undefined })
      const got = (['light', 'dark'] as const).flatMap((s) => [1280, 834, 390].map((w) => cells.find((c) => c.width === w && c.scheme === s)!.over))
      if (process.env.CULM_PINS) console.log(`PIN ${frame} [${got.join(', ')}]`)
      else for (const [i, n] of got.entries()) assert.ok(n <= Math.max(MAX_OVER, PINS[name]?.[i] ?? 0), `${frame}, ${i < 3 ? 'light' : 'dark'} ${[1280, 834, 390][i % 3]}: ${n} px over (${Math.max(MAX_OVER, PINS[name]?.[i] ?? 0)} allowed)`)
    })

// gap code-block-wrap, where a reader sees it with a mouse: shadcn wraps its code lines and a core `pre` cannot, so where scrollbars are always drawn the kit's code box has a horizontal bar that shadcn's has not. The bar stays (ruling 2026-12-26): it is the only handle on the cut text for a mouse.
// The test browser gives scrollbars no room, so this test turns them on; where the browser still draws overlay ones there is nothing to see and it is skipped.
test("gap code-block-wrap: with classic scrollbars the kit's code boxes show a horizontal bar where shadcn's wrap", { timeout: 300_000 }, async (t) => {
  process.env.CULM_CHROME_ARGS = '--disable-features=OverlayScrollbar,OverlayScrollbarsMac,FluentOverlayScrollbar'
  let page: Page | undefined
  try {
    page = await openPage('about:blank', 1280, 2400)
    const bar = await page.eval<number>(`(() => { const d = document.body.appendChild(document.createElement('div')); d.style.cssText = 'overflow-y:scroll;width:100px;height:100px'; return d.offsetWidth - d.clientWidth })()`)
    if (bar === 0) return t.skip('this browser draws overlay scrollbars: a bar takes no room here')
    // the height of every horizontal bar drawn in the cell
    const BARS = `[...document.querySelectorAll('main *')].filter((e) => e.checkVisibility() && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth).map((e) => e.offsetHeight - e.clientHeight - parseFloat(getComputedStyle(e).borderTopWidth) - parseFloat(getComputedStyle(e).borderBottomWidth)).filter((h) => h > 0)`
    const got: Record<string, number[][]> = {}
    for (const name of ['test-results', 'terminal']) {
      await writeFile(join(dir, 'ref.html'), await referenceOf(name, NO_MOTION))
      for (const width of [1280, 390]) {
        await page.send('Emulation.setDeviceMetricsOverride', { width, height: 2400, deviceScaleFactor: 1, mobile: false })
        const sides: number[][] = []
        for (const file of [join(dir, 'ref.html'), join(dir, 'site/dist/view/rhea', `${name}-demo`, 'index.html')]) {
          const url = pathToFileURL(file).href
          await page.send('Page.navigate', { url })
          for (let i = 0; i < 200 && !(await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) await new Promise((r) => setTimeout(r, 25))
          await page.eval('document.fonts.ready.then(() => true)')
          sides.push(await page.eval<number[]>(BARS))
        }
        got[`${name} ${width}`] = sides
      }
    }
    // [shadcn's, the kit's]
    assert.deepEqual(got, { 'test-results 1280': [[], [11]], 'test-results 390': [[], [11]], 'terminal 1280': [[], []], 'terminal 390': [[], [11]] }, `the bars drawn are now ${JSON.stringify(got)}: if the kit shows none, close the gap`)
  } finally {
    delete process.env.CULM_CHROME_ARGS
    await page?.close()
  }
})
