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

async function withPage(block: string, look: string, settings: Record<string, string | number>, run: (page: Page) => Promise<void>, width = 800, height = 600) {
  const site = emptySite('Ada', LOOK)
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root = r.root
  for (const [k, v] of Object.entries(settings)) {
    const s = applySetting(registry, root, k, v)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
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
