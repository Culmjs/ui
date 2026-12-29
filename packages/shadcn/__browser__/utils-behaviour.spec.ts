import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'

import { mounted, press, until, wait, withBlocks, type Where } from './popup-behaviour.ts'
import type { Page } from '@culmjs/ui-base'
import { MODULES } from '../src/islands/generated.ts'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// shadcn.scroll-fade and shadcn.shimmer in a real Chrome. The numbers are shadcn's page's (https://ui.shadcn.com/docs/utils/scroll-fade and /shimmer):
// the depth grows from 0 over the first 96 px (0.129 of it at 24 px, half at 48); the sweep is 2 s at 110 degrees with a band of 3ch + 40 px.
type Opts = Where & { set?: Record<string, unknown>; script?: boolean }
/** The page with the block, the modules run by hand (`run`), so that the picture before them can be read. */
const run = (name: 'scroll-fade' | 'shimmer', look: string, f: (page: Page, start: () => Promise<void>) => Promise<void>, o: Opts = {}) =>
  withBlocks('rhea', [{ block: `shadcn.${name}`, look, id: 'b1', set: o.set as never }], { width: 900, height: 900, top: 24, align: 'start', ...o, html: (h) => h.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, '') }, async (page) => {
    const code = MODULES[name]!.replace(/export\{(\w+) as default\};?$/, `window.__stop = [...document.querySelectorAll("[data-i=shadcn-${name}]")].map((e) => $1(e, JSON.parse(e.dataset.iC || "{}")))`)
    const start = async () => { await page.eval(`(() => { ${code} })()`); await frames(page) }
    if (o.script !== false) await start()
    await f(page, start)
  })
const frames = (page: Page) => page.eval('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))))')
const VIEWS = `[...document.querySelectorAll('[data-i="shadcn-scroll-fade"]')].map((e) => e.nextElementSibling)`
const ITEMS = `${VIEWS}[0].firstElementChild`
/** How much of its depth each edge of the box `i` has, 0 to 1. */
const depth = (page: Page, i = 0, core = false) => page.eval<number[]>(`(() => { const s = getComputedStyle(${VIEWS}[${i}]); return ${JSON.stringify(core ? ['--s-efs', '--s-efe'] : ['--cfa', '--cfb'])}.map((n) => { const v = s.getPropertyValue(n).trim(); if (!v || v === '0px') return 0; const m = v.match(/\\(([\\d.e-]+) \\* /); return m ? Math.round(Number(m[1]) * 1000) / 1000 : 1 }) })()`)
const to = async (page: Page, i: number, prop: 'scrollTop' | 'scrollLeft', v: number) => { await page.eval(`${VIEWS}[${i}].${prop} = ${v}`); await frames(page) }
const mask = (page: Page, i = 0) => page.eval<string>(`getComputedStyle(${VIEWS}[${i}]).maskImage`)
const shot = async (page: Page) => page.shot({ x: 0, y: 0, width: 900, height: 700 })

test('the fade: nothing at the start, both mid way, nothing at the end; eased over 96 px', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page) => {
    assert.deepEqual(await depth(page), [0, 1])
    await to(page, 0, 'scrollTop', 24)
    assert.deepEqual(await depth(page), [0.129, 1])
    await to(page, 0, 'scrollTop', 48)
    assert.deepEqual(await depth(page), [0.5, 1])
    await to(page, 0, 'scrollTop', 135)
    assert.deepEqual(await depth(page), [1, 1])
    await to(page, 0, 'scrollTop', 9999)
    assert.deepEqual(await depth(page), [1, 0])
    assert.match(await mask(page), /min\(12%, 40px\)|--cfa|calc/)
  }))

test('a list too short to scroll has no fade, also when rows are added or taken away later', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page) => {
    const rows = (n: number) => page.eval(`(() => { const v = ${ITEMS}; const first = v.children[0]; while (v.children.length > ${n}) v.lastChild.remove(); while (v.children.length < ${n}) v.append(first.cloneNode(true)) })()`)
    await rows(2)
    await frames(page)
    assert.deepEqual(await depth(page), [0, 0])
    await rows(20)
    await frames(page)
    assert.deepEqual(await depth(page), [0, 1])
    // a taller box (fonts, a narrower window) that now holds everything
    await page.eval(`${VIEWS}[0].style.height = '2000px'`)
    await frames(page)
    assert.deepEqual(await depth(page), [0, 0])
  }))

test('a horizontal box that stops overflowing when the window widens loses its fade', { timeout: 120_000 }, () =>
  run('scroll-fade', 'edge', async (page) => {
    // the scroll-fade-e box
    assert.deepEqual(await depth(page, 3), [0, 1])
    await page.eval(`(() => { const v = ${VIEWS}[3].firstElementChild; while (v.children.length > 2) v.lastChild.remove() })()`)
    await frames(page)
    assert.deepEqual(await depth(page, 3), [0, 0])
  }))

test('edges: each box fades its own side only', { timeout: 120_000 }, () =>
  run('scroll-fade', 'edge', async (page) => {
    for (const [i, prop, start, end] of [[0, 'scrollTop', true, false], [1, 'scrollTop', false, true], [2, 'scrollLeft', true, false], [3, 'scrollLeft', false, true]] as const) {
      assert.deepEqual(await depth(page, i), [0, end ? 1 : 0], `box ${i} at rest`)
      await to(page, i, prop, 100)
      assert.deepEqual((await depth(page, i)).map((v) => v > 0), [start, end], `box ${i} mid way`)
    }
  }))

test('sizes 16 and 96 px, and none', { timeout: 120_000 }, async () => {
  await run('scroll-fade', 'size', async (page) => {
    for (const [i, px] of [[0, '16px'], [1, '96px']] as const) assert.equal(await page.eval(`getComputedStyle(${VIEWS}[${i}]).getPropertyValue('--cfb').trim()`), px)
  })
  await run('scroll-fade', 'none', async (page) => {
    assert.equal(await mask(page, 1), 'none')
    assert.notEqual(await mask(page, 0), 'none')
  })
})

test('nothing moves or changes when the module starts', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page, start) => {
    const before = await shot(page)
    await start()
    const after = await shot(page)
    assert.ok(after === before, 'the pixels changed')
  }, { script: false }))

test('rtl on a left-to-right page: the swap to dir="rtl" keeps places, scroll place and focus, and the keys run the right way', { timeout: 120_000 }, () =>
  run('scroll-fade', 'rtl', async (page, start) => {
    // the reader has scrolled a little before the module starts (the box is drawn mirrored: its own left is what shows at the right)
    await page.eval(`(() => { const v = ${VIEWS}[0]; v.scrollLeft = 60; v.focus()  })()`)
    await frames(page)
    // the mirrored layout and the rtl one round a chip's edge differently (under 1 px), so places are compared, not pixels
    const places = () => page.eval<number[]>(`[...${ITEMS}.children].flatMap((c) => { const r = c.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(c); const w = t.getBoundingClientRect(); return [r.left, r.right, w.left, w.right] })`)
    const before = await places()
    await start()
    assert.equal(await page.eval(`${VIEWS}[0].getAttribute('dir')`), 'rtl')
    assert.equal(await page.eval(`${VIEWS}[0].scrollLeft`), -60)
    const after = await places()
    after.forEach((v, i) => assert.ok(Math.abs(v - before[i]!) < 1, `place ${i}: ${before[i]} -> ${v}`))
    assert.equal(await page.eval(`document.activeElement === ${VIEWS}[0]`), true)
    await press(page, 'ArrowLeft')
    await until(async () => (await page.eval<number>(`${VIEWS}[0].scrollLeft`)) < -60, 'ArrowLeft reads on')
    await page.eval(`${VIEWS}[0].scrollLeft = 0`)
    const at = await page.eval<number[]>(`(() => { const r = ${VIEWS}[0].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
    await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at[0], y: at[1], deltaX: -100, deltaY: 0 })
    await until(async () => (await page.eval<number>(`${VIEWS}[0].scrollLeft`)) < 0, 'the wheel reads on')
    await wait(600)
    await to(page, 0, 'scrollLeft', -9999)
    assert.deepEqual(await depth(page), [1, 0])
    await to(page, 0, 'scrollLeft', 0)
    assert.deepEqual(await depth(page), [0, 1])
    assert.match(await mask(page), /to left/)
  }, { script: false }))

test('rtl look on a right-to-left site is not turned twice', { timeout: 120_000 }, () =>
  run('scroll-fade', 'rtl', async (page) => {
    const x = await page.eval<number[]>(`(() => { const v = ${VIEWS}[0], r = v.getBoundingClientRect(), i = v.firstElementChild.children; return [r.right - i[0].getBoundingClientRect().right, i[0].getBoundingClientRect().left - i[1].getBoundingClientRect().right] })()`)
    assert.ok(Math.abs(x[0]! - 6) < 1 && x[1]! > 0, `first chip at the right, the second to its left: ${x}`)
    assert.equal(await page.eval(`getComputedStyle(${ITEMS}.children[0]).scale`), 'none')
    assert.deepEqual(await depth(page), [0, 1])
    assert.match(await mask(page), /to left/)
  }, { rtl: true }))

test('the horizontal look on a right-to-left site fades at the left at rest', { timeout: 120_000 }, () =>
  run('scroll-fade', 'horizontal', async (page) => {
    assert.match(await mask(page), /to left/)
    assert.deepEqual(await depth(page, 0, true), [0, 1])
  }, { rtl: true }))

test('a panel that was hidden when the module started fades right when it opens; stopping leaves nothing', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page, start) => {
    await page.eval(`document.querySelector('[data-i]').parentElement.parentElement.style.display = 'none'`)
    await start()
    await page.eval(`document.querySelector('[data-i]').parentElement.parentElement.style.display = ''`)
    await frames(page)
    assert.deepEqual(await depth(page), [0, 1])
    await page.eval('window.__stop.forEach((f) => f && f())')
    assert.equal(await page.eval(`document.getAnimations().filter((a) => a.effect.getKeyframes().some((k) => '--cfa' in k || '--cfb' in k)).length`), 0)
  }, { script: false }))

test('the ring: on the frame for the box reached by keyboard, not for a press or for a link of the owner’s inside', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page) => {
    const ring = () => page.eval<string>(`${VIEWS}[0].parentElement.style.boxShadow`)
    const at = await page.eval<number[]>(`(() => { const r = ${VIEWS}[0].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
    await page.click(at[0]!, at[1]!)
    assert.equal(await ring(), '')
    // a focus a script gives without the keyboard's mark (Chrome gives a press no focus on a scroller)
    await page.eval(`(document.activeElement.blur(), ${VIEWS}[0].tabIndex = 0, ${VIEWS}[0].focus({ focusVisible: false }))`)
    assert.equal(await ring(), '')
    // from the page's top, Tab reaches the box itself (Chrome: a scroller with nothing to focus inside)
    await page.eval('document.activeElement.blur(), document.body.tabIndex = -1, document.body.focus()')
    await press(page, 'Tab')
    await until(() => page.eval<boolean>(`document.activeElement === ${VIEWS}[0]`), 'Tab reaches the box')
    assert.match(await ring(), /2px/)
    await page.eval(`${ITEMS}.insertAdjacentHTML('beforeend', '<a href="#x" id="own">own</a>')`)
    await press(page, 'Tab')
    assert.equal(await page.eval('document.activeElement.id'), 'own')
    assert.equal(await ring(), '')
  }))

// shimmer
const SH = `[...document.querySelectorAll('[data-i="shadcn-shimmer"] p')].filter((p) => p.parentElement)`
const text = (page: Page, i: number) => page.eval<Record<string, string>>(`(() => { const s = getComputedStyle(${SH}[${i}]); return { name: s.animationName, duration: s.animationDuration, count: s.animationIterationCount, direction: s.animationDirection, image: s.backgroundImage, size: s.backgroundSize, fill: s.webkitTextFillColor, colour: s.color } })()`)
const media = (page: Page, features: Record<string, string>) => page.send('Emulation.setEmulatedMedia', { features: Object.entries(features).map(([name, value]) => ({ name, value })) })

test('shimmer: 2 s at 110 degrees; duration, spread, angle and colour as their names', { timeout: 120_000 }, async () => {
  await run('shimmer', 'duration', async (page) => {
    assert.equal((await text(page, 0)).duration, '2s')
    assert.equal((await text(page, 1)).duration, '1s')
    assert.match((await text(page, 0)).image, /^linear-gradient\(110deg/)
  })
  await run('shimmer', 'spread', async (page) => {
    for (const [i, b] of [[0, 16], [1, 96]] as const) {
      const t = await text(page, i)
      assert.match(t.image, new RegExp(`calc\\(50% - ${b}px\\)`))
      assert.match(t.size, new RegExp(`${b * 2}px`))
    }
  })
  await run('shimmer', 'angle', async (page) => assert.match((await text(page, 1)).image, /^linear-gradient\(135deg/))
  await run('shimmer', 'color', async (page) => {
    assert.match((await text(page, 1)).image, /rgb\(55, 138, 221\) 50%/)
    assert.match((await text(page, 0)).image, /0\.6/)
  })
})

test('shimmer: the theme’s colour reaches the light, and dark mode turns it at once', { timeout: 120_000 }, async () => {
  await run('shimmer', 'demo', async (page) => {
    await page.setScheme('light')
    await frames(page)
    const light = await text(page, 0)
    await page.setScheme('dark')
    await frames(page)
    const dark = await text(page, 0)
    assert.notEqual(dark.image, light.image)
    assert.notEqual(dark.colour, light.colour)
  }, { set: { angle: 45 } })
  await run('shimmer', 'demo', async (page) => {
    const t = await text(page, 0)
    assert.match(t.image, /90deg|135deg|110deg/)
    assert.ok(!t.image.includes('var('))
    const red = await page.eval<string>(`(() => { const e = document.createElement('i'); e.style.color = 'var(--s-c-shadcn-destructive)'; ${SH}[0].append(e); return getComputedStyle(e).color })()`)
    assert.ok(t.image.includes(red.replace(/^rgb\(|\)$/g, '')) || t.image.includes(red), `${red} not in ${t.image}`)
  }, { set: { color: 'destructive' } })
})

test('shimmer: once, and Replay plays it again', { timeout: 120_000 }, () =>
  run('shimmer', 'once', async (page) => {
    const t = await text(page, 0)
    assert.equal(t.count, '1')
    assert.equal(t.duration, '1.1s')
    const playing = () => page.eval<number>(`${SH}[0].getAnimations().filter((a) => a.playState === 'running').length`)
    await until(async () => (await playing()) === 0, 'it ends')
    await page.eval(`document.querySelector('[data-i="shadcn-shimmer"] button').click()`)
    assert.equal(await playing(), 1)
  }))

test('shimmer follows the reading direction, on a site of either', { timeout: 120_000 }, async () => {
  for (const rtl of [false, true]) {
    await run('shimmer', 'rtl', async (page) => {
      assert.equal((await text(page, 0)).direction, 'normal')
      assert.equal((await text(page, 1)).direction, 'reverse')
    }, { rtl })
    await run('shimmer', 'demo', async (page) => assert.equal((await text(page, 0)).direction, rtl ? 'reverse' : 'normal'), { rtl })
  }
  await run('shimmer', 'demo', async (page) => assert.equal((await text(page, 0)).direction, 'reverse'), { set: { reverse: true } })
})

test('shimmer: reduced motion and forced colours turned on while it runs stop it', { timeout: 120_000 }, () =>
  run('shimmer', 'spread', async (page) => {
    for (const f of [{ 'prefers-reduced-motion': 'reduce' }, { 'forced-colors': 'active' }] as Record<string, string>[]) {
      await media(page, f)
      await frames(page)
      const t = await text(page, 0)
      assert.equal(t.name, 'none')
      assert.equal(t.image, 'none')
      if (f['prefers-reduced-motion']) assert.equal(t.fill, t.colour)
      await media(page, {})
      await frames(page)
      assert.match((await text(page, 0)).image, /16px/)
    }
  }))

test('shimmer none: still from 768 px, shimmering below, and as the window changes', { timeout: 120_000 }, () =>
  run('shimmer', 'none', async (page) => {
    assert.equal((await text(page, 0)).name, 'none')
    const width = (w: number) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: false })
    await width(767)
    await frames(page)
    assert.equal((await text(page, 0)).name, 's-lp-shimmer')
    await width(768)
    await frames(page)
    assert.equal((await text(page, 0)).name, 'none')
  }))

test('shimmer: long words run over two lines under one sweep, in a column as wide as the screen', { timeout: 120_000 }, () =>
  run('shimmer', 'demo', async (page) => {
    const [lines, inside] = await page.eval<number[]>(`(() => { const p = ${SH}[0], r = p.getBoundingClientRect(); return [Math.round(r.height / 20), r.right <= innerWidth && r.left >= 0 ? 1 : 0] })()`)
    assert.ok(lines! >= 2)
    assert.equal(inside, 1)
  }, { width: 390, set: { words: 'Generating a much longer response that an owner typed, which has to go over more than one line on a phone' } }))


// An owner's own blocks, put where the guide says (Items): each keeps the size it would have on shadcn's page, where an inner wrapper shrinks nothing.
const owned = (style: StyleName, ...blocks: [string, string?][]) => (root: Node) => {
  const r = createRegistry({ limits: { appScripts: 48000 } })
  r.use(makePlugin(style))
  const find = (n: Node): Node | undefined => (n.name === 'Items' ? n : n.children?.map(find).find(Boolean))
  find(root)!.children = blocks.map(([id, look], i) => {
    const x = insertBlock(r, id, look ?? r.block(id)!.looks[0]!.id, `o${i}`)
    assert.ok(x.ok, `${id}: ${JSON.stringify(x)}`)
    return x.root as Node
  })
}
/** Each block in Items: its width and height, as drawn and at its own max-content width, and what its own box cuts off. */
const sizes = (page: Page) => page.eval<{ w: number; max: number; h: number; cut: number }[]>(`[...${VIEWS}[0].firstElementChild.children].map((e) => {
  const w = e.getBoundingClientRect().width, h = e.getBoundingClientRect().height, cut = e.scrollHeight - e.clientHeight
  // its own width with nothing to squeeze it: a copy at the end of the page
  const c = document.body.appendChild(e.cloneNode(true)); c.style.position = 'absolute'; c.style.width = 'max-content'; const max = c.getBoundingClientRect().width; c.remove()
  return { w, max, h, cut }
})`)
const inside = (style: StyleName, look: string, blocks: [string, string?][], f: (page: Page) => Promise<void>, html?: (page: string) => string) =>
  withBlocks(style, [{ block: 'shadcn.scroll-fade', look, id: 'b1', edit: owned(style, ...blocks) }], { width: 900, height: 900, top: 24, html }, f)

for (const style of STYLES) {
  test(`scroll-fade ${style}: an owner's buttons, card and accordion keep their width in a horizontal box, which scrolls`, { timeout: 180_000 }, async () => {
    for (const look of ['horizontal', 'rtl'])
      await inside(style, look, [...Array.from({ length: 6 }, (): [string] => ['shadcn.button']), ['shadcn.card'], ['shadcn.accordion']], async (page) => {
        const all = await sizes(page)
        assert.equal(all.length, 8)
        for (const [i, b] of all.entries()) assert.ok(b.w >= b.max - 1, `${look} block ${i}: ${b.w} of ${b.max}`)
        assert.ok(await page.eval(`${VIEWS}[0].scrollWidth > ${VIEWS}[0].clientWidth + 100`), `${look} scrolls`)
      })
  })
  test(`scroll-fade ${style}: four tables keep their rows in a vertical box, which scrolls`, { timeout: 180_000 }, () =>
    inside(style, 'demo', Array.from({ length: 4 }, (): [string] => ['shadcn.table']), async (page) => {
      const all = await sizes(page)
      for (const [i, b] of all.entries()) assert.ok(b.h > 100 && b.cut <= 1, `table ${i}: ${b.h} px high, ${b.cut} cut`)
      assert.ok(await page.eval(`${VIEWS}[0].scrollHeight > 500`))
    }))
}

test('scroll-fade: an input in a form inside keeps its height and takes words', { timeout: 120_000 }, () =>
  withBlocks('rhea', [{ block: 'shadcn.scroll-fade', look: 'demo', id: 'b1', edit: (root) => {
    owned('rhea', ['shadcn.input'])(root)
    root.children = [{ id: 'ownform', kind: 'form', name: 'Form', slot: {}, props: {}, style: { base: { width: 'fill' } }, children: root.children } as never]
  } }], { width: 900, height: 900, top: 24 }, async (page) => {
    const h = await page.eval<number>(`document.querySelector('form [data-i] ~ * input').getBoundingClientRect().height`)
    assert.ok(h >= 30, `${h}`)
    await page.eval(`document.querySelector('form [data-i] ~ * input').focus()`)
    await page.send('Input.insertText', { text: 'abc' })
    assert.equal(await page.eval(`document.querySelector('form [data-i] ~ * input').value`), 'abc')
  }))

test('scroll-fade: the wheel passes on to the page, over a list at its end and over one too short to scroll', { timeout: 120_000 }, async () => {
  for (const look of ['demo', 'overflow'])
    await run('scroll-fade', look, async (page) => {
      await page.eval(`(document.body.insertAdjacentHTML('beforeend', '<div style="height:3000px"></div>'), ${VIEWS}[0].scrollTop = 9999)`)
      const [x, y] = await page.eval<number[]>(`(() => { const r = ${VIEWS}[0].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 200 })
      await until(async () => (await page.eval<number>('scrollY')) > 100, `${look}: the page moves`)
    })
})

test('scroll-fade: forced colours get an outline on the frame for the box reached by keyboard, and only one ring', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page) => {
    await media(page, { 'forced-colors': 'active' })
    const look = () => page.eval<string[]>(`[getComputedStyle(${VIEWS}[0].parentElement).outlineStyle, getComputedStyle(${VIEWS}[0]).outlineStyle]`)
    assert.deepEqual((await look())[0], 'none')
    await page.eval('document.body.tabIndex = -1, document.body.focus()')
    await press(page, 'Tab')
    await until(() => page.eval<boolean>(`document.activeElement === ${VIEWS}[0]`), 'Tab reaches the box')
    assert.deepEqual(await look(), ['solid', 'none'])
    await page.eval('document.activeElement.blur()')
    assert.deepEqual((await look())[0], 'none')
  }))

test('scroll-fade: a browser without ScrollTimeline still fades both ends', { timeout: 120_000 }, () =>
  run('scroll-fade', 'demo', async (page, start) => {
    await page.eval('delete window.ScrollTimeline')
    await start()
    assert.match(await mask(page), /linear-gradient/)
    assert.deepEqual(await page.eval(`['--cfa', '--cfb'].map((n) => getComputedStyle(${VIEWS}[0]).getPropertyValue(n).trim())`), ['min(12%, 40px)', 'min(12%, 40px)'])
  }, { script: false }))

test('shimmer: each line of duration, spread, angle and rtl is as wide as its column', { timeout: 120_000 }, async () => {
  for (const look of ['duration', 'spread', 'angle', 'rtl'])
    await run('shimmer', look, async (page) => {
      const w = await page.eval<number[]>(`${SH}.map((p) => p.getBoundingClientRect().width)`)
      assert.deepEqual(w.map(Math.round), [244, 244], look)
    }, { width: 1280 })
})

test('shimmer marker: the separator keeps 12 px each side of its words', { timeout: 120_000 }, () =>
  run('shimmer', 'marker', async (page) => {
    const gaps = await page.eval<number[]>(`(() => { const p = ${SH}[1], t = document.createRange(); t.selectNodeContents(p); const w = t.getBoundingClientRect()
      const lines = [...p.closest('[data-i]').querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.height === 1 && r.width > 20 })
      return [w.left - lines[0].getBoundingClientRect().right, lines[1].getBoundingClientRect().left - w.right] })()`)
    for (const g of gaps) assert.ok(Math.abs(g - 12) < 1, `${gaps}`)
  }, { width: 1280 }))

test('shimmer: a set band is the same on both sides of the light', { timeout: 120_000 }, () =>
  run('shimmer', 'spread', async (page) => {
    for (const i of [0, 1]) {
      const image = (await text(page, i)).image!
      const side = (sign: string) => [...image.matchAll(new RegExp(`calc\\(50% \\${sign} ([\\d.]+)px\\)`, 'g'))].map((m) => Number(m[1])).sort((a, b) => a - b)
      assert.equal(side('-').length, 2, image)
      assert.deepEqual(side('-'), side('+'), image)
    }
  }))

test('shimmer: in dark, a set angle or spread keeps the light brighter than the words', { timeout: 120_000 }, async () => {
  for (const set of [{ angle: 45 }, { spread: 16 }])
    await run('shimmer', 'demo', async (page) => {
      await page.setScheme('dark')
      await frames(page)
      // the words' colour and the colour at the middle of the light, each as the canvas paints it
      const [words, light] = await page.eval<number[]>(`(() => { const s = getComputedStyle(${SH}[0]), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
        const hi = s.backgroundImage.match(/(\\w+\\((?:[^()]|\\([^()]*\\))*\\)) 50%,/)[1]
        return [s.color, hi].map((v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = '#000'; c.fillRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return d[0] + d[1] + d[2] }) })()`)
      assert.ok(light! > words! + 30, `${JSON.stringify(set)}: light ${light}, words ${words}`)
    }, { set })
})

test('shimmer: page JSON cannot write free text into a style, nor pass the settings’ ranges', { timeout: 120_000 }, async () => {
  const given = async (settings: object, f: (page: Page) => Promise<void>) =>
    withBlocks('rhea', [{ block: 'shadcn.shimmer', look: 'demo', id: 'b1', edit: (root) => {
      const find = (n: Node): Node | undefined => (n.kind === 'island' ? n : n.children?.map(find).find(Boolean))
      find(root)!.props = { island: 'shadcn-shimmer', settings } as never
    } }], { width: 900, height: 900, top: 24, html: (h) => h.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, '') }, async (page) => {
      const code = MODULES.shimmer!.replace(/export\{(\w+) as default\};?$/, `for (const e of document.querySelectorAll("[data-i=shadcn-shimmer]")) $1(e, JSON.parse(e.dataset.iC || "{}"))`)
      await page.eval(`(() => { ${code} })()`)
      await f(page)
    })
  await given({ color: 'x,red),url(evil.png),var(--y' }, async (page) => {
    const t = await text(page, 0)
    assert.ok(!t.image!.includes('url('), t.image)
    assert.match(t.image!, /gradient/)
  })
  await given({ color: 'nonsense', spread: 16 }, async (page) => assert.ok(!(await text(page, 0)).image!.includes('color-mix(in oklch, currentcolor, currentcolor)')))
  await given({ duration: 1, spread: 9999, angle: 500 }, async (page) => {
    const t = await text(page, 0)
    assert.equal(t.duration, '0.2s')
    assert.match(t.image!, /^linear-gradient\(170deg/)
    assert.match(t.image!, /400px/)
  })
})

test('shimmer once: an owner’s button before Replay does not replay', { timeout: 120_000 }, () =>
  run('shimmer', 'once', async (page, start) => {
    await page.eval(`${SH}[0].insertAdjacentHTML('beforebegin', '<button type="button" id="own">own</button>')`)
    await start()
    const playing = () => page.eval<number>(`${SH}[0].getAnimations().filter((a) => a.playState === 'running').length`)
    await until(async () => (await playing()) === 0, 'it ends')
    await page.eval(`document.getElementById('own').click()`)
    assert.equal(await playing(), 0)
    await page.eval(`document.querySelector('[data-i="shadcn-shimmer"] button:not(#own)').click()`)
    assert.equal(await playing(), 1)
  }, { script: false }))

test('shimmer rtl: the class names read left to right on a right-to-left site', { timeout: 120_000 }, () =>
  run('shimmer', 'rtl', async (page) => {
    assert.deepEqual(await page.eval(`[...document.querySelectorAll('p')].filter((p) => p.textContent.startsWith('dir=')).map((p) => getComputedStyle(p).direction)`), ['ltr', 'ltr'])
  }, { rtl: true }))

for (const style of STYLES)
  test(`scroll-fade ${style}: beside blocks that fill the row, a button and a menu keep their width`, { timeout: 180_000 }, async () => {
    const code = MODULES['scroll-fade']!.replace(/export\{(\w+) as default\};?$/, 'for (const e of document.querySelectorAll("[data-i=shadcn-scroll-fade]")) $1(e, JSON.parse(e.dataset.iC || "{}"))')
    for (const look of ['horizontal', 'rtl'])
      for (const full of ['table', 'progress', 'dropdown-menu'])
        await inside(style, look, [['shadcn.button'], [`shadcn.${full}`], ['shadcn.button']], async (page) => {
          await page.eval(`(() => { ${code} })()`)
          await frames(page)
          const all = await sizes(page)
          for (const i of full === 'dropdown-menu' ? [0, 1, 2] : [0, 2]) assert.ok(all[i]!.w >= all[i]!.max - 1, `${look} ${full}, block ${i}: ${all[i]!.w} of ${all[i]!.max}`)
        }, (h) => h.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, ''))
  })

test('scroll-fade rtl: an owner’s block in a Flip box reads right, with and without script', { timeout: 120_000 }, async () => {
  for (const script of [false, true])
    await withBlocks('rhea', [{ block: 'shadcn.scroll-fade', look: 'rtl', id: 'b1', edit: (root) => {
      owned('rhea', ['shadcn.button'])(root)
      const items = (function find(n: Node): Node | undefined { return n.name === 'Items' ? n : n.children?.map(find).find(Boolean) })(root)!
      items.children = [{ id: 'ownflip', kind: 'box', name: 'Flip', slot: {}, style: { base: { flip: { x: true }, minWidth: 'fit' } }, children: items.children } as never]
    } }], { width: 900, height: 900, top: 24, html: script ? mounted('scroll-fade') : undefined }, async (page) => {
      await frames(page)
      // mirrored an even number of times on the way up is read as written
      const mirrors = await page.eval<number>(`(() => { let e = [...${ITEMS}.querySelectorAll('*')].find((k) => k.childElementCount === 0 && k.textContent.trim()), n = 0; for (; e; e = e.parentElement) if (getComputedStyle(e).transform.startsWith('matrix(-1')) n++; return n })()`)
      assert.equal(mirrors % 2, 0, `script ${script}: ${mirrors}`)
    })
})

// on the site `culm init` makes (centreMaxWidth) a code block has no content width either
for (const style of STYLES)
  test(`scroll-fade ${style}: a progress, a separator and a code block in a row stay visible, and the rest keep their width`, { timeout: 180_000 }, async () => {
    for (const look of ['horizontal', 'rtl'])
      for (const own of ['progress', 'separator', 'code-block'])
        await withBlocks(style, [{ block: 'shadcn.scroll-fade', look, id: 'b1', edit: owned(style, ['shadcn.button'], ['shadcn.table'], [`shadcn.${own}`], ['shadcn.button']) }], { width: 900, height: 900, top: 24, centre: true, html: (h) => h.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, '') }, async (page) => {
          await page.eval(`(() => { ${MODULES['scroll-fade']!.replace(/export\{(\w+) as default\};?$/, 'for (const e of document.querySelectorAll("[data-i=shadcn-scroll-fade]")) $1(e, JSON.parse(e.dataset.iC || "{}"))')} })()`)
          await frames(page)
          const all = await sizes(page)
          assert.ok(all[2]!.w >= 100 && all[2]!.w <= 400, `${look} ${own}: ${all[2]!.w}`)
          for (const i of [0, 3]) assert.ok(all[i]!.w >= all[i]!.max - 1, `${look} ${own}, button ${i}: ${all[i]!.w} of ${all[i]!.max}`)
        })
  })
