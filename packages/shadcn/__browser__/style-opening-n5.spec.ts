import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

// The browser side of the motion of trace, questionnaire and code-block in Nova and Rhea (style-opening.spec.ts holds the accordion's and the text controls'; the helpers below are its own), measured on the rendered boxes of a real Chrome.
// A part-way value is read at a fixed time (the page's clock crawls, every animation is paused 100 ms into its cycle), never by catching a frame, as opening.spec.ts does.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function withPage(style: StyleName, block: string, look: string, run: (page: Page) => Promise<void>, inForm = false) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = true
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  if (inForm) {
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    f.root.children = [root]
    root = f.root
  }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-style-opening-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, 800, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    // the edge fade of a scroller (core's `edgeFade`) is two scroll-timeline animations that never end: leave them out of every wait
    await page.eval(`(() => { window.A = () => document.getAnimations().filter((a) => !/^s-ef-/.test(a.animationName || '')); return true })()`)
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
/** Start a change with `act` while the page's clock crawls, wait for `ready`, put every animation `at` ms into its cycle and read `read` once (the way opening.spec.ts does). */
const frozen = async (page: Page, act: string, read: string, at = 100, ready = 'A().length > 0') => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await page.eval(`(() => { ${act}; return true })()`)
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`!!(${ready})`)); i++) await wait(25)
    return await page.eval<{ n: number; v: any }>(`(() => { const all = A(); for (const a of all) { a.pause(); a.currentTime = ${at} } return { n: all.length, v: (${read}) } })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of A()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('A().length')) > 0; i++) await wait(25)
}
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// ---------- the trace's collapsible row: the chevron turns 90 degrees (150 ms, Tailwind's curve), the detail fades in (200 ms), the trigger's colour eases (150 ms) ----------
const CHEVRON = `[...document.querySelectorAll('*')].find((e) => getComputedStyle(e).transitionProperty.includes('transform'))`
const TURN = `(() => { const m = new DOMMatrix(getComputedStyle(${CHEVRON}).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} trace: the chevron turns to 90 degrees in 150 ms (Tailwind's curve) and is part-way at 75 ms; the row's colour eases in 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.trace', 'collapsible', async (page) => {
      const t = await page.eval<{ d: string; f: string; head: string; headMs: string }>(`(() => { const c = getComputedStyle(${CHEVRON}); const h = getComputedStyle(document.querySelector('button').parentElement); return { d: c.transitionDuration, f: c.transitionTimingFunction, head: h.transitionProperty, headMs: h.transitionDuration } })()`)
      assert.equal(t.d, '0.15s')
      assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)', "Tailwind's default curve")
      assert.ok(t.head.split(', ').includes('color') || t.head === 'all', t.head)
      assert.equal(t.headMs, '0.15s')
      assert.ok((await page.eval<number>(TURN)) < 0.5, 'closed: the chevron points right')
      const turning = await frozen(page, `document.querySelector('button').click()`, TURN, 75)
      strictly(turning.v, 0, 90, 'the chevron, 75 ms into opening')
      await settle(page)
      assert.ok(Math.abs((await page.eval<number>(TURN)) - 90) < 0.5, 'open: the chevron points down')
      await page.eval(`(() => { window.__chevron = ${CHEVRON}; return true })()`) // reduced motion removes the transition, which is how CHEVRON finds it
      await reduce(page)
      await page.eval(`(() => { document.querySelector('button').click(); return true })()`)
      assert.ok((await page.eval<number>(`(() => { const m = new DOMMatrix(getComputedStyle(window.__chevron).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`)) < 0.5, 'reduced motion closes at once')
    })
  })
for (const style of ['nova', 'rhea'] as const)
  test(`${style} trace: the detail is part-way faded in 100 ms into opening, over 200 ms (ease-out: core has no other curve in a motion step)`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.trace', 'collapsible', async (page) => {
      const fade = `(() => { const a = A().find((x) => x.animationName); return a ? { ms: a.effect.getTiming().duration, o: Number(getComputedStyle(a.effect.target).opacity), f: getComputedStyle(a.effect.target).animationTimingFunction } : null })()`
      const opening = await frozen(page, `document.querySelector('button').click()`, fade, 100, `A().some((x) => x.animationName)`)
      assert.ok(opening.v, 'the detail animates')
      assert.equal(opening.v.ms, 200)
      strictly(opening.v.o, 0, 1, 'the detail, 100 ms into opening')
      // core's motion step takes linear, ease-out or expo-out only, and writes ease-out as the quadratic-out bezier; shadcn's `transition-[height]` runs on Tailwind's default cubic-bezier(0.4,0,0.2,1) (gap trace-content-slide): the curve drawn is asserted, not shadcn's
      assert.equal(opening.v.f, 'cubic-bezier(0.333333, 0.666667, 0.666667, 1)')
      assert.ok(Math.abs(opening.v.o - 0.75) < 0.03, `quadratic-out is 0.75 at half the time, got ${opening.v.o}`)
    })
  })

// ---------- the questionnaire's choice: its fill eases in 150 ms on hover and a pick eases its checked layer ----------
for (const style of ['nova', 'rhea'] as const)
  test(`${style} questionnaire: a hovered choice's fill eases in 150 ms (ease), part-way at 75 ms; a pick fades its checked layer in`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.questionnaire', 'steps', async (page) => {
      // light: in Nova's dark scheme the hover fill is the resting fill (`dark:bg-input/20` wins over `hover:bg-muted/50`), so there is nothing to ease
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
      const BTN = `document.querySelector('button[data-s-on="click:set:q1:delegation"]')`
      const ROW = `${BTN}.parentElement`
      const t = await page.eval<{ p: string; d: string; f: string }>(`(() => { const c = getComputedStyle(${ROW}); return { p: c.transitionProperty, d: c.transitionDuration, f: c.transitionTimingFunction } })()`)
      assert.ok(t.p.split(', ').includes('background-color'), t.p)
      assert.equal(t.d, '0.15s')
      assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)', "Tailwind's default curve")
      const box = await page.eval<{ x: number; y: number }>(`(() => { const b = ${BTN}.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
      const READ = `getComputedStyle(${ROW}).backgroundColor`
      await page.hover(1, 1)
      await settle(page)
      const start = await page.eval<string>(READ)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      await page.hover(box.x, box.y)
      for (let i = 0; i < 200 && !(await page.eval<boolean>('A().length > 0')); i++) await wait(25)
      const mid = await page.eval<string>(`(() => { for (const a of A()) { a.pause(); a.currentTime = 75 } return ${READ} })()`)
      await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      await settle(page)
      const end = await page.eval<string>(READ)
      assert.notEqual(start, end, 'hover changes the row')
      assert.ok(mid !== start && mid !== end, `75 ms in the row is ${mid}, between ${start} and ${end}`)
      // a pick eases over 150 ms: the checked layer (fill, border, filled indicator) fades in
      const layer = `${ROW}.firstElementChild`
      // only the opacity eases: with the fill and border already in the layer the colours part way are shadcn's (easing them too flashes the border dark).
      const l = await page.eval<{ o: string; p: string; d: string; f: string; w: string }>(`(() => { const c = getComputedStyle(${layer}); return { o: c.opacity, p: c.transitionProperty, d: c.transitionDuration, f: c.transitionTimingFunction, w: c.borderTopWidth } })()`)
      assert.deepEqual(l, { o: '0', p: 'opacity', d: '0.15s', f: 'cubic-bezier(0.4, 0, 0.2, 1)', w: '1px' })
      // the filled disc is in the indicator, above the layer, and never eases: shadcn's flips at once
      const disc = `${ROW}.children[1]`
      const DISC = `(() => { let o = 1; const d = ${disc}.firstElementChild; for (let e = d; e && e !== ${ROW}; e = e.parentElement) o *= +getComputedStyle(e).opacity; return { o, t: getComputedStyle(${disc}).transitionDuration, t2: getComputedStyle(d).transitionDuration, bg: getComputedStyle(d).backgroundColor !== 'rgba(0, 0, 0, 0)' } })()`
      assert.deepEqual(await page.eval(DISC), { o: 0, t: '0s', t2: '0s', bg: true })
      await page.hover(1, 1)
      await settle(page)
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      await page.eval(`(() => { ${BTN}.click(); return true })()`)
      for (let i = 0; i < 200 && !(await page.eval<boolean>(`${layer}.getAnimations().length > 0`)); i++) await wait(25)
      const half = +(await page.eval<string>(`(() => { for (const a of ${layer}.getAnimations()) { a.pause(); a.currentTime = 75 } return getComputedStyle(${layer}).opacity })()`))
      assert.ok(half > 0 && half < 1, `75 ms after the pick the checked layer is at ${half}`)
      assert.equal((await page.eval<{ o: number }>(DISC)).o, 1, 'the disc is there at once')
      await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      await page.eval(`(() => { for (const a of ${layer}.getAnimations()) a.finish(); return true })()`)
      assert.equal(await page.eval<string>(`getComputedStyle(${layer}).opacity`), '1')
    })
  })

// ---------- the code-block's copy button: its fill eases in 150 ms on hover ----------
for (const style of ['nova', 'rhea'] as const)
  test(`${style} code-block: the copy button's fill eases in 150 ms (ease) on hover, part-way at 75 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.code-block', 'header', async (page) => {
      const BTN = `document.querySelector('button')`
      const t = await page.eval<{ p: string; d: string; f: string }>(`(() => { const c = getComputedStyle(${BTN}); return { p: c.transitionProperty, d: c.transitionDuration, f: c.transitionTimingFunction } })()`)
      assert.ok(t.p === 'all' || t.p.split(', ').includes('background-color'), t.p)
      assert.equal(t.d, '0.15s')
      assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)', "Tailwind's default curve")
      const box = await page.eval<{ x: number; y: number }>(`(() => { const b = ${BTN}.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
      const READ = `getComputedStyle(${BTN}).backgroundColor`
      await page.hover(1, 1)
      await settle(page)
      const start = await page.eval<string>(READ)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      await page.hover(box.x, box.y)
      for (let i = 0; i < 200 && !(await page.eval<boolean>('A().length > 0')); i++) await wait(25)
      const mid = await page.eval<string>(`(() => { for (const a of A()) { a.pause(); a.currentTime = 75 } return ${READ} })()`)
      await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      await settle(page)
      const end = await page.eval<string>(READ)
      assert.notEqual(start, end, 'hover changes the fill')
      assert.ok(mid !== start && mid !== end, `75 ms in the fill is ${mid}, between ${start} and ${end}`)
    })
  })

// ---------- the code-block's floating actions: hidden at rest, shown by the pointer or by keyboard focus inside the block, eased in 150 ms ----------
for (const style of ['nova', 'rhea'] as const)
  test(`${style} code-block: the floating actions are hidden at rest, shown by hover and by focus inside, and ease in over 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.code-block', 'actions', async (page) => {
      const ACT = `document.getElementById('actions') || document.querySelector('[data-s-on]').querySelector('button').parentElement`
      const op = () => page.eval<number>(`+getComputedStyle(${ACT}).opacity`)
      const t = await page.eval<{ p: string; d: string; f: string }>(`(() => { const c = getComputedStyle(${ACT}); return { p: c.transitionProperty, d: c.transitionDuration, f: c.transitionTimingFunction } })()`)
      assert.ok(t.p.split(', ').includes('opacity'), t.p)
      assert.equal(t.d, '0.15s')
      assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)', "Tailwind's default curve")
      await page.hover(1, 1)
      await settle(page)
      assert.equal(await op(), 0, 'hidden at rest')
      // the button is hidden by opacity only: a keyboard still reaches it, and focus inside shows the actions
      await page.eval(`(() => { ${ACT}.querySelector('button').focus(); return true })()`)
      await settle(page)
      assert.equal(await op(), 1, 'shown while the button has focus')
      await page.eval(`(() => { document.activeElement.blur(); return true })()`)
      await settle(page)
      assert.equal(await op(), 0, 'hidden again when focus leaves')
      const box = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('[data-s-on]').getBoundingClientRect(); return { x: b.left + 20, y: b.top + b.height / 2 } })()`)
      await page.send('Animation.enable')
      await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
      await page.hover(box.x, box.y)
      for (let i = 0; i < 200 && !(await page.eval<boolean>('A().length > 0')); i++) await wait(25)
      const mid = await page.eval<number>(`(() => { for (const a of A()) { a.pause(); a.currentTime = 75 } return +getComputedStyle(${ACT}).opacity })()`)
      await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
      await settle(page)
      assert.equal(await op(), 1, 'shown while the pointer is in the block')
      assert.ok(mid > 0 && mid < 1, `75 ms in the opacity is ${mid}`)
      await page.hover(1, 1)
      await settle(page)
      assert.equal(await op(), 0, 'hidden again when the pointer leaves')
    })
  })

// ---------- the questionnaire's animated look: the new question fades in and rises 8 px over 300 ms (shadcn's `questionnaire-animated`), entry only ----------
for (const style of ['nova', 'rhea'] as const)
  test(`${style} questionnaire: the animated look's new question is part-way faded in and risen at 150 ms of 300; the plain look has none`, { timeout: 120_000 }, async () => {
    const NEXT = `document.querySelector('button[data-s-on="click:step:step:1.1.2.3"]')`
    const read = `(() => { const a = A().find((x) => x.animationName); if (!a) return null; const t = a.effect.target; return { ms: a.effect.getTiming().duration, o: Number(getComputedStyle(t).opacity), y: parseFloat(getComputedStyle(t).translate.split(' ')[1] || '0'), f: getComputedStyle(t).animationTimingFunction, shown: getComputedStyle(t).display !== 'none', title: t.textContent.includes('Which'), prog: (() => { const p = [...document.querySelectorAll('span, p')].find((e) => e.textContent === 'Question 2 of 3'); return { inside: t.contains(p), o: Number(getComputedStyle(p).opacity), ancestors: (() => { let m = 1; for (let e = p.parentElement; e; e = e.parentElement) m *= Number(getComputedStyle(e).opacity); return m })(), y: parseFloat((getComputedStyle(p).translate || '0 0').split(' ')[1] || '0') } })() } })()`
    await withPage(style, 'shadcn.questionnaire', 'animated', async (page) => {
      const r = await frozen(page, `${NEXT}.click()`, read, 150, `A().some((x) => x.animationName)`)
      assert.ok(r.v, 'the new question animates')
      assert.equal(r.v.ms, 300)
      assert.ok(r.v.title, 'the animated node is the second question\'s item')
      // shadcn's docs: "Animate the active item while keeping progress and navigation stationary"
      assert.equal(r.v.prog.inside, false, 'the progress text is outside the moving node')
      assert.equal(r.v.prog.ancestors, 1, 'no ancestor of the progress text is faded at 150 ms')
      assert.equal(r.v.prog.y, 0, 'the progress text is at its place at 150 ms')
      assert.equal(r.v.f, 'cubic-bezier(0.333333, 0.666667, 0.666667, 1)', "core's ease-out, the closest curve (shadcn's animate-in runs on var(--tw-ease, ease), about 0.80 at half time; gap dialog-ease-curve)")
      strictly(r.v.o, 0, 1, 'the new question, 150 ms in')
      strictly(r.v.y, 0, 8, 'the new question, 150 ms in, is still part of the 8 px below its place')
      assert.ok(Math.abs(r.v.y - 2) < 0.3, `quadratic-out leaves a quarter of 8 px at half the time, got ${r.v.y}`)
      assert.ok(Math.abs(r.v.o - 0.75) < 0.03, `quadratic-out is 0.75 at half the time, got ${r.v.o}`)
    })
    await withPage(style, 'shadcn.questionnaire', 'steps', async (page) => {
      await page.eval(`(() => { ${NEXT}.click(); return true })()`)
      await wait(100)
      assert.equal(await page.eval<number>(`A().filter((x) => x.animationName).length`), 0, 'the plain look switches at once')
    })
  })

// ---------- the questionnaire's shared Next and Previous keep keyboard focus across a step, except where they give way (gap questionnaire-step-focus) ----------
for (const style of ['nova', 'rhea'] as const)
  test(`${style} questionnaire: focus stays on Next across the step to question 2, and falls to the page where Next gives way to Submit`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.questionnaire', 'steps', async (page) => {
      const SEL = (a: string) => `document.querySelector('button[data-s-on="click:step:step:${a}"]')`
      const pressed = async (a: string) => {
        await page.eval(`(() => { const b = ${SEL(a)}; b.focus(); b.click(); return true })()`)
        await wait(100)
        return page.eval<string>(`(() => { const e = document.activeElement; return e === ${SEL(a)} ? 'button' : e === document.body ? 'body' : e.tagName })()`)
      }
      assert.equal(await pressed('1.1.2.3'), 'button', 'Next to question 2: focus stays on Next')
      assert.equal(await pressed('-1.1.2.3'), 'body', 'Previous back to question 1: Previous gives way, focus falls to the page')
      await pressed('1.1.2.3')
      assert.equal(await pressed('1.1.2.3'), 'body', 'Next to question 3: Submit takes its place, focus falls to the page')
    })
  })
