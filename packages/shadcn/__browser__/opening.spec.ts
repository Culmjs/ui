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

// Core beta10's opening transition (a details slides, a dialog layer fades and zooms) and a text control's and a table row's transitions: measured on the rendered boxes of a real Chrome, 131 or later, never on the style text.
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

/** Record `read()` on every frame into window.__s as [ms since the sampler began, value], from now on. Installed before the click, so no frame of the animation is missed. */
const sample = (page: Page, read: string) =>
  page.eval(`(() => { const t0 = performance.now(); window.__s = []; window.__stop = false; const f = () => { window.__s.push([performance.now() - t0, (${read})]); if (!window.__stop) requestAnimationFrame(f) }; f(); return true })()`)
const samples = async (page: Page) => (await page.eval<[number, number][]>('(window.__stop = true, window.__s)')).map(([, v]) => v)
const centre = (page: Page, selector: string) =>
  page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.left + 20, y: b.top + b.height / 2 } })()`)

// shadcn: AccordionContent runs animate-accordion-down and animate-accordion-up, 200 ms. The rendered box of the answer is the details' own: closed it is the summary and the item's padding; open it adds the answer, which slides.
const HEIGHT = `document.querySelector('details').getBoundingClientRect().height`
async function toggle(page: Page, settle: number) {
  await sample(page, HEIGHT)
  const c = await centre(page, 'summary')
  await page.click(c.x, c.y)
  await wait(settle)
  return samples(page)
}
const between = (v: number[], lo: number, hi: number) => v.filter((h) => h > lo + 1 && h < hi - 1)

test('accordion: the answer slides open and closed, 200 ms; at once under reduced motion', { timeout: 120_000 }, async () => {
  await withPage('shadcn.accordion', 'faq', {}, async (page) => {
    const closed = await page.eval<number>(HEIGHT)
    const opening = await toggle(page, 800)
    const full = opening[opening.length - 1]
    assert.ok(full > closed + 10, `open ${full} against closed ${closed}`)
    const mid = between(opening, closed, full)
    assert.ok(mid.length >= 2, `part-way through opening: ${JSON.stringify(opening)}`)
    assert.ok(opening.every((h, i) => i === 0 || h >= opening[i - 1] - 0.5), `opening only grows: ${JSON.stringify(opening)}`)
    const closing = await toggle(page, 800)
    assert.equal(closing[closing.length - 1], closed, 'closed again')
    assert.ok(between(closing, closed, full).length >= 2, `part-way through closing: ${JSON.stringify(closing)}`)
    // reduced motion: the height jumps
    await reduce(page)
    const jump = await toggle(page, 500)
    assert.deepEqual(between(jump, closed, full), [], `reduced motion opens at once: ${JSON.stringify(jump)}`)
    assert.equal(jump[jump.length - 1], full)
  })
})

// shadcn: DialogContent and AlertDialogContent take animate-in / animate-out, fade-in-0 zoom-in-95 (200 ms); the overlay fades. What the eye sees is a node's opacity through its ancestors, so that is what is measured.
const EFFECTIVE = (el: string) => `(() => { let o = 1; for (let e = ${el}; e; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return Math.round(o * 1000) / 1000 })()`
const CONTENT = `document.querySelector('dialog').children[1]`
const OVERLAY = `document.querySelector('dialog').children[0]`
const SHOWN = `document.querySelector('dialog') && getComputedStyle(document.querySelector('dialog')).display !== 'none'`
const centreOf = (page: Page, el: string) =>
  page.eval<{ x: number; y: number }>(`(() => { const b = (${el}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
const CANCEL = `[...document.querySelectorAll('dialog button')].find((b) => b.textContent.trim() === 'Cancel')`

for (const block of ['shadcn.dialog', 'shadcn.alert-dialog'])
  test(`${block}: the content and the overlay fade in on opening and out on closing, 200 ms; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(block, 'default', {}, async (page) => {
      const run = async (settle: number, click: string, read: string) => {
        await sample(page, `${SHOWN} ? [${EFFECTIVE(CONTENT)}, ${EFFECTIVE(OVERLAY)}] : null`)
        const c = await centreOf(page, click)
        await page.click(c.x, c.y)
        await wait(settle)
        const raw = await page.eval<([number, number] | null)[]>('(window.__stop = true, window.__s.map((s) => s[1]))')
        return raw.filter((v): v is [number, number] => !!v).map((v) => v[read === 'content' ? 0 : 1])
      }
      for (const part of ['content', 'overlay']) {
        const opening = await run(800, `document.querySelector('button')`, part)
        assert.ok(opening.length > 3 && opening[opening.length - 1] === 1, `${part} ends opaque: ${JSON.stringify(opening)}`)
        assert.ok(opening.some((o) => o > 0.02 && o < 0.98), `${part} is part-way through opening: ${JSON.stringify(opening)}`)
        const closing = await run(800, CANCEL, part)
        assert.ok(closing.some((o) => o > 0.02 && o < 0.98), `${part} is part-way through closing: ${JSON.stringify(closing)}`)
      }
      await reduce(page)
      const jump = await run(500, `document.querySelector('button')`, 'content')
      assert.ok(jump.length > 0 && jump.every((o) => o === 1), `reduced motion opens at once: ${JSON.stringify(jump)}`)
      const gone = await run(500, CANCEL, 'content')
      assert.ok(gone.every((o) => o === 1), `reduced motion closes at once: ${JSON.stringify(gone)}`)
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

test('input: part-way through gaining focus the ring is between none and whole; at rest it is the shadow alone', { timeout: 120_000 }, async () => {
  await withPage('shadcn.input', 'default', {}, async (page) => {
    // the first shadow of the list: at rest shadow-xs (no spread), focused the 3 px ring
    const FIRST = `(() => { const m = getComputedStyle(document.querySelector('input:not([type=hidden]):not([name=website])')).boxShadow.match(/rgba?\\(([^)]+)\\) (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/); return m ? Number(m[5]) : -1 })()`
    assert.equal(await page.eval<number>(FIRST), 0)
    await sample(page, FIRST)
    await page.eval(`document.querySelector('input:not([type=hidden]):not([name=website])').focus()`)
    await wait(600)
    const spread = await samples(page)
    assert.equal(spread[spread.length - 1], 3, `the ring is 3 px at the end: ${JSON.stringify(spread)}`)
    assert.ok(spread.some((v) => v > 0.2 && v < 2.8), `part-way through gaining focus: ${JSON.stringify(spread)}`)
    // and it leaves the same way
    await sample(page, FIRST)
    await page.eval(`document.querySelector('input:not([type=hidden]):not([name=website])').blur()`)
    await wait(600)
    const out = await samples(page)
    assert.ok(out.some((v) => v > 0.2 && v < 2.8) && out[out.length - 1] === 0, `part-way through losing it: ${JSON.stringify(out)}`)
  }, 800, 600, true)
})
