import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage, type Page } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'

// The accordion trigger is core beta10's styled summary (Task 1.8): the chevron icon and its turn, the underline of the trigger alone, the ring on keyboard focus. Measured on a real Chrome's rendered boxes and computed styles.
// The turn is read at a fixed time, never by catching a frame: the page's clock crawls, the click is a DOM click, every animation is paused 100 ms into its cycle and read once.
const registry = createRegistry()
registry.use(ui)

async function withPage(settings: Record<string, string>, run: (page: Page) => Promise<void>) {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, 'shadcn.accordion', 'faq', 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  site.pages[0].root.style = { base: { padding: 24 } }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-trigger-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, 800, 600)
  try {
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

const SUMMARY = `document.querySelector('summary')`
const CHEVRON = `${SUMMARY}.querySelector('svg')`
/** The turn of the chevron in degrees, 0 to 360, from its computed matrix. */
const ANGLE = `(() => { const m = new DOMMatrix(getComputedStyle(${CHEVRON}).transform); const a = Math.atan2(m.b, m.a) * 180 / Math.PI; return Math.round((a + 360) % 360 * 100) / 100 })()`
const TOGGLE = `${SUMMARY}.click()`
const TURNING = `document.getAnimations().some((a) => a instanceof CSSTransition && a.transitionProperty === 'transform')`

const frozen = async (page: Page, act: string, read: string, at = 100, ready = 'document.getAnimations().length > 0') => {
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  try {
    await page.eval(`(() => { ${act}; return true })()`)
    for (let i = 0; i < 200 && !(await page.eval<boolean>(`!!(${ready})`)); i++) await wait(25)
    return await page.eval<{ n: number; v: any }>(`(() => { const all = document.getAnimations(); for (const a of all) { a.pause(); a.currentTime = ${at} } return { n: all.length, v: (${read}) } })()`)
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
}
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
const rect = (page: Page, el: string) => page.eval<{ x: number; y: number; w: number; h: number }>(`(() => { const r = (${el}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height } })()`)

test('accordion trigger: the chevron is a 16 px square svg in muted-foreground at the end of the row, not in the question\'s colour', { timeout: 120_000 }, async () => {
  await withPage({}, async (page) => {
    const box = await rect(page, CHEVRON)
    assert.deepEqual([Math.round(box.w * 100) / 100, Math.round(box.h * 100) / 100], [16, 16])
    assert.equal(await page.eval(`${CHEVRON}.tagName.toLowerCase()`), 'svg')
    const colours = await page.eval<{ chevron: string; muted: string; question: string }>(`(() => { const p = document.createElement('div'); p.style.color = 'var(--s-c-shadcn-muted-foreground)'; document.querySelector('.s-site').append(p); const muted = getComputedStyle(p).color; p.remove(); return { chevron: getComputedStyle(${CHEVRON}).color, muted, question: getComputedStyle(${SUMMARY}).color } })()`)
    assert.equal(colours.chevron, colours.muted)
    assert.notEqual(colours.chevron, colours.question)
    const row = await rect(page, SUMMARY)
    assert.ok(Math.abs(box.x + box.w / 2 - (row.x + row.w / 2)) < 0.5, 'the chevron ends the row')
  })
})

// shadcn: [&[data-state=open]>svg]:rotate-180 over transition-transform duration-200
test('accordion trigger: the chevron turns part-way 100 ms after a click, to 180 degrees at the end, and back; at once under reduced motion', { timeout: 120_000 }, async () => {
  await withPage({}, async (page) => {
    assert.equal(await page.eval(ANGLE), 0, 'closed: not turned')
    const opening = await frozen(page, TOGGLE, ANGLE, 100, TURNING)
    assert.ok(opening.n > 0, 'the turn animates')
    assert.ok(opening.v > 5 && opening.v < 175, `opening, 100 ms in: ${opening.v} degrees is not between 0 and 180`)
    await settle(page)
    assert.equal(await page.eval(ANGLE), 180, 'open: turned over')
    const closing = await frozen(page, TOGGLE, ANGLE, 100, TURNING)
    assert.ok(closing.n > 0, 'the return animates')
    assert.ok(closing.v > 5 && closing.v < 175, `closing, 100 ms in: ${closing.v} degrees is not between 180 and 0`)
    await settle(page)
    assert.equal(await page.eval(ANGLE), 0, 'closed again')
    // reduced motion: the first read after the click is the end state, with no transform transition running
    await reduce(page)
    const at1 = await page.eval<{ angle: number; turning: boolean }>(`(() => { ${TOGGLE}; return { angle: ${ANGLE}, turning: ${TURNING} } })()`)
    assert.deepEqual(at1, { angle: 180, turning: false }, 'reduced motion turns at once')
  })
})

// shadcn: hover:underline on the trigger button alone
test('accordion trigger: the pointer on the question underlines the question and not the answer; on the answer nothing is underlined', { timeout: 120_000 }, async () => {
  await withPage({ open: '1' }, async (page) => {
    const line = (el: string) => page.eval<string>(`getComputedStyle(${el}).textDecorationLine`)
    const ANSWER = `document.querySelector('details > p')`
    assert.equal(await line(SUMMARY), 'none', 'at rest')
    const q = await rect(page, SUMMARY)
    await page.hover(q.x, q.y)
    assert.equal(await line(SUMMARY), 'underline', 'the pointer on the question')
    assert.equal(await line(ANSWER), 'none', 'the answer under it')
    const a = await rect(page, ANSWER)
    await page.hover(a.x, a.y)
    assert.equal(await line(SUMMARY), 'none', 'the pointer on the answer leaves the question alone')
    assert.equal(await line(ANSWER), 'none')
  })
})

// shadcn: outline-none focus-visible:ring-[3px] ring-ring/50: a ring for keys, none for a click
test('accordion trigger: Tab draws a 3 px ring on the summary and no outline; a mouse click draws none', { timeout: 120_000 }, async () => {
  await withPage({}, async (page) => {
    const style = () => page.eval<{ shadow: string; outline: string; focus: boolean }>(`(() => { const s = getComputedStyle(${SUMMARY}); return { shadow: s.boxShadow, outline: s.outlineStyle, focus: ${SUMMARY}.matches(':focus-visible') } })()`)
    const ring = await page.eval<string>(`(() => { const p = document.createElement('div'); p.style.boxShadow = '0 0 0 3px color-mix(in oklab,var(--s-c-shadcn-ring) 50%,transparent)'; document.querySelector('.s-site').append(p); const v = getComputedStyle(p).boxShadow; p.remove(); return v })()`)
    assert.match(ring, /3px/)
    assert.deepEqual(await style(), { shadow: 'none', outline: 'none', focus: false }, 'at rest')
    await page.focusVisible('summary')
    assert.deepEqual(await style(), { shadow: ring, outline: 'none', focus: true }, 'after Tab: the ring, and the browser outline gone')
    await page.eval('document.activeElement.blur()')
    const q = await rect(page, SUMMARY)
    await page.click(q.x, q.y)
    const after = await style()
    assert.equal(after.focus, false, 'a mouse click is not focus-visible')
    assert.equal(after.shadow, 'none', 'a mouse click draws no ring')
  })
})
