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

// The browser side of motion in Nova and Rhea (opening.spec.ts is New York's): the accordion's slide and its chevron's turn, and the text controls' transition, measured on the rendered boxes of a real Chrome.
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
    await run(page)
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
const reduce = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
/** Start a change with `act` while the page's clock crawls, wait for `ready`, put every animation `at` ms into its cycle and read `read` once (the way opening.spec.ts does). */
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
const strictly = (v: number, lo: number, hi: number, what: string) => assert.ok(v > lo + 0.02 * Math.abs(hi - lo) && v < hi - 0.02 * Math.abs(hi - lo), `${what}: ${v} is not part-way between ${lo} and ${hi}`)

// ---------- the accordion: the answer slides open and closed in 200 ms, the chevron turns ----------
const HEIGHT = `document.querySelector('details').getBoundingClientRect().height`
const TOGGLE = `document.querySelector('summary').click()`
const SLIDE = `document.getAnimations().some((a) => a.effect.pseudoElement === '::details-content')`
// the chevron's angle: the rotation of the summary's icon (core's `turn`), degrees
const ANGLE = `(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('summary .s-si, summary svg')).transform); return Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI) })()`
for (const style of ['nova', 'rhea'] as const)
  test(`${style} accordion: the answer slides open and closed, 200 ms, and the chevron turns; at once under reduced motion`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.accordion', 'faq', async (page) => {
      const closed = await page.eval<number>(HEIGHT)
      const opening = await frozen(page, TOGGLE, `({ h: ${HEIGHT}, a: ${ANGLE} })`, 100, SLIDE)
      assert.ok(opening.n > 0, 'the opening animates')
      await settle(page)
      const full = await page.eval<number>(HEIGHT)
      assert.ok(full > closed + 10, `open ${full} against closed ${closed}`)
      strictly(opening.v.h, closed, full, 'opening, 100 ms in')
      assert.ok(Math.abs((await page.eval<number>(ANGLE)) - 180) < 0.5, 'the chevron is at 180 degrees when open')
      const closing = await frozen(page, TOGGLE, `({ h: ${HEIGHT}, a: ${ANGLE} })`, 100, SLIDE)
      strictly(closing.v.h, closed, full, 'closing, 100 ms in')
      await settle(page)
      assert.ok(Math.abs((await page.eval<number>(HEIGHT)) - closed) < 0.5, 'closed again')
      assert.ok((await page.eval<number>(ANGLE)) < 0.5, 'the chevron is back')
      await reduce(page)
      await page.eval(`(() => { ${TOGGLE}; return true })()`)
      assert.ok(Math.abs((await page.eval<number>(HEIGHT)) - full) < 0.5, 'reduced motion opens at once')
    })
  })

// the chevron part-way: its own test, so a slide without a turn fails on its own line
for (const style of ['nova', 'rhea'] as const)
  test(`${style} accordion: the chevron is part-way between 0 and 180 degrees 100 ms into opening`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.accordion', 'faq', async (page) => {
      const opening = await frozen(page, TOGGLE, ANGLE, 100, SLIDE)
      strictly(opening.v, 0, 180, 'the chevron, 100 ms into opening')
    })
  })

// ---------- the text controls: what shadcn's transition covers ----------
// new-york and rhea: transition-[color,box-shadow] (150 and 200 ms): the ring fades. nova: transition-colors, 150 ms: the border and the fill ease, and the ring (a box-shadow) is whole at once.
const PICK = (tag: string) => (tag === 'input' ? `input:not([type=hidden]):not([name=website])` : tag)
const CONTROLS: [block: string, look: string, tag: string][] = [['shadcn.input', 'default', 'input'], ['shadcn.textarea', 'default', 'textarea'], ['shadcn.native-select', 'default', 'select'], ['shadcn.field', 'text', 'input']]
const EXPECT: Record<'nova' | 'rhea', { ms: string; shadow: boolean }> = { nova: { ms: '0.15s', shadow: false }, rhea: { ms: '0.2s', shadow: true } }
for (const style of ['nova', 'rhea'] as const)
  for (const [block, look, tag] of CONTROLS)
    test(`${style} ${block} ${look}: the <${tag}> eases its border${EXPECT[style].shadow ? ' and ring' : ' (the ring is whole at once)'}, ${EXPECT[style].ms}`, { timeout: 120_000 }, async () => {
      await withPage(style, block, look, async (page) => {
        const t = await page.eval<{ property: string; duration: string }>(`(() => { const c = getComputedStyle(document.querySelector('${PICK(tag)}')); return { property: c.transitionProperty, duration: c.transitionDuration } })()`)
        const props = t.property.split(', ')
        assert.ok(props.includes('all') || props.includes('border-color'), JSON.stringify(t))
        assert.equal(props.includes('all') || props.includes('box-shadow'), EXPECT[style].shadow, `box-shadow in ${JSON.stringify(t)}`)
        assert.equal(t.duration.split(', ')[0], EXPECT[style].ms)
      }, true)
    })

// The ring is a 3 px box-shadow on focus. Rhea: part-way 50 ms in. Nova: whole as soon as the focus lands, while the border colour is part-way.
const INPUT = `document.querySelector('input:not([type=hidden]):not([name=website])')`
const RING = `(() => { const m = getComputedStyle(${INPUT}).boxShadow.match(/rgba?\\(([^)]+)\\) (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px (-?[\\d.]+)px/); return m ? Number(m[5]) : -1 })()`
const BORDER = `getComputedStyle(${INPUT}).borderTopColor`
test('rhea input: part-way through gaining focus the ring is between none and whole', { timeout: 120_000 }, async () => {
  await withPage('rhea', 'shadcn.input', 'default', async (page) => {
    assert.equal(await page.eval<number>(RING), -1, 'no ring at rest')
    const gaining = await frozen(page, `${INPUT}.focus()`, RING, 50)
    strictly(gaining.v, 0, 3, 'the ring, 50 ms into gaining focus')
    await settle(page)
    assert.equal(await page.eval<number>(RING), 3)
  }, true)
})
test('nova input: the ring is whole at once on focus, and the border colour is part-way', { timeout: 120_000 }, async () => {
  await withPage('nova', 'shadcn.input', 'default', async (page) => {
    const rest = await page.eval<string>(BORDER)
    const gaining = await frozen(page, `${INPUT}.focus()`, `({ ring: ${RING}, border: ${BORDER} })`, 50)
    assert.equal(gaining.v.ring, 3, 'the ring is whole 50 ms in (transition-colors does not move box-shadow)')
    await settle(page)
    const end = await page.eval<string>(BORDER)
    assert.notEqual(end, rest, 'the border colour changes on focus')
    assert.notEqual(gaining.v.border, end, 'and at 50 ms it is not yet the end colour')
    assert.notEqual(gaining.v.border, rest, 'nor the rest colour')
  }, true)
})

// ---------- the badge's link and the breadcrumb's link: the hover eases 150 ms (nova and rhea: `transition-all` on the badge, `transition-colors` on the breadcrumb link) ----------
const CENTRE = (sel: string) => `(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`
// red, green, blue and alpha (x 255): a hover that only changes the alpha (bg-primary/80) moves the last
const channels = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return [n[0], n[1], n[2], (n[3] ?? 1) * 255] }
/** the hover of `sel`, 75 ms in: the colour of `prop` is between the rest colour and the settled hover colour, on a transition of `property` for 150 ms with core's `smooth` curve */
async function hoverEases(page: Page, sel: string, prop: 'backgroundColor' | 'color', property: string[]) {
  const read = `getComputedStyle(document.querySelector('${sel}')).${prop}`
  const t = await page.eval<{ property: string; duration: string; fn: string }>(`(() => { const c = getComputedStyle(document.querySelector('${sel}')); return { property: c.transitionProperty, duration: c.transitionDuration, fn: c.transitionTimingFunction } })()`)
  assert.equal(t.duration.split(', ')[0], '0.15s', JSON.stringify(t))
  assert.equal(t.fn.split('), ')[0].replace(/\)$/, ''), 'cubic-bezier(0.4, 0, 0.2, 1', 'core\'s smooth curve')
  assert.ok(property.some((p) => t.property.split(', ').includes(p)), `${sel} transitions ${property.join(' or ')}: ${JSON.stringify(t)}`)
  const rest = channels(await page.eval<string>(read))
  const c = await page.eval<{ x: number; y: number }>(CENTRE(sel))
  await page.send('Animation.enable')
  await page.send('Animation.setPlaybackRate', { playbackRate: 0.01 })
  let mid: number[]
  try {
    await page.hover(c.x, c.y)
    for (let i = 0; i < 200 && !(await page.eval<boolean>('document.getAnimations().length > 0')); i++) await wait(25)
    mid = channels(await page.eval<string>(`(() => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = 75 } return ${read} })()`))
  } finally {
    await page.send('Animation.setPlaybackRate', { playbackRate: 1 })
  }
  await settle(page)
  const end = channels(await page.eval<string>(read))
  const moved = rest.findIndex((v, i) => Math.abs(v - end[i]) > 4)
  assert.ok(moved >= 0, `the hover changes ${prop} (${rest} to ${end})`)
  strictly(mid[moved], Math.min(rest[moved], end[moved]), Math.max(rest[moved], end[moved]), `${sel} ${prop}, 75 ms into the hover (smooth is ~80% at the half)`)
}
for (const style of ['nova', 'rhea'] as const) {
  test(`${style} badge link: the hover fill eases part-way, 150 ms, transition-all`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.badge', 'link', (page) => hoverEases(page, 'main a', 'backgroundColor', ['all']))
  })
  test(`${style} breadcrumb link: the hover colour eases part-way, 150 ms`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.breadcrumb', 'default', (page) => hoverEases(page, 'main a', 'color', ['all', 'color', 'background-color']))
  })
}

// ---------- the dialog and the alert dialog: the panel fades and zooms from 95% and the backdrop fades, 100 ms (duration-100) ----------
// Read in one script: the panel's opacity, its scale, the ::backdrop's opacity and colour (bg-black/10 in nova, /30 in rhea). Part-way is read 50 ms into the 100.
const READ = `(() => { const d = document.querySelector('dialog'); const r = (n) => Math.round(n * 1000) / 1000; return [r(parseFloat(getComputedStyle(d).opacity)), r(new DOMMatrix(getComputedStyle(d).transform).a), r(parseFloat(getComputedStyle(d, '::backdrop').opacity)), getComputedStyle(d, '::backdrop').backgroundColor] })()`
const OPEN_DIALOG = `document.querySelector('button').click()`
const CANCEL = `[...document.querySelectorAll('dialog button')].find((b) => b.textContent.trim() === 'Cancel').click()`
const NAMES = ['panel opacity', 'panel scale', 'backdrop opacity']
const FROM = [0, 0.95, 0]
const BACKDROP = { nova: 'rgba(0, 0, 0, 0.1)', rhea: 'rgba(0, 0, 0, 0.3)' }
for (const style of ['nova', 'rhea'] as const)
  for (const block of ['shadcn.dialog', 'shadcn.alert-dialog'])
    test(`${style} ${block}: the panel fades and zooms from 95% and the backdrop fades, 100 ms, on opening and closing; at once under reduced motion`, { timeout: 120_000 }, async () => {
      await withPage(style, block, 'default', async (page) => {
        assert.equal(await page.eval<string>(`getComputedStyle(document.querySelector('dialog')).transitionDuration.split(', ')[0]`), '0.1s')
        // shadcn's tw-animate uses `ease`; core draws its `out` curve (gap dialog-ease-curve): a change of curve is caught here
        assert.equal(await page.eval<string>(`getComputedStyle(document.querySelector('dialog')).transitionTimingFunction.split(', cubic')[0]`), 'cubic-bezier(0, 0, 0.2, 1)')
        const opening = await frozen(page, OPEN_DIALOG, READ, 50)
        opening.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} opening, 50 ms in`))
        assert.equal(opening.v[3], BACKDROP[style], 'the backdrop colour while it fades in')
        await settle(page)
        assert.deepEqual(await page.eval(READ), [1, 1, 1, BACKDROP[style]], 'open: opaque, full size, the backdrop whole')
        const closing = await frozen(page, CANCEL, READ, 50)
        closing.v.slice(0, 3).forEach((o: number, i: number) => strictly(o, FROM[i], 1, `${NAMES[i]} closing, 50 ms in`))
        await settle(page)
        assert.equal(await page.eval(`getComputedStyle(document.querySelector('dialog')).display`), 'none', 'closed after the fade')
        await reduce(page)
        await page.eval(`(() => { ${OPEN_DIALOG}; return true })()`)
        assert.deepEqual(await page.eval(READ), [1, 1, 1, BACKDROP[style]], 'reduced motion opens at once')
      })
    })

// ---------- the tick controls (core 1.5): the switch's thumb slides, the checkbox's fill eases ----------
// The switch thumb is the track's ::before, slid by `margin-inline-start`, with the node's own transition (written under prefers-reduced-motion: no-preference): all, 150 ms, shadcn's ease (cubic-bezier(.4,0,.2,1)).
// The checkbox eases its fill and border (new-york and rhea: all, nova: color, background-color, border-color; 150 ms). The slider and the radio dot have nothing to prove: shadcn's thumb only fades a ring (gap slider-thumb) and its dot appears at once.
const TICK_INPUT = `document.querySelector('input[type=checkbox]')`
const THUMB_X = `parseFloat(getComputedStyle(${TICK_INPUT}, '::before').marginInlineStart)`
const THUMB_T = `(() => { const c = getComputedStyle(${TICK_INPUT}, '::before'); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} switch: the thumb slides part-way 75 ms in (150 ms, shadcn's ease), whole at the end, back again, and at once under reduced motion`, { timeout: 180_000 }, async () => {
    await withPage(style, 'shadcn.switch', 'default', async (page) => {
      const t = await page.eval<{ property: string; duration: string; easing: string }>(THUMB_T)
      assert.equal(t.duration, '0.15s')
      assert.equal(t.easing, 'cubic-bezier(0.4, 0, 0.2, 1)')
      assert.ok(t.property === 'all' || t.property.includes('margin'), JSON.stringify(t))
      const off = await page.eval<number>(THUMB_X)
      const sliding = await frozen(page, `${TICK_INPUT}.click()`, THUMB_X, 75)
      assert.ok(sliding.n > 0, 'the click starts a transition')
      await settle(page)
      const on = await page.eval<number>(THUMB_X)
      assert.ok(on > off + 8, `the thumb moved from ${off} to ${on}`)
      strictly(sliding.v, off, on, 'the thumb, 75 ms into sliding on')
      const back = await frozen(page, `${TICK_INPUT}.click()`, THUMB_X, 75)
      strictly(back.v, off, on, 'the thumb, 75 ms into sliding off')
      await settle(page)
      assert.equal(await page.eval<number>(THUMB_X), off)
      await reduce(page)
      await page.eval(`(() => { ${TICK_INPUT}.click(); return true })()`)
      assert.equal(await page.eval<number>(`document.getAnimations().length`), 0, 'no animation under reduced motion')
      assert.equal(await page.eval<number>(THUMB_X), on, 'the thumb is at its place at once')
    }, true)
  })
const FILL = `getComputedStyle(${TICK_INPUT}).backgroundColor`
const EDGE = `getComputedStyle(${TICK_INPUT}).borderTopColor`
for (const style of ['new-york', 'nova', 'rhea'] as const)
  test(`${style} checkbox: the box eases its fill and border on check, 150 ms`, { timeout: 180_000 }, async () => {
    await withPage(style, 'shadcn.checkbox', 'default', async (page) => {
      const t = await page.eval<{ property: string; duration: string; easing: string }>(`(() => { const c = getComputedStyle(${TICK_INPUT}); return { property: c.transitionProperty, duration: c.transitionDuration, easing: c.transitionTimingFunction } })()`)
      assert.equal(t.duration.split(', ')[0], '0.15s')
      assert.equal(t.easing.split('), ')[0].replace(/\)?$/, ')'), 'cubic-bezier(0.4, 0, 0.2, 1)')
      const props = t.property.split(', ')
      assert.ok(props.includes('all') || (props.includes('background-color') && props.includes('border-color')), JSON.stringify(t))
      const rest = await page.eval<{ fill: string; edge: string }>(`({ fill: ${FILL}, edge: ${EDGE} })`)
      const checking = await frozen(page, `${TICK_INPUT}.click()`, `({ fill: ${FILL}, edge: ${EDGE} })`, 75)
      await settle(page)
      const end = await page.eval<{ fill: string; edge: string }>(`({ fill: ${FILL}, edge: ${EDGE} })`)
      assert.notEqual(end.fill, rest.fill, 'checking changes the fill')
      assert.notEqual(checking.v.fill, rest.fill, 'the fill has left its rest colour 75 ms in')
      assert.notEqual(checking.v.fill, end.fill, 'and is not yet its end colour')
    }, true)
  })

// ---------- progress, skeleton, spinner: what moves in Nova and Rhea ----------
// The same CSS the New York blocks use (loops.spec.ts and motion.spec.ts measure those): the bar grows on load (500 ms wait, 150 ms slide), the fill eases `all` over 150 ms on Tailwind's curve, the skeleton pulses (2 s) and the spinner turns (1 s, linear).
// Each is read part-way at a fixed time on the page of the style, with the duration and the easing asserted.
const SHARE = `(() => { const f = document.querySelector('main > div > div > div'), t = f.parentElement, a = f.getBoundingClientRect(), b = t.getBoundingClientRect(); return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) / f.offsetWidth })()`
const timingOf = (el: string) => `(() => { const a = (${el}).getAnimations()[0], t = a.effect.getTiming(); return { name: a.animationName, css: a instanceof CSSAnimation, delay: t.delay, duration: t.duration, easing: t.easing, fill: t.fill, iterations: String(t.iterations) } })()`
for (const style of ['nova', 'rhea'] as const) {
  test(`${style} progress: the bar grows on load (13/66 of the fill, 500 ms wait, then 150 ms ease-out), part-way 75 ms into the slide`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.progress', 'default', async (page) => {
      for (let i = 0; i < 100 && !(await page.eval<number>('document.getAnimations().length')); i++) await wait(50)
      const FILL = `document.querySelector('main > div > div > div')`
      const tm = await page.eval<{ css: boolean; delay: number; duration: number; fill: string; iterations: string }>(timingOf(FILL))
      assert.deepEqual({ css: tm.css, delay: tm.delay, duration: tm.duration, fill: tm.fill, iterations: tm.iterations }, { css: true, delay: 500, duration: 150, fill: 'both', iterations: '1' })
      // a CSS animation's curve is its `animation-timing-function` (the effect's own easing reads linear): core's ease-out, cubic-bezier(.333, .667, .667, 1)
      const easing = await page.eval<string>(`getComputedStyle(${FILL}).animationTimingFunction`)
      const bez = /^cubic-bezier\(([^)]+)\)$/.exec(easing)?.[1].split(',').map(Number)
      assert.ok(bez && [0.333, 0.667, 0.667, 1].every((n, i) => Math.abs(bez[i] - n) < 0.001), easing)
      const wait500 = await frozen(page, '', SHARE, 400)
      assert.ok(Math.abs(wait500.v - 13 / 66) < 0.01, `still in the wait at 400 ms: ${wait500.v}`)
      const sliding = await frozen(page, '', SHARE, 575)
      strictly(sliding.v, 13 / 66, 1, 'the fill, 75 ms into the slide')
      await settle(page)
      assert.ok(Math.abs((await page.eval<number>(SHARE)) - 1) < 0.01, 'the whole fill at the end')
    })
  })
  test(`${style} progress: a change of value eases the fill over 150 ms (transition-all, Tailwind's curve), part-way 75 ms in`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.progress', 'still', async (page) => {
      const FILL = `document.querySelector('main > div > div > div')`
      const t = await page.eval<{ property: string; duration: string; fn: string }>(`(() => { const c = getComputedStyle(${FILL}); return { property: c.transitionProperty, duration: c.transitionDuration, fn: c.transitionTimingFunction } })()`)
      assert.deepEqual(t, { property: 'all', duration: '0.15s', fn: 'cubic-bezier(0.4, 0, 0.2, 1)' })
      const from = await page.eval<number>(`${FILL}.offsetWidth`)
      const moving = await frozen(page, `${FILL}.style.width = '90%'`, `${FILL}.offsetWidth`, 75)
      assert.ok(moving.n > 0, 'the change animates')
      const to = await (async () => (await settle(page), page.eval<number>(`${FILL}.offsetWidth`)))()
      assert.ok(to > from + 20, `the fill grows from ${from} to ${to}`)
      strictly(moving.v, from, to, 'the fill, 75 ms into the change')
    })
  })
  test(`${style} skeleton: pulses in css, 2 s forever, half way at 1 s, the eased curve at 250 and 750 ms (Tailwind's cubic-bezier(0.4, 0, 0.6, 1))`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.skeleton', 'line', async (page) => {
      const SK = `document.querySelector('main > div > div')`
      const timing = await page.eval<{ css: boolean; duration: number; easing: string; iterations: string; name: string }>(timingOf(SK))
      assert.deepEqual({ ...timing, name: undefined }, { css: true, delay: 0, duration: 2000, easing: 'linear', fill: 'none', iterations: 'Infinity', name: undefined })
      assert.match(timing.name, /pulse/)
      // a CSS animation's curve is its computed animation-timing-function (the effect's easing reads linear); 500 ms is the symmetric middle of the first half, where linear and eased agree, so 250 and 750 ms tell them apart
      assert.equal(await page.eval<string>(`getComputedStyle(${SK}).animationTimingFunction`), 'cubic-bezier(0.4, 0, 0.6, 1)')
      const OPACITY = `parseFloat(getComputedStyle(${SK}).opacity)`
      for (const [ms, want] of [[250, 0.932], [500, 0.75], [750, 0.568], [1000, 0.5], [2000, 1]] as const) {
        const at = await frozen(page, '', OPACITY, ms)
        assert.ok(Math.abs(at.v - want) < 0.02, `opacity at ${ms} ms: ${at.v}, wanted ${want}`)
      }
    })
  })
  test(`${style} spinner: turns in css, one turn a second, linear, forever: 90 degrees at 250 ms, 180 at 500`, { timeout: 120_000 }, async () => {
    await withPage(style, 'shadcn.spinner', 'default', async (page) => {
      const SP = `document.querySelector('main svg[aria-label="Loading"]')`
      const timing = await page.eval<{ css: boolean; duration: number; easing: string; iterations: string }>(timingOf(SP))
      assert.deepEqual({ css: timing.css, duration: timing.duration, easing: timing.easing, iterations: timing.iterations }, { css: true, duration: 1000, easing: 'linear', iterations: 'Infinity' })
      assert.equal(await page.eval<string>(`getComputedStyle(${SP}).animationTimingFunction`), 'linear')
      for (const [ms, want] of [[250, 90], [500, 180]] as const) {
        const at = await frozen(page, '', `parseFloat(getComputedStyle(${SP}).rotate)`, ms)
        assert.ok(Math.abs(at.v - want) < 0.5, `rotate at ${ms} ms: ${at.v}, wanted ${want}`)
      }
    })
  })
}
