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

// The AI elements (shadcn.ai.*) in a browser: by mouse and by keyboard, and what moves (the chevron turn, the content's fade, the running title's shimmer, a button's hover ease), part-way, in all three styles.
// A part-way value is read at a fixed time (the page's clock crawls, every animation is paused `at` ms into its cycle), never by catching a frame (style-opening-n5.spec.ts, the same helpers).
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const STYLES = ['new-york', 'nova', 'rhea'] as const

async function withPage(style: StyleName, block: string, look: string, run: (page: Page) => Promise<void>) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.centreMaxWidth = true
  const r = insertBlock(registry, block, look, 'b1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  site.pages[0].root.children = [r.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
  const dir = await mkdtemp(join(tmpdir(), 'culm-ai-'))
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
  for (let i = 0; i < 400 && (await page.eval<number>(`A().filter((a) => a.playState !== 'finished').length`)) > 0; i++) await wait(25)
}
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)
/** A real key press: key down, the character, key up (a button answers Enter on the key, Space on its release). */
const press = async (page: Page, key: 'Enter' | ' ') => {
  const code = key === ' ' ? 'Space' : 'Enter'
  const vk = key === ' ' ? 32 : 13
  const text = key === ' ' ? ' ' : '\r'
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, text })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk })
}
const text = (page: Page) => page.eval<string>('document.body.innerText')
const CHEVRON = `[...document.querySelectorAll('*')].find((e) => getComputedStyle(e).transitionProperty.includes('transform'))`
const TURN = `(() => { const m = new DOMMatrix(getComputedStyle(${CHEVRON}).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`

// block, look, a word only the opened content shows
const ROWS: [string, string, string][] = [
  ['shadcn.ai.reasoning', 'thought', 'The deploy log has three phases'],
  ['shadcn.ai.reasoning', 'duration', 'The deploy log has three phases'],
  ['shadcn.ai.tool', 'ran', 'On branch main'],
  ['shadcn.ai.tool', 'failed', 'command not found'],
  ['shadcn.ai.sources', 'sources', 'create-astro'],
  ['shadcn.ai.task', 'task', 'Searched for generateMetadata'],
  ['shadcn.ai.chain-of-thought', 'collapsed', 'Read the build log for dpl_8Kx2'],
  ['shadcn.ai.terminal', 'runs', 'acme-chat@0.1.0 lint'],
  ['shadcn.ai.stack-trace', 'reset', 'Database reset successful'],
  ['shadcn.ai.test-results', 'closed', 'cart.test.ts'],
  ['shadcn.ai.subagent', 'closed', 'grep -rn cacheKey scripts'],
]
for (const style of STYLES)
  for (const [block, look, word] of ROWS)
    test(`${style} ${block} ${look}: closed as inserted; a click opens it, Enter and Space close and open it from the keyboard, Tab reaches the row`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        assert.ok(!(await text(page)).includes(word), 'closed: the content is not on the page')
        const box = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await page.click(box.x, box.y)
        await settle(page)
        assert.ok((await text(page)).includes(word), 'a click opens it')
        assert.equal(await page.eval<string>(`document.querySelector('button').parentElement.parentElement.dataset.sOn || ''`).catch(() => ''), '')
        await page.focusVisible('button')
        assert.equal(await page.eval<string>('document.activeElement.tagName'), 'BUTTON', 'Tab reaches the row')
        await press(page, 'Enter')
        await settle(page)
        assert.ok(!(await text(page)).includes(word), 'Enter closes it')
        await press(page, ' ')
        await settle(page)
        assert.ok((await text(page)).includes(word), 'Space opens it again')
      })
    })

for (const style of STYLES)
  test(`${style} ai chat exchange: Edit and Retry draw their shapes in the middle of the button, which stay muted under the pointer`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.ai.chat', 'exchange', async (page) => {
      const of = (name: string) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '${name}')`
      for (const name of ['Edit', 'Retry']) {
        const off = await page.eval<number[]>(`(() => { const b = ${of(name)}, r = b.getBoundingClientRect(), g = b.querySelector('svg').getBoundingClientRect(); return [g.x + g.width / 2 - r.x - r.width / 2, g.y + g.height / 2 - r.y - r.height / 2] })()`)
        assert.deepEqual(off.map((n) => Math.abs(n) < 0.5), [true, true], `${name}: ${off}`)
      }
      // gap ai-reset-forced-colors: fails when the shape starts to follow its button's hover
      const stroke = () => page.eval<string>(`(() => { const p = ${of('Retry')}.querySelector('svg path'); return getComputedStyle(p).stroke })()`)
      const rest = await stroke()
      const at = await page.eval<{ x: number; y: number }>(`(() => { const r = ${of('Retry')}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      await page.hover(at.x, at.y)
      await wait(400)
      assert.ok(await page.eval<boolean>(`${of('Retry')}.matches(':hover')`), 'the pointer is on Retry')
      assert.equal(await stroke(), rest)
    })
  })

for (const style of STYLES) {
  test(`${style} ai rows: the chevron turns to 90 degrees in 150 ms on Tailwind's curve (part-way at 75 ms), the content fades in over 200 ms (part-way at 100 ms), reduced motion is at once`, { timeout: 180_000 }, async () => {
    for (const [block, look] of [['shadcn.ai.reasoning', 'thought'], ['shadcn.ai.tool', 'ran'], ['shadcn.ai.sources', 'sources'], ['shadcn.ai.task', 'task'], ['shadcn.ai.terminal', 'runs'], ['shadcn.ai.test-results', 'closed'], ['shadcn.ai.subagent', 'closed']])
      await withPage(style, block, look, async (page) => {
        const t = await page.eval<{ d: string; f: string }>(`(() => { const c = getComputedStyle(${CHEVRON}); return { d: c.transitionDuration, f: c.transitionTimingFunction } })()`)
        assert.equal(t.d, '0.15s', `${block} ${look}`)
        assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)', "Tailwind's default curve")
        assert.ok((await page.eval<number>(TURN)) < 0.5, 'closed: the chevron points right')
        const turning = await frozen(page, `document.querySelector('button').click()`, TURN, 75)
        strictly(turning.v, 0, 90, `${block} ${look}: the chevron, 75 ms into opening`)
        await settle(page)
        const fade = `(() => { const a = A().find((x) => x.animationName); return a ? { ms: a.effect.getTiming().duration, o: Number(getComputedStyle(a.effect.target).opacity) } : null })()`
        await page.eval(`(() => { document.querySelector('button').click(); return true })()`) // closed again
        await settle(page)
        const opening = await frozen(page, `document.querySelector('button').click()`, fade, 100, `A().some((x) => x.animationName)`)
        assert.ok(opening.v, 'the content animates')
        assert.equal(opening.v.ms, 200)
        strictly(opening.v.o, 0, 1, `${block} ${look}: the content, 100 ms into opening`)
        await settle(page)
        await page.eval(`(() => { window.__chevron = ${CHEVRON}; return true })()`)
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
        await page.eval(`(() => { document.querySelector('button').click(); return true })()`)
        assert.ok((await page.eval<number>(`(() => { const m = new DOMMatrix(getComputedStyle(window.__chevron).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`)) < 0.5, 'reduced motion closes at once')
      })
  })
  test(`${style} ai running lines: the title shimmers (2 s, linear, forever), is part-way at 1 s, and stops under reduced motion`, { timeout: 120_000 }, async () => {
    for (const [block, look] of [['shadcn.ai.tool', 'running'], ['shadcn.ai.reasoning', 'thinking']])
      await withPage(style, block, look, async (page) => {
        const TITLE = `[...document.querySelectorAll('*')].find((e) => getComputedStyle(e).animationName.includes('shimmer') || getComputedStyle(e).animationName.includes('tw-'))`
        const t = await page.eval<{ n: string; d: string; f: string; i: string }>(`(() => { const c = getComputedStyle(${TITLE}); return { n: c.animationName, d: c.animationDuration, f: c.animationTimingFunction, i: c.animationIterationCount } })()`)
        assert.equal(t.d, '2s', `${block} ${look}`)
        assert.equal(t.f, 'linear')
        assert.equal(t.i, 'infinite')
        const at0 = await frozen(page, '', `getComputedStyle(${TITLE}).backgroundPositionX`, 0)
        const at1 = await frozen(page, '', `getComputedStyle(${TITLE}).backgroundPositionX`, 1000)
        assert.notEqual(at0.v, at1.v, 'the highlight moves along the title')
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
        assert.equal(await page.eval<string>(`(() => { const e = [...document.querySelectorAll('*')].find((x) => /shimmer|tw-/.test(x.className || '') || getComputedStyle(x).backgroundClip === 'text'); return e ? getComputedStyle(e).animationName : 'none' })()`), 'none', 'reduced motion: no shimmer')
      })
  })
  test(`${style} ai buttons: Deny, Approve, Restore and the suggestions are buttons that Tab reaches in order, ease their hover over 150 ms (part-way at 75 ms) and do nothing when pressed`, { timeout: 180_000 }, async () => {
    for (const [block, look, count] of [['shadcn.ai.checkpoint', 'checkpoint', 1], ['shadcn.ai.confirmation', 'confirmation', 2], ['shadcn.ai.suggestion', 'row', 6]] as const)
      await withPage(style, block, look, async (page) => {
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
        assert.equal(await page.eval<number>(`document.querySelectorAll('button').length`), count)
        assert.equal(await page.eval<string>(`[...document.querySelectorAll('button')].map((b) => b.type).join()`), Array(count).fill('button').join())
        const c = await page.eval<{ d: string; f: string }>(`(() => { const s = getComputedStyle(document.querySelector('button')); return { d: s.transitionDuration, f: s.transitionTimingFunction } })()`)
        assert.equal(c.d, '0.15s')
        assert.equal(c.f, 'cubic-bezier(0.4, 0, 0.2, 1)')
        const before = await page.eval<string>('location.href + document.body.innerText.length')
        const order: string[] = []
        for (let i = 0; i < count; i++) {
          await page.key('Tab', 'Tab', 9)
          order.push(await page.eval<string>('document.activeElement.textContent.trim()'))
        }
        assert.equal(new Set(order).size, count, `Tab visits each button once: ${order}`)
        await press(page, 'Enter')
        await press(page, ' ')
        assert.equal(await page.eval<string>('location.href + document.body.innerText.length'), before, 'pressing a button as inserted changes nothing')
        // Tab scrolled the suggestion row to its last button: put the first back in view before the pointer goes to it
        await page.eval(`(() => { document.querySelector('button').parentElement.scrollLeft = 0; return true })()`)
        const box = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        const READ = `getComputedStyle(document.querySelector('button')).backgroundColor`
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
        assert.notEqual(start, end, `${block}: hover changes the button`)
        assert.ok(mid !== start && mid !== end, `${block}: 75 ms in the button is ${mid}, between ${start} and ${end}`)
      })
  })
}

// shadcn.ai.file-tree: a folder is a button that opens on a click, Enter and Space; its chevron turns 90 degrees in 150 ms (shadcn: transition-transform); a file does nothing; the names a screen reader reads are the rows' words.
for (const style of STYLES)
  test(`${style} shadcn.ai.file-tree: closed, a click opens a folder, Enter and Space close and open it, the chevron turns part-way at 75 ms, reduced motion is at once, and the accessibility tree names every row`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.ai.file-tree', 'closed', async (page) => {
      assert.ok(!(await text(page)).includes('layout.tsx'), 'closed: the files are not on the page')
      const t = await page.eval<{ d: string; f: string }>(`(() => { const c = getComputedStyle(${CHEVRON}); return { d: c.transitionDuration, f: c.transitionTimingFunction } })()`)
      assert.equal(t.d, '0.15s')
      assert.equal(t.f, 'cubic-bezier(0.4, 0, 0.2, 1)')
      assert.ok((await page.eval<number>(TURN)) < 0.5, 'closed: the chevron points right')
      const turning = await frozen(page, `document.querySelector('button').click()`, TURN, 75)
      strictly(turning.v, 0, 90, 'the chevron, 75 ms into opening')
      await settle(page)
      assert.ok((await text(page)).includes('layout.tsx'), 'a click opens the folder')
      assert.ok((await page.eval<number>(TURN)) > 89.5, 'open: the chevron points down')
      await page.focusVisible('button')
      assert.equal(await page.eval<string>('document.activeElement.textContent'), 'app', 'Tab reaches the first folder')
      await press(page, 'Enter')
      await settle(page)
      assert.ok(!(await text(page)).includes('layout.tsx'), 'Enter closes it')
      await press(page, ' ')
      await settle(page)
      assert.ok((await text(page)).includes('layout.tsx'), 'Space opens it again')
      // a file does nothing
      const before = await text(page)
      await page.eval(`(() => { [...document.querySelectorAll('button')].find((b) => b.textContent === 'layout.tsx').click(); return true })()`)
      assert.equal(await text(page), before, 'a file does nothing as inserted')
      // every row's icons sit in its middle, whatever the style's row height (only Rhea has a reference page)
      const off = await page.eval<number[]>(`[...document.querySelectorAll('button')].flatMap((b) => { const r = b.getBoundingClientRect(); return r.height ? [...b.querySelectorAll('svg')].map((s) => { const i = s.getBoundingClientRect(); return Math.round((i.top + i.height / 2 - r.top - r.height / 2) * 10) / 10 }) : [] })`)
      assert.ok(off.length >= 6 && off.every((d) => Math.abs(d) <= 0.5), `icons off the row's middle by ${off.join()}`)
      await page.eval(`(() => { window.__chevron = ${CHEVRON}; return true })()`)
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      await page.eval(`(() => { document.querySelector('button').click(); return true })()`)
      assert.ok((await page.eval<number>(`(() => { const m = new DOMMatrix(getComputedStyle(window.__chevron).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`)) < 0.5, 'reduced motion closes at once')
      await page.eval(`(() => { document.querySelector('button').click(); return true })()`)
      await page.send('Accessibility.enable')
      const tree = (await page.send('Accessibility.getFullAXTree')) as { nodes: { role?: { value: string }; name?: { value: string } }[] }
      const names = tree.nodes.filter((n) => n.role?.value === 'button').map((n) => n.name?.value)
      assert.deepEqual(names.slice(0, 3), ['app', 'layout.tsx', 'page.tsx'])
    })
  })

// The composers ring for their text area only, as shadcn: a click on a button in the addon draws no ring, focus in the text area does, in every style.
for (const style of STYLES)
  for (const [block, look, button] of [['shadcn.ai.chat', 'empty', 'Add context'], ['shadcn.ai.prompt-input', 'prompt', 'GPT-5'], ['shadcn.ai.model-selector', 'selector', 'GPT-5']] as const)
    test(`${style} ${block}: the composer rings for the text area, not for a click on a button under it`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        const ringed = () => page.eval<boolean>(`(() => { for (let e = document.querySelector('textarea'); e.tagName !== 'FORM'; e = e.parentElement) if (/0px 0px 0px 3px/.test(getComputedStyle(e).boxShadow)) return true; return false })()`)
        // the chat's frame is taller than the window
        await page.eval(`(() => { document.querySelector('textarea').scrollIntoView({ block: 'center' }); return true })()`)
        const at = await page.eval<{ x: number; y: number }>(`(() => { const b = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === '${button}' || b.textContent.trim() === '${button}').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await page.click(at.x, at.y)
        await wait(300)
        await settle(page)
        assert.equal(await ringed(), false, 'no ring after a click on the button')
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
        await wait(300)
        await click(page, 'textarea')
        await settle(page)
        assert.equal(await ringed(), true, 'ring while the text area has focus')
        // shadcn's text area is `outline-none`: the browser draws no line round the composer, by mouse or by keyboard
        const outline = () => page.eval<string>(`document.activeElement.tagName + ' ' + getComputedStyle(document.activeElement).outlineStyle`)
        assert.equal(await outline(), 'TEXTAREA none', 'mouse')
        await page.eval(`(() => { document.activeElement.blur(); return true })()`)
        await page.focusVisible('textarea')
        await settle(page)
        assert.equal(await outline(), 'TEXTAREA none', 'keyboard')
      })
    })

// shadcn's composers are `text-base md:text-sm`: 16 px up to 767 px wide, 14 from 768 (under 601 core's own floor gives 16 whatever the block says).
for (const style of STYLES)
  for (const [block, look] of [['shadcn.ai.chat', 'empty'], ['shadcn.ai.prompt-input', 'prompt'], ['shadcn.ai.model-selector', 'selector']] as const)
    test(`${style} ${block}: the composer's text is 16 px below 768 px and 14 from there`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        for (const [width, size] of [[700, '16px'], [767, '16px'], [768, '14px']] as const) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 600, deviceScaleFactor: 1, mobile: false })
          await settle(page) // Rhea's text area eases every property, its font size too
          assert.equal(await page.eval<string>(`getComputedStyle(document.querySelector('textarea')).fontSize`), size, `at ${width} px`)
        }
      })
    })

// shadcn.ai.subagent running: the loader turns, and nothing else on the icons moves.
for (const style of STYLES)
  test(`${style} shadcn.ai.subagent running: the loader turns, round and round`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.ai.subagent', 'running', async (page) => {
      // the row's loader and the running line's: each turns the icon's box without end
      const spin = await page.eval<boolean[]>(`document.getAnimations().filter((a) => a.effect.target.querySelector(':scope > svg') && a.effect.getTiming().iterations === Infinity).map((a) => { a.pause(); const at = (t) => { a.currentTime = t; return getComputedStyle(a.effect.target).transform + getComputedStyle(a.effect.target).rotate }; return at(0) !== at(250) })`)
      assert.deepEqual(spin, [true, true])
    })
  })

// shadcn.ai.context and shadcn.ai.inline-citation: the card is an anchored popover that the pointer resting on the button (or focus on it) opens, and that closes when both leave.
for (const style of STYLES)
  for (const [block, look, word] of [['shadcn.ai.context', 'context', 'Reasoning'], ['shadcn.ai.inline-citation', 'citation', 'Linking and Navigating']] as const)
    test(`${style} ${block}: closed as inserted; the pointer on the button opens the card, moving away closes it, Tab to the button opens it, and the names a screen reader reads are the button's words`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        const open = `document.querySelector('[popover]') && document.querySelector('[popover]').matches(':popover-open')`
        assert.ok(!(await page.eval<boolean>(`!!(${open})`)), 'closed as inserted')
        const box = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await page.hover(box.x, box.y)
        for (let i = 0; i < 40 && !(await page.eval<boolean>(`!!(${open})`)); i++) await wait(50)
        assert.ok(await page.eval<boolean>(`!!(${open})`), 'the pointer on the button opens the card')
        assert.ok((await text(page)).includes(word), 'the card holds its words')
        await page.hover(780, 580)
        for (let i = 0; i < 100 && (await page.eval<boolean>(`!!(${open})`)); i++) await wait(50)
        assert.ok(!(await page.eval<boolean>(`!!(${open})`)), 'moving away closes it')
        await page.focusVisible('button')
        for (let i = 0; i < 40 && !(await page.eval<boolean>(`!!(${open})`)); i++) await wait(50)
        assert.ok(await page.eval<boolean>(`!!(${open})`), 'focus on the button opens the card')
        await page.send('Accessibility.enable')
        const tree = (await page.send('Accessibility.getFullAXTree')) as { nodes: { role?: { value: string }; name?: { value: string } }[] }
        const first = tree.nodes.find((n) => n.role?.value === 'button')
        assert.ok(/^(8% context|nextjs\.org)$/.test(first?.name?.value ?? ''), `the button's name is its words: ${first?.name?.value}`)
      })
    })

// shadcn.ai.model-selector and shadcn.ai.prompt-input: two menus in a form. Each button opens its menu (an anchored popover); the arrow keys move between its items, Escape closes it, a click on an item checks it and closes the menu (Radix's radio items); nothing is sent (every button is type button, the form posts nothing).
const openMenu = `(() => { const p = [...document.querySelectorAll('[popover]')].filter((e) => e.matches(':popover-open')); return p.map((e) => e.id) })()`
// the rows that show an indicator (a check, or New York's dot): the item's own words
const checked = `(() => { const p = document.querySelector('[popover]:popover-open'); return p ? [...p.children].filter((r) => [...r.children].some((c) => c.tagName !== 'BUTTON' && c.getBoundingClientRect().width > 0)).map((r) => r.textContent.trim()) : [] })()`
const click = async (page: Page, sel: string) => {
  const b = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
  await page.click(b.x, b.y)
  await wait(150)
}
for (const style of STYLES)
  for (const [block, look] of [['shadcn.ai.model-selector', 'selector'], ['shadcn.ai.prompt-input', 'prompt']] as const)
    test(`${style} ${block}: closed as inserted, each button opens its own menu, the arrow keys and Escape work, a click chooses an item and closes the menu, nothing is posted`, { timeout: 180_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        assert.deepEqual(await page.eval<string[]>(openMenu), [], 'closed as inserted')
        assert.equal(await page.eval<number>(`document.querySelectorAll('button[type=submit]').length`), 0, 'no submit button as inserted')
        await click(page, 'button[commandfor$=modelpanel]')
        assert.equal((await page.eval<string[]>(openMenu)).length, 1, 'the model button opens one menu')
        assert.ok((await text(page)).includes('Claude Haiku 4.5'), 'with its words')
        await page.key('ArrowDown', 'ArrowDown', 40)
        await page.key('ArrowDown', 'ArrowDown', 40)
        assert.ok(await page.eval<boolean>(`!!document.activeElement.closest('[popover]')`), 'the arrow keys move the focus into the menu')
        await page.key('Escape', 'Escape', 27)
        await wait(150)
        assert.deepEqual(await page.eval<string[]>(openMenu), [], 'Escape closes it')
        await click(page, 'button[commandfor$=effortpanel]')
        assert.equal((await page.eval<string[]>(openMenu)).length, 1, 'the effort button opens the other menu')
        assert.ok((await text(page)).includes('High'))
        const before = await page.eval<string[]>(checked)
        await page.eval(`(() => { const b = [...document.querySelectorAll('[popover]:popover-open button')].find((x) => x.textContent.trim() === 'High'); const r = b.getBoundingClientRect(); window.__hi = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; return true })()`)
        const hi = await page.eval<{ x: number; y: number }>('window.__hi')
        await page.click(hi.x, hi.y)
        await wait(250)
        assert.deepEqual(await page.eval<string[]>(openMenu), [], 'a click on an item closes the menu')
        await click(page, 'button[commandfor$=effortpanel]')
        const after = await page.eval<string[]>(checked)
        assert.ok(before.some((t) => t.includes('Medium')) && !before.some((t) => t.includes('High')), `Medium is checked at first: ${before}`)
        assert.ok(after.some((t) => t.includes('High')) && !after.some((t) => t.includes('Medium')), `High is checked after the click: ${after}`)
      })
    })

// shadcn.ai.plan and shadcn.ai.queue: the rows are open as inserted (the demos load open); a click closes them, Enter opens them again.
for (const style of STYLES)
  for (const [block, look, word] of [['shadcn.ai.plan', 'done', 'Rename asChild to render'], ['shadcn.ai.queue', 'completed', 'Add a dark variant to the theme tokens']] as const)
    test(`${style} ${block} ${look}: open as inserted; a click on the first row closes it and Enter opens it again`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        assert.ok((await text(page)).includes(word), 'open as inserted')
        const box = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
        await page.click(box.x, box.y)
        await settle(page)
        assert.ok(!(await text(page)).includes(word), 'a click closes it')
        await page.focusVisible('button')
        await press(page, 'Enter')
        await settle(page)
        assert.ok((await text(page)).includes(word), 'Enter opens it')
      })
    })

// shadcn.ai.chat: the reset button's tooltip on hover and focus, the Add context menu (mouse, arrows, Escape), the reply's rows, and nothing sent.
for (const style of STYLES)
  test(`${style} shadcn.ai.chat: the reset tooltip opens on hover and focus, the Add context menu opens, takes the arrow keys and closes on Escape and on a choice, a reply row opens, Send sends nothing`, { timeout: 180_000 }, async () => {
    await withPage(style, 'shadcn.ai.chat', 'thread', async (page) => {
      const isOpen = (sel: string) => page.eval<boolean>(`document.querySelector(${JSON.stringify(sel)}).matches(':popover-open')`)
      const until = async (sel: string, want: boolean) => { for (let i = 0; i < 100 && (await isOpen(sel)) !== want; i++) await wait(50); return (await isOpen(sel)) === want }
      const tip = '[popover=manual]'
      const menu = 'button[commandfor$=contextpanel]'
      const panel = '[popover=auto]'
      assert.ok(!(await isOpen(tip)) && !(await isOpen(panel)), 'closed as inserted')
      const reset = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
      await page.hover(reset.x, reset.y)
      assert.ok(await until(tip, true), 'the pointer on the reset button opens its tooltip')
      assert.equal(await page.eval<string>(`document.querySelector(${JSON.stringify(tip)}).textContent.trim()`), 'Reset')
      // the core glyph that keeps the label screen-reader only stays clear: else two arrows draw on each other
      const glyph = () => page.eval<string>(`getComputedStyle(document.querySelector('button > svg[width="1em"]')).color`)
      assert.equal(await glyph(), 'rgba(0, 0, 0, 0)', 'hovered')
      await page.hover(2, 300)
      assert.ok(await until(tip, false), 'and leaving closes it')
      await page.focusVisible('button')
      assert.ok(await until(tip, true), 'focus opens it too')
      await settle(page)
      assert.equal(await glyph(), 'rgba(0, 0, 0, 0)', 'focused')
      // gap ai-reset-forced-colors: fails when the second arrow stops being drawn there
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
      assert.notEqual(await glyph(), 'rgba(0, 0, 0, 0)', 'forced colours draw both arrows')
      await page.send('Emulation.setEmulatedMedia', { features: [] })
      // a reply row opens
      assert.ok(!(await text(page)).includes('how themes are set up'), 'closed: no thought on the page')
      await page.eval(`(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Thought').click(); return true })()`)
      await settle(page)
      assert.ok((await text(page)).includes('how themes are set up'), 'a reply row opens to its thought')
      // the menu
      await page.eval(`(() => { document.querySelector(${JSON.stringify(menu)}).scrollIntoView({ block: 'center' }); return true })()`)
      await wait(100)
      await click(page, menu)
      assert.ok(await until(panel, true), 'the button opens the menu')
      await settle(page)
      // shadcn's menu: every item on one line, each with its icon in the middle of it, the style's gap left of the words and in its colour (muted in New York, the words' own in Nova and Rhea)
      const items = await page.eval<{ h: number; icons: number; off: number; gap: number; colour: string }[]>(`[...document.querySelectorAll('[popover=auto] button')].map((b) => { const row = b.parentElement; const r = row.getBoundingClientRect(); const s = [...row.querySelectorAll('svg')].filter((x) => x.getBoundingClientRect().width === 16); const i = s[0] && s[0].getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(b); const ink = s[0] && getComputedStyle(s[0].querySelector('path,circle')).stroke; const probe = row.appendChild(document.createElement('i')); probe.style.color = 'var(--s-c-shadcn-muted-foreground)'; const muted = getComputedStyle(probe).color; probe.remove(); const own = getComputedStyle(b).color; return { h: r.height, icons: s.length, off: i ? Math.abs(i.top + i.height / 2 - r.top - r.height / 2) : 99, gap: i ? Math.round((t.getBoundingClientRect().left - i.right) * 10) / 10 : 99, colour: ink === muted ? 'muted' : ink === own ? 'own' : ink } })`)
      assert.equal(items.length, 3)
      assert.ok(items.every((x) => x.h === items[1].h && x.icons === 1 && x.off <= 0.5), JSON.stringify(items))
      // the colours and gaps are the references' (menu-<style>-*-1ref.png): New York muted and 8 px, Nova the words' and 6, Rhea the words' and 8
      const want = { 'new-york': [8, 'muted'], nova: [6, 'own'], rhea: [8, 'own'] }[style]
      assert.deepEqual(items.map((x) => [x.gap, x.colour]), [want, want, want])
      await page.key('ArrowDown', 'ArrowDown', 40)
      assert.ok(await page.eval<boolean>(`!!document.activeElement.closest('[popover=auto]')`), 'the arrow keys are in the menu')
      await page.key('Escape', 'Escape', 27)
      assert.ok(await until(panel, false), 'Escape closes it')
      await click(page, menu)
      await click(page, '[popover=auto] button')
      assert.ok(await until(panel, false), 'a choice closes it')
      // nothing is sent
      assert.equal(await page.eval<number>(`document.querySelectorAll('button:not([type=button])').length`), 0, 'every button is type button')
    })
  })
