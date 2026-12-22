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

// Core beta10's opening transition (a details slides, a dialog layer fades) and a text control's and a table row's transitions: measured on the rendered boxes of a real Chrome, 131 or later, never on the style text.
// A part-way value is read at a fixed time, never by catching a frame: one page script starts the change (a DOM click or focus), flushes style, pauses every animation of the page 100 ms into its cycle (the body of `pauseAnimations`, ui-base chrome.ts) and reads once. A machine under heavy load cannot make that miss.
const registry = createRegistry()
registry.use(ui)

async function withPage(block: string, look: string, settings: Record<string, string | number>, run: (page: Page) => Promise<void>, width = 800, height = 600, inForm = false) {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  if (inForm) {
    // a control is refused outside a form
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok, f.ok ? '' : JSON.stringify(f.problems))
    f.root.children = [root]
    root = f.root
  }
  site.pages[0].root.children = [root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-opening-'))
  await writeFile(join(dir, 'page.html'), compiled.html)
  const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, width, height)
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

/**
 * Start a change with `act` (a script: a DOM click or focus) while the page's clock crawls (`Animation.setPlaybackRate` 0.01: 200 ms take 20 s; at 0 Chrome never makes core's ::details-content transition), wait for the transition to exist (`ready`, a script; core's `::details-content` one is made a frame after the click),
 * put every animation of the page `at` ms into its cycle and read `read` once, then let the clock run again. Nothing in it depends on how fast the machine is. `n` is the animations frozen: 0 means nothing animated.
 */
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
/** Let every frozen animation run to its end (the clock is back at full speed), so the next change starts from a settled page. It waits for the end, it does not look for a moment. */
const settle = async (page: Page) => {
  await page.eval(`(() => { for (const a of document.getAnimations()) a.play(); return true })()`)
  for (let i = 0; i < 400 && (await page.eval<number>('document.getAnimations().length')) > 0; i++) await wait(25)
}
/** Start a change with `act` and read at once, no animation frozen: what a page with no transition shows. */
const now = (page: Page, act: string, read: string) => page.eval<any>(`(() => { ${act}; return (${read}) })()`)
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// shadcn: AccordionContent runs animate-accordion-down and animate-accordion-up, 200 ms. The rendered box of the answer is the details' own: closed it is the summary and the item's padding; open it adds the answer, which slides.
const HEIGHT = `document.querySelector('details').getBoundingClientRect().height`
const TOGGLE = `document.querySelector('summary').click()`
// the answer's slide is a transition of core's ::details-content pseudo-element
const SLIDE = `document.getAnimations().some((a) => a.effect.pseudoElement === '::details-content')`

test('accordion: the answer slides open and closed, 200 ms; at once under reduced motion', { timeout: 120_000 }, async () => {
  await withPage('shadcn.accordion', 'faq', {}, async (page) => {
    const closed = await page.eval<number>(HEIGHT)
    const opening = await frozen(page, TOGGLE, HEIGHT, 100, SLIDE)
    assert.ok(opening.n > 0, 'the opening animates')
    await settle(page)
    const full = await page.eval<number>(HEIGHT)
    assert.ok(full > closed + 10, `open ${full} against closed ${closed}`)
    strictly(opening.v, closed, full, 'opening, 100 ms in')
    const closing = await frozen(page, TOGGLE, HEIGHT, 100, SLIDE)
    assert.ok(closing.n > 0, 'the closing animates')
    strictly(closing.v, closed, full, 'closing, 100 ms in')
    await settle(page)
    const back = await page.eval<number>(HEIGHT)
    assert.ok(Math.abs(back - closed) < 0.5, `closed again: ${back} for ${closed}`)
    // reduced motion: the height is the open one at the first read after the click
    await reduce(page)
    const at1 = await now(page, TOGGLE, HEIGHT)
    assert.ok(Math.abs(at1 - full) < 0.5, `reduced motion opens at once: ${at1} for ${full}`)
    await page.eval('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))') // a frame between the two clicks: closing in the frame that opened leaves the old height for one read
    const at2 = await now(page, TOGGLE, HEIGHT)
    assert.ok(Math.abs(at2 - closed) < 0.5, `and closes at once: ${at2} for ${closed}`)
  })
})

// Core 952ca886: the answer is clipped only while the item is closed or sliding; an open item at rest is `overflow: visible`, so a ring or a shadow at the answer's edge is not cut.
const OVERFLOW = `getComputedStyle(document.querySelector('details'), '::details-content').overflow`
// The end state is waited for (up to 10 s), never a moment in the slide.
const reaches = async (page: Page, expr: string, want: string) => {
  for (let i = 0; i < 400 && (await page.eval<string>(expr)) !== want; i++) await wait(25)
  return page.eval<string>(expr)
}
test('accordion: the answer is clipped while closed and sliding, and not once open', { timeout: 120_000 }, async () => {
  await withPage('shadcn.accordion', 'faq', {}, async (page) => {
    await page.eval(HEIGHT) // the first layout of the closed item, as the slide test has it
    await frozen(page, TOGGLE, HEIGHT, 100, SLIDE)
    assert.equal(await page.eval(OVERFLOW), 'clip', 'opening, 100 ms in')
    await settle(page)
    assert.equal(await reaches(page, OVERFLOW, 'visible'), 'visible', 'open at rest')
    await frozen(page, TOGGLE, HEIGHT, 100, SLIDE)
    assert.equal(await page.eval(OVERFLOW), 'clip', 'closing, 100 ms in')
    await settle(page)
    assert.equal(await page.eval(OVERFLOW), 'clip', 'closed again')
  })
})

// shadcn: DialogContent and AlertDialogContent fade and zoom from 95% on opening and to 95% on closing (fade-in-0 zoom-in-95, 200 ms), and the overlay (bg-black/50) fades with them. The kit's dialog IS the content (core beta.10). shadcn's overlay is a div with `bg-black/50` that fades; the kit's is the browser's own `::backdrop`, painted by core's `backdrop` and faded with the dialog's own timing (core `compile/opening.ts:79-90`, `backdropRules` at 952ca886).
// Read in one script: the dialog's opacity, its scale (the transform matrix's a: the dialog has no other transform), the ::backdrop's opacity, and the ::backdrop's colour.
const READ = `(() => { const d = document.querySelector('dialog'); const r = (n) => Math.round(n * 1000) / 1000; return [r(parseFloat(getComputedStyle(d).opacity)), r(new DOMMatrix(getComputedStyle(d).transform).a), r(parseFloat(getComputedStyle(d, '::backdrop').opacity)), getComputedStyle(d, '::backdrop').backgroundColor] })()`
const OPEN = `document.querySelector('button').click()`
const CANCEL = `[...document.querySelectorAll('dialog button')].find((b) => b.textContent.trim() === 'Cancel').click()`
const NAMES = ['panel opacity', 'panel scale', 'backdrop opacity']
const FROM = [0, 0.95, 0] // the closed look: where an opening starts and a closing ends
const HALF = 'rgba(0, 0, 0, 0.5)' // shadcn's bg-black/50

for (const block of ['shadcn.dialog', 'shadcn.alert-dialog'])
  test(`${block}: the panel fades and zooms from 95% and the backdrop fades, on opening and on closing, 200 ms; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(block, 'default', {}, async (page) => {
      // the strictly-between values are the proof that it animates: no `n > 0` (a focus move or a label's transition counts there too)
      const opening = await frozen(page, OPEN, READ)
      opening.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} opening, 100 ms in`))
      assert.equal(opening.v[3], HALF, 'the backdrop is bg-black/50 while it fades in')
      await settle(page)
      assert.deepEqual(await page.eval(READ), [1, 1, 1, HALF], 'open: opaque, full size, the backdrop whole and bg-black/50')
      const closing = await frozen(page, CANCEL, READ)
      closing.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} closing, 100 ms in`))
      assert.equal(closing.v[3], HALF, 'and while it fades out')
      await settle(page)
      assert.equal(await page.eval(`getComputedStyle(document.querySelector('dialog')).display`), 'none', 'closed after the fade')
      await reduce(page)
      assert.deepEqual(await now(page, OPEN, READ), [1, 1, 1, HALF], 'reduced motion opens at once')
      assert.equal(await now(page, CANCEL, `getComputedStyle(document.querySelector('dialog')).display`), 'none', 'and closes at once')
    })
  })

// shadcn: input, textarea and native-select say transition-[color,box-shadow] (150 ms); a table row transition-colors. The transition has to be on the control ELEMENT, not on its label, and cover box-shadow (the ring).
// a form holds a hidden input and a honeypot before its own controls
const PICK = (tag: string) => (tag === 'input' ? `input:not([type=hidden]):not([name=website])` : tag)
const TRANSITION = (el: string) => `(() => { const c = getComputedStyle(${el}); return { property: c.transitionProperty, duration: c.transitionDuration } })()`
const covers = (t: { property: string; duration: string }, prop: string) => /^[1-9]|^0\.[0-9]*[1-9]/.test(t.duration.split(', ')[0]) && t.property.split(', ').some((p) => p === 'all' || p === prop)
for (const [block, look, tag] of [['shadcn.input', 'default', 'input'], ['shadcn.textarea', 'default', 'textarea'], ['shadcn.native-select', 'default', 'select'], ['shadcn.field', 'text', 'input'], ['shadcn.field', 'message', 'textarea'], ['shadcn.form', 'contact', 'input'], ['shadcn.form', 'contact', 'textarea']] as const)
  test(`${block} ${look}: the <${tag}> itself eases its ring and border, 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(block, look, {}, async (page) => {
      const t = await page.eval<{ property: string; duration: string }>(TRANSITION(`document.querySelector('${PICK(tag)}')`))
      assert.ok(covers(t, 'box-shadow') && covers(t, 'border-color'), JSON.stringify(t))
      assert.equal(t.duration.split(', ')[0], '0.15s')
    }, 800, 600, block !== 'shadcn.form')
  })

test('table: a row eases its hover fill, 150 ms', { timeout: 120_000 }, async () => {
  for (const look of ['simple', 'full'])
    await withPage('shadcn.table', look, {}, async (page) => {
      const rows = await page.eval<{ property: string; duration: string }[]>(`[...document.querySelectorAll('tr')].map((r) => ${TRANSITION('r')})`)
      assert.ok(rows.length >= 4)
      for (const t of rows) assert.ok(covers(t, 'background-color') && t.duration.split(', ')[0] === '0.15s', `${look}: ${JSON.stringify(t)}`)
    })
})

test('input: part-way through gaining or losing focus the ring is between none and whole', { timeout: 120_000 }, async () => {
  await withPage('shadcn.input', 'default', {}, async (page) => {
    const INPUT = `document.querySelector('input:not([type=hidden]):not([name=website])')`
    // the first shadow of the list: at rest shadow-xs (no spread), focused the 3 px ring (its colour may be oklab or color-mix text: a palette alpha ref)
    const FIRST = `(() => { const m = getComputedStyle(${INPUT}).boxShadow.match(/(?:rgba?|oklab|oklch|color|color-mix)\\([^)]*\\)+ (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/); return m ? Number(m[4]) : -1 })()`
    assert.equal(await page.eval<number>(FIRST), 0)
    const gaining = await frozen(page, `${INPUT}.focus()`, FIRST, 50)
    // the strictly-between value is the proof that it animates: no `n > 0` (a count of running animations proves nothing about the ring)
    strictly(gaining.v, 0, 3, 'the ring, 50 ms into gaining focus')
    await settle(page)
    assert.equal(await page.eval<number>(FIRST), 3, 'the ring is 3 px when it is whole')
    const losing = await frozen(page, `${INPUT}.blur()`, FIRST, 50)
    strictly(losing.v, 0, 3, 'the ring, 50 ms into losing focus')
  }, 800, 600, true)
})
