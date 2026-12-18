import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { buildReference, openPage, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'

// Core beta10's `animate` loops (spin, pulse, shimmer: Task 1.10) as the kit uses them, measured on the rendered boxes of a real Chrome, never on the css text.
// A value is read at a fixed time, never by catching a frame: one page script pauses every animation of the page at `ms` into its cycle and reads once, so a loaded machine cannot make it miss.
const registry = createRegistry()
registry.use(ui)

type Part = { block: string; look: string; set?: Record<string, string> }
async function withPage(parts: Part[], run: (page: Page, stats: { timeline: number | undefined }) => Promise<void>, width = 800) {
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.style = { base: { padding: 24, gap: 16, align: 'start' } }
  site.pages[0].root.children = parts.map((p, i) => {
    const r = insertBlock(registry, p.block, p.look, `b${i + 1}`)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of Object.entries(p.set ?? {})) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
      root = s.root
    }
    return root
  })
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  await inPage(compiled.html, (page) => run(page, { timeline: compiled.stats.scriptBytes.timeline }), width)
}
async function inPage(html: string, run: (page: Page) => Promise<void>, width = 800) {
  const dir = await mkdtemp(join(tmpdir(), 'culm-loops-'))
  await writeFile(join(dir, 'page.html'), html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, width, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
/** Pause every animation of the page `ms` into its cycle (a loop that repeats wraps: 2,000 ms of a 2 s pulse is the start of its next cycle). */
const freeze = (page: Page, ms: number) => page.eval<number>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${ms} } return all.length })()`)
const close = (got: number, want: number, tol: number, what: string) => assert.ok(Math.abs(got - want) <= tol, `${what}: ${got}, wanted ${want} within ${tol}`)

// the visible spinners (the attachment draws a hidden one for each state and orientation)
const SPIN = `[...document.querySelectorAll('svg[aria-label="Loading"]')].filter((s) => s.getClientRects().length)`
const rotate = (page: Page, n: number) => page.eval<string>(`getComputedStyle(${SPIN}[${n}]).rotate`)
/** What a loop is, on the first element of the selector: how many animations it has, whether each is a CSS animation (the Web Animations API of core's script would make plain Animations), and their names. */
const playing = (page: Page, el: string) =>
  page.eval<{ n: number; css: boolean; names: string[]; running: boolean }>(`(() => { const as = (${el}).getAnimations(); return { n: as.length, css: as.every((a) => a instanceof CSSAnimation), names: as.map((a) => a.animationName), running: as.every((a) => a.playState === 'running') } })()`)

const timing = (page: Page, el: string) => page.eval<{ duration: number; easing: string; iterations: string }>(`(() => { const t = (${el}).getAnimations()[0].effect.getTiming(); return { duration: t.duration, easing: t.easing, iterations: String(t.iterations) } })()`)

// spinner: shadcn's animate-spin is a full turn per second, linear, forever
test('shadcn.spinner turns as a CSS animation: a quarter turn at 250 ms, a half at 500, three quarters at 750, and the page carries no motion script', { timeout: 120_000 }, async () => {
  await withPage([{ block: 'shadcn.spinner', look: 'default' }, { block: 'shadcn.spinner', look: 'muted' }, { block: 'shadcn.spinner', look: 'still' }], async (page, stats) => {
    assert.equal(stats.timeline, undefined, 'the motion runtime (core scriptBytes.timeline) is not loaded')
    for (const n of [0, 1]) assert.deepEqual(await playing(page, `${SPIN}[${n}]`), { n: 1, css: true, names: ['s-lp-spin'], running: true }, `spinner ${n}`)
    // one turn per second, linear, forever; left running it goes round again (the iteration counts up)
    assert.deepEqual(await timing(page, `${SPIN}[0]`), { duration: 1000, easing: 'linear', iterations: 'Infinity' })
    await page.eval('document.getAnimations().forEach((a) => a.play())')
    for (let i = 0; i < 100 && (await page.eval<number>(`${SPIN}[0].getAnimations()[0].effect.getComputedTiming().currentIteration`)) < 1; i++) await new Promise((r) => setTimeout(r, 40))
    assert.ok((await page.eval<number>(`${SPIN}[0].getAnimations()[0].effect.getComputedTiming().currentIteration`)) >= 1, 'the spinner went round again')
    assert.equal((await playing(page, `${SPIN}[2]`)).n, 0, 'the still look has no animation')
    await freeze(page, 250)
    for (const n of [0, 1]) close(parseFloat(await rotate(page, n)), 90, 0.5, `spinner ${n} at 250 ms`)
    await freeze(page, 500)
    for (const n of [0, 1]) close(parseFloat(await rotate(page, n)), 180, 0.5, `spinner ${n} at 500 ms`)
    await freeze(page, 750)
    close(parseFloat(await rotate(page, 0)), 270, 0.5, 'spinner at 750 ms')
    assert.equal(await rotate(page, 2), 'none', 'the still look stays at 0 degrees')
  })
})

// skeleton: shadcn's animate-pulse is opacity 1 to .5 and back over 2 s
const SK = `[...document.querySelectorAll('main div')].filter((e) => !e.children.length && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)')`
const opacity = (page: Page, n: number) => page.eval<number>(`parseFloat(getComputedStyle(${SK}[${n}]).opacity)`)
test('shadcn.skeleton pulses as a CSS animation: opacity 1 at 0 ms, .5 at 1,000, 1 at 2,000; the still look stays at 1; no motion script', { timeout: 120_000 }, async () => {
  await withPage([{ block: 'shadcn.skeleton', look: 'line' }, { block: 'shadcn.skeleton', look: 'circle' }, { block: 'shadcn.skeleton', look: 'card' }, { block: 'shadcn.skeleton', look: 'still' }], async (page, stats) => {
    assert.equal(stats.timeline, undefined, 'the motion runtime is not loaded')
    for (const n of [0, 1, 2]) assert.deepEqual(await playing(page, `${SK}[${n}]`), { n: 1, css: true, names: ['s-lp-pulse'], running: true }, `skeleton ${n}`)
    assert.deepEqual(await timing(page, `${SK}[0]`), { duration: 2000, easing: 'linear', iterations: 'Infinity' }, 'one 2 s cycle, forever (the curve is on the keyframes: below)')
    assert.equal((await playing(page, `${SK}[3]`)).n, 0, 'the still look has no animation')
    for (const [ms, want] of [[0, 1], [1000, 0.5], [2000, 1]] as const) {
      await freeze(page, ms)
      for (const n of [0, 1, 2]) close(await opacity(page, n), want, 0.02, `skeleton ${n} at ${ms} ms`)
    }
    // the curve is Tailwind's cubic-bezier(.4, 0, .6, 1) (core's sine ease), not a straight line: a quarter in (500 ms) it is half way, at 250 ms it is still near the start
    await freeze(page, 500)
    close(await opacity(page, 0), 0.75, 0.02, 'skeleton at 500 ms')
    await freeze(page, 250)
    const q = await opacity(page, 0)
    assert.ok(q > 0.5 && q < 1 && Math.abs(q - 0.875) > 0.01, `a quarter of the pulse is eased: ${q}`)
    await freeze(page, 1000)
    close(await opacity(page, 3), 1, 0, 'the still skeleton')
  })
})

// attachment: the title shimmers while uploading and processing; the uploading icon spins
const TITLE = (t: string) => `[...document.querySelectorAll('span')].find((e) => e.textContent === ${JSON.stringify(t)} && !e.children.length)`
const CARDS: Part[] = [
  { block: 'shadcn.attachment', look: 'default', set: { state: 'uploading', title: 'a-long-title-for-the-upload.zip', description: 'Uploading · 64%' } },
  { block: 'shadcn.attachment', look: 'default', set: { state: 'processing', title: 'a-long-title-for-processing.pdf', description: 'Processing' } },
  { block: 'shadcn.attachment', look: 'default', set: { state: 'idle', title: 'a-long-title-for-nothing.txt', description: 'Ready to upload' } },
]
const SHOT = async (page: Page, title: string) => {
  const r = await page.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const b = (${TITLE(title)}).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`)
  return page.shot({ x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.w), height: Math.ceil(r.h) })
}
test('shadcn.attachment: the title of an uploading and a processing card shimmers (a running CSS animation whose painted letters change), an idle title does not; the uploading icon spins', { timeout: 120_000 }, async () => {
  await withPage(CARDS, async (page, stats) => {
    assert.equal(stats.timeline, undefined, 'the motion runtime is not loaded')
    const titles = ['a-long-title-for-the-upload.zip', 'a-long-title-for-processing.pdf']
    for (const t of titles) assert.deepEqual(await playing(page, TITLE(t)), { n: 1, css: true, names: ['s-lp-shimmer'], running: true }, t)
    assert.equal((await playing(page, TITLE('a-long-title-for-nothing.txt'))).n, 0, 'an idle title does not shimmer')
    // the icon: the card's visible spinner turns; the others are hidden and have no animation
    assert.deepEqual(await page.eval<number[]>(`${SPIN}.map((s) => s.getAnimations().length)`), [1])
    assert.equal(await page.eval<number>(`[...document.querySelectorAll('svg[aria-label="Loading"]')].reduce((n, s) => n + s.getAnimations().length, 0)`), 1, 'the hidden spinners have none')
    for (const t of titles) {
      const painted: string[] = []
      const position: string[] = []
      for (const ms of [0, 500, 1000, 1500]) {
        await freeze(page, ms)
        position.push(await page.eval<string>(`getComputedStyle(${TITLE(t)}).backgroundPosition`))
        painted.push(await SHOT(page, t))
      }
      assert.deepEqual(position, ['100% 0px', '75% 0px', '50% 0px', '25% 0px'], `${t}: the highlight sweeps`)
      assert.ok(new Set(painted).size >= 3, `${t}: the letters are painted differently at 0, 500, 1000 and 1500 ms (${new Set(painted).size} distinct)`)
    }
    await freeze(page, 0)
    const idle0 = await SHOT(page, 'a-long-title-for-nothing.txt')
    await freeze(page, 1000)
    assert.equal(await SHOT(page, 'a-long-title-for-nothing.txt'), idle0, 'an idle title is painted the same at every time')
    await freeze(page, 250)
    close(parseFloat(await rotate(page, 0)), 90, 0.5, 'the uploading icon at 250 ms')
    await freeze(page, 500)
    close(parseFloat(await rotate(page, 0)), 180, 0.5, 'the uploading icon at 500 ms')
  }, 390)
})

// reduced motion: core writes every loop inside `@media (prefers-reduced-motion: no-preference)` (compile/styles.ts:1557-1566, the shimmer's rule 1567-1568 too), so a visitor who asks for less motion gets the block still:
// no spin, no pulse, no sweep, and the title keeps its plain colour. shadcn's `animate-spin` and `animate-pulse` have no motion-reduce variant and keep running (gap loops-reduced-motion); its `shimmer` stops (`@media (prefers-reduced-motion: reduce)`).
test('with prefers-reduced-motion: reduce core stops the spinner, the skeleton and the title shimmer, and draws them still', { timeout: 120_000 }, async () => {
  await withPage([{ block: 'shadcn.spinner', look: 'default' }, { block: 'shadcn.skeleton', look: 'line' }, ...CARDS.slice(0, 1)], async (page) => {
    await reduce(page)
    assert.equal(await page.eval<number>('document.getAnimations().length'), 0, 'nothing animates')
    assert.equal(await rotate(page, 0), 'none')
    assert.equal(await opacity(page, 0), 1)
    const title = await page.eval<{ img: string; clip: string }>(`(() => { const cs = getComputedStyle(${TITLE('a-long-title-for-the-upload.zip')}); return { img: cs.backgroundImage, clip: cs.webkitTextFillColor } })()`)
    assert.equal(title.img, 'none', 'no gradient is painted')
    assert.notEqual(title.clip, 'rgba(0, 0, 0, 0)', 'the letters keep their colour')
  }, 390)
})
const REF = new URL('../../base/gate/reference/shadcn/', import.meta.url)
test('shadcn keeps its spin and its pulse running under prefers-reduced-motion: reduce (Tailwind animate-spin and animate-pulse have no motion-reduce variant), which core stops: gap loops-reduced-motion', { timeout: 120_000 }, async () => {
  const theme = readFileSync(new URL('theme.css', REF), 'utf8')
  for (const [file, name] of [['spinner', 'spin'], ['skeleton', 'pulse']]) {
    await inPage(await buildReference(readFileSync(new URL(`${file}.html`, REF), 'utf8'), theme), async (page) => {
      await page.eval('document.fonts.ready.then(() => true)')
      assert.ok((await page.eval<number>('document.getAnimations().length')) > 0, `shadcn's ${name} plays`)
      await reduce(page)
      assert.ok((await page.eval<number>('document.getAnimations().filter((a) => a.playState === "running").length')) > 0, `shadcn's ${name} still plays under reduced motion`)
    })
  }
})
test.todo('gap loops-reduced-motion: under prefers-reduced-motion: reduce core draws the spinner, the skeleton and the uploading icon still (every `animate` loop is written inside a no-preference query: compile/styles.ts:1557-1566), where shadcn\'s `animate-spin` and `animate-pulse` keep running (they have no `motion-reduce:` variant; the same classes in shadcn\'s own blocks do not either). Culm is the quieter of the two. The shimmer matches: shadcn\'s `shimmer` utility stops under reduced motion (animation: none, background-image: none, text fill currentColor), as core\'s does')
