import test from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from '@culmjs/ui-base'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { selectValues } from '../src/styles/select.ts'
import { centre, clickOn, focusIs, isOpen, press, rect, until, wait, withBlocks, type Where } from './popup-behaviour.ts'
import { runIsland } from './run-island.ts'

// shadcn.select with its module in a real Chrome: where the list opens (Base UI's placement, measured on shadcn's page), what the pointer and the keys do, and what a reader is told.
const trigger = '[id$="b1.trigger"]'
const btn = '[id$="b1.btn"]'
const list = '[id$="b1.list"]'
const panel = '[id$="b1.panel"]'
type Set = Record<string, string | number | boolean>
const select = (look = 'default', set?: Set) => [{ block: 'shadcn.select', look, id: 'b1', ...(set ? { set: set as Record<string, string> } : {}) }]
const run = (style: StyleName, specs: ReturnType<typeof select>, where: Where, f: (page: Page) => Promise<void>) => withBlocks(style, specs, { align: 'start', finish: (html) => runIsland(html, 'select'), ...where }, f)
const open = async (page: Page) => { await clickOn(page, btn); await until(() => isOpen(page, list), 'the list opens'); await wait(200) }
const shut = (page: Page) => until(async () => !(await isOpen(page, list)), 'the list closes')
const shows = (page: Page) => page.eval<string>(`document.querySelector('[id$="b1.val"]').innerText.trim()`)
const rows = (page: Page) => page.eval<string[]>(`[...document.querySelectorAll('${panel} [role=option]')].map((r) => r.textContent.trim())`)
const focused = (page: Page) => page.eval<string>(`document.activeElement.textContent.trim()`)
const lit = (page: Page) => page.eval<string[]>(`[...document.querySelectorAll('${panel} [data-s-x-lit=on]')].map((r) => r.textContent.trim())`)
const row = (words: string) => `[...document.querySelectorAll('${panel} [role=option]')].find((r) => r.textContent.trim() === ${JSON.stringify(words)})`
const at = (page: Page, el: string) => page.eval<{ x: number; y: number }>(`(() => { const r = ${el}.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 } })()`)
const choose = async (page: Page, words: string) => { await page.eval(`${row(words)}.scrollIntoView({ block: 'center' })`); await wait(100); const p = await at(page, row(words)); await page.click(p.x, p.y); await shut(page) }
/** how far the chosen row's middle is from the trigger's */
const offset = (page: Page) => page.eval<number>(`(() => { const t = document.querySelector('${trigger}').getBoundingClientRect(), r = document.querySelector('${panel} [aria-selected=true]').getBoundingClientRect(); return Math.round(r.top + r.height / 2 - t.top - t.height / 2) })()`)
const inside = async (page: Page, height: number) => { const p = await rect(page, panel); assert.ok(p.y >= 0 && p.b <= height, `the list is inside the window: ${p.y}..${p.b} of ${height}`) }

for (const style of STYLES as readonly StyleName[]) {
  const v = selectValues[style]
  const nullItem = style !== 'new-york'

  test(`${style}: the chosen item lies over the trigger, before and after a choice; the trigger shows it`, { timeout: 120_000 }, async () => {
    await run(style, select(), { top: 300 }, async (page) => {
      await open(page)
      assert.deepEqual(await rows(page), [...(nullItem ? ['Select a fruit'] : []), 'Apple', 'Banana', 'Blueberry', 'Grapes', 'Pineapple'])
      assert.equal((await rect(page, panel)).w, (await rect(page, trigger)).w)
      await choose(page, 'Blueberry')
      assert.equal(await shows(page), 'Blueberry')
      assert.ok(await focusIs(page, btn))
      await open(page)
      assert.equal(await offset(page), 0)
      assert.equal(await focused(page), 'Blueberry')
      await page.click(700, 600)
      await shut(page)
    })
  })

  test(`${style}: near the top every choice can be reached; near the bottom the list goes above; popper stands 4 px under`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { value: 'pineapple' }), { top: 40, height: 700 }, async (page) => {
      await open(page)
      await inside(page, 700)
      await choose(page, 'Apple')
      assert.equal(await shows(page), 'Apple')
    })
    await run(style, select('default', { value: 'pineapple' }), { top: 340, height: 400 }, async (page) => {
      await open(page)
      await inside(page, 400)
      assert.equal(Math.round((await rect(page, trigger)).y - (await rect(page, panel)).b), 4)
    })
    await run(style, select('popper'), {}, async (page) => {
      await open(page)
      assert.equal(Math.round((await rect(page, panel)).y - (await rect(page, trigger)).b), 4)
    })
  })

  test(`${style}: 27 zones open with the chosen one over the trigger, grow as they are scrolled and have arrows`, { timeout: 180_000 }, async () => {
    const letters = (words: string, code: string) => (style === 'new-york' ? `${words} (${code})` : words)
    await run(style, select('scrollable', { value: 'gmt' }), { top: 380, height: 800 }, async (page) => {
      await open(page)
      assert.equal((await rows(page)).length, 27)
      assert.equal(await offset(page), 0, JSON.stringify([await rect(page, trigger), await rect(page, panel), await page.eval(`[document.querySelector('${panel}').scrollTop, document.querySelector('${panel}').scrollHeight]`)]))
      await inside(page, 800)
      const shown = (id: string) => page.eval<boolean>(`getComputedStyle(document.querySelector('[id$="b1.${id}"]')).display !== 'none'`)
      assert.equal(await shown('down'), true)
      // the pointer on the arrow scrolls
      const d = await at(page, `document.querySelector('[id$="b1.down"]')`)
      await page.hover(d.x, d.y)
      await until(async () => !(await shown('down')), 'scrolled to the end')
      assert.equal(await shown('up'), true)
      await choose(page, letters('Chile Standard Time', 'CLT'))
      assert.equal(await shows(page), letters('Chile Standard Time', 'CLT'))
      await open(page)
      await inside(page, 800)
      // one line each: a long name does not wrap
      assert.equal(new Set(await page.eval<number[]>(`[...document.querySelectorAll('${panel} [role=option]')].map((r) => r.offsetHeight)`)).size, 1)
    })
  })

  test(`${style}: by keyboard: it opens on the chosen item; arrows, Home, End and letters move; Escape, Tab and Enter close`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { value: 'banana' }), { top: 300 }, async (page) => {
      await page.focusVisible(btn)
      for (const key of ['Enter', 'ArrowDown']) {
        await press(page, key)
        await until(() => isOpen(page, list), `${key} opens`)
        assert.equal(await focused(page), 'Banana')
        assert.deepEqual(await lit(page), ['Banana'])
        await press(page, 'Escape')
        await shut(page)
        assert.ok(await focusIs(page, btn))
      }
      await press(page, 'Enter')
      for (const [key, to] of [['ArrowDown', 'Blueberry'], ['End', 'Pineapple'], ['Home', nullItem ? 'Select a fruit' : 'Apple'], ['g', 'Grapes']] as const) {
        await (key.length === 1 ? page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key }) : press(page, key))
        assert.equal(await focused(page), to, key)
      }
      await press(page, 'Enter')
      await shut(page)
      assert.equal(await shows(page), 'Grapes')
      // a letter on the closed trigger chooses
      await wait(800)
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'p', text: 'p' })
      assert.equal(await shows(page), 'Pineapple')
      await press(page, 'Enter')
      await press(page, 'Tab')
      await shut(page)
    })
  })

  test(`${style}: one lit row after the mouse opened it and an arrow moved; the page is held; a reader is told what is chosen`, { timeout: 120_000 }, async () => {
    await run(style, select('default', { value: 'grapes', label: 'Fruit' }), { top: 300 }, async (page) => {
      const told = () => page.eval<[string, string, string]>(`(() => { const b = document.querySelector('${btn}'); return [b.getAttribute('role'), b.getAttribute('aria-labelledby').split(' ').map((id) => document.getElementById(id).textContent).join(' '), b.getAttribute('aria-expanded')] })()`)
      assert.deepEqual(await told(), ['combobox', 'Fruit Grapes', 'false'])
      await open(page)
      assert.equal((await told())[2], 'true')
      const p = await at(page, row('Banana'))
      await page.hover(p.x, p.y)
      assert.deepEqual(await lit(page), ['Banana'])
      await press(page, 'ArrowDown')
      assert.deepEqual(await lit(page), ['Blueberry'])
      assert.equal(await page.eval(`getComputedStyle(document.documentElement).overflow`), 'hidden')
      assert.deepEqual(await page.eval(`[...document.querySelectorAll('${panel} [role=option]')].filter((r) => r.getAttribute('aria-selected') === 'true').map((r) => r.textContent)`), ['Grapes'])
      assert.equal(await page.eval(`document.querySelector('${panel}').getAttribute('role')`), 'listbox')
      await press(page, 'Escape')
      await shut(page)
      assert.notEqual(await page.eval(`getComputedStyle(document.documentElement).overflow`), 'hidden')
    })
  })

  test(`${style}: groups, label, error, placeholder and items are what the block says`, { timeout: 180_000 }, async () => {
    await run(style, select('groups'), { top: 300 }, async (page) => {
      await open(page)
      assert.deepEqual(await page.eval(`[...document.querySelectorAll('[id*="b1.g"][id$="l"]')].map((e) => e.textContent)`), ['Fruits', 'Vegetables'])
    })
    await run(style, select('default', { label: 'Fruit', invalid: true, placeholder: 'Pick one' }), { top: 300 }, async (page) => {
      const words = (id: string) => page.eval<string>(`document.querySelector('[id$="b1.${id}"]').innerText.trim()`)
      assert.equal(await words('lb'), 'Fruit')
      assert.equal(await words('err'), 'Please select a fruit.')
      assert.equal(await shows(page), 'Pick one')
      assert.deepEqual(await page.eval(`(() => { const b = document.querySelector('${btn}'); return [b.getAttribute('aria-label') ?? b.textContent.trim(), b.getAttribute('aria-labelledby').split(' ').map((id) => document.getElementById(id).textContent).join(' ')] })()`), ['Fruit', 'Fruit Pick one'])
      assert.deepEqual(await page.eval(`(() => { const b = document.querySelector('${btn}'); return [b.getAttribute('aria-invalid'), document.getElementById(b.getAttribute('aria-describedby')).textContent] })()`), ['true', 'Please select a fruit.'])
    })
    // sixteen in one group, and a long word: the list grows to it and the choice stays on the trigger
    const items = [...Array.from({ length: 15 }, (_, i) => `Item ${i + 1}`), 'Antidisestablishmentarianism and the rest of it'].join('\n')
    await run(style, select('default', { items, value: 'item-8' }), { top: 350, height: 900 }, async (page) => {
      await open(page)
      assert.equal(await offset(page), 0)
      // nova and rhea: as wide as the trigger, the words cut; new-york: as wide as its words
      assert.equal((await rect(page, panel)).w > (await rect(page, trigger)).w + 1, style === 'new-york')
      assert.ok(await page.eval(`[...document.querySelectorAll('${panel} [role=option]')].every((r) => r.offsetHeight === ${v.item.h})`))
      assert.equal(await page.eval(`getComputedStyle(document.querySelector('${panel}')).overflowX`) === 'auto', false)
    })
    // typing ignores accents
    await run(style, select('default', { items: 'Ankara\nİzmir\nÉvora' }), {}, async (page) => {
      await open(page)
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'e', text: 'e' })
      assert.equal(await focused(page), 'Évora')
      await wait(800)
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'i', text: 'i' })
      assert.equal(await focused(page), 'İzmir')
    })
    // no label and no placeholder: the button still has a name
    await run(style, select('default', { placeholder: '' }), {}, async (page) => {
      const { nodes } = (await page.send('Accessibility.getFullAXTree')) as { nodes: { role?: { value: string }; name?: { value: string } }[] }
      assert.equal(nodes.find((n) => n.role?.value === 'combobox')!.name!.value, 'Choose one')
    })
    // forced colours: the list has an edge, and the lit row alone an outline
    await run(style, select(), { top: 300 }, async (page) => {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
      await open(page)
      assert.equal(await page.eval(`getComputedStyle(document.querySelector('${panel}')).outlineStyle`), 'solid')
      assert.deepEqual(await page.eval(`[...document.querySelectorAll('${panel} [role=option]')].filter((r) => getComputedStyle(r).outlineStyle !== 'none').map((r) => r.textContent.trim())`), await lit(page))
      assert.equal((await lit(page)).length, 1)
    })
    await run(style, select('default', { disabled: true }), {}, async (page) => {
      await clickOn(page, btn)
      await wait(200)
      assert.equal(await isOpen(page, list), false)
    })
  })
  test(`${style}: two Selects on a page: the second opened over the first leaves the page free; a press on another trigger only closes`, { timeout: 120_000 }, async () => {
    await run(style, [...select(), { block: 'shadcn.select', look: 'default', id: 'b2' }], { top: 100, row: true }, async (page) => {
      const state = () => page.eval<[string, string]>(`[[...document.querySelectorAll(':popover-open')].map((e) => e.id.slice(-7)).join(), document.documentElement.style.overflow]`)
      await open(page)
      await clickOn(page, '[id$="b2.btn"]')
      await wait(300)
      assert.deepEqual(await state(), ['', ''], 'as shadcn: the press behind an open list only closes it')
      // opened over the first without a press (a label, a script): the browser closes the first and tells it late
      await open(page)
      await page.eval(`document.querySelector('[id$="b2.btn"]').click()`)
      await wait(300)
      assert.deepEqual(await state(), ['b2.list', 'hidden'])
      await press(page, 'Escape')
      await wait(300)
      assert.deepEqual(await state(), ['', ''])
    })
  })

  test(`${style}: a long choice and a long placeholder stay on one line, before and after the module starts`, { timeout: 120_000 }, async () => {
    const long = 'A very long choice that does not fit the width of the trigger at all'
    const specs = [...select('default', { items: `${long}\nShort`, value: 'short' }), { block: 'shadcn.select', look: 'default', id: 'b2', set: { placeholder: long, width: 96 as unknown as string } }]
    const heights = (page: Page) => page.eval<number[]>(`[...document.querySelectorAll('[id$=".ph"], [id$=".chosen"]')].map((e) => e.getBoundingClientRect().height).filter(Boolean)`)
    await withBlocks(style, specs, { align: 'start', top: 300 }, async (page) => assert.deepEqual(await heights(page), [20, 20], 'the tree'))
    await run(style, specs, { top: 300 }, async (page) => {
      assert.deepEqual(await heights(page), [20, 20], 'the module changes nothing')
      await open(page)
      await choose(page, long)
      assert.deepEqual(await heights(page), [20, 20], 'the long choice')
    })
  })

  test(`${style}: direction is the page's: on either site, with and without the setting and a name, the list lies over the trigger and the check is at the end of the line`, { timeout: 300_000 }, async () => {
    for (const site of [false, true]) {
      for (const set of [{}, { rtl: true }, { name: 'fruit' }, { rtl: true, name: 'fruit' }] as Set[]) {
        const rtl = site || !!set.rtl
        const what = `${site ? 'right-to-left' : 'left-to-right'} site, ${JSON.stringify(set)}`
        await run(style, select('default', { ...set, value: 'banana' }), { top: 300, rtl: site, form: !!set.name }, async (page) => {
          await clickOn(page, set.name ? 'select' : btn)
          await until(() => isOpen(page, list), 'the list opens')
          await wait(200)
          const t = await rect(page, trigger), p = await rect(page, panel)
          assert.ok(Math.abs(p.x - t.x) <= 1.5 && Math.abs(p.r - t.r) <= 1.5, `${what}: the list ${p.x}..${p.r}, the trigger ${t.x}..${t.r}`)
          const [words, check] = await page.eval<[number[], number[]]>(`(() => { const r = document.querySelector('${panel} [aria-selected=true]'), g = document.createRange(); g.selectNodeContents(r.firstElementChild); const w = g.getBoundingClientRect(), c = r.lastElementChild.getBoundingClientRect(); return [[w.left, w.right], [c.left, c.right]] })()`)
          assert.ok(rtl ? check[1]! <= words[0]! : check[0]! >= words[1]!, `${what}: check ${check}, words ${words}`)
          // the field itself does not move as the module starts
          if (set.name) assert.deepEqual(await page.eval(`(() => { const a = document.querySelector('select').getBoundingClientRect(), b = document.querySelector('${trigger}').getBoundingClientRect(); return [a.x - b.x, a.width - b.width, a.height - b.height] })()`), [0, 0, 0], what)
        })
      }
    }
  })

  test(`${style}: with a name there is one edge, the select's own; disabled shows it`, { timeout: 120_000 }, async () => {
    for (const set of [{ name: 'fruit' }, { name: 'fruit', invalid: true }] as Set[]) {
      await run(style, select('default', set), { top: 300, form: true }, async (page) => {
        assert.deepEqual(await page.eval(`(() => { const t = document.querySelector('${trigger}'), s = t.querySelector('select'); return [getComputedStyle(t).borderRightWidth, getComputedStyle(s).borderRightWidth, s.getBoundingClientRect().right - t.getBoundingClientRect().right] })()`), ['0px', '1px', 0])
      })
    }
    for (const set of [{ disabled: true }, { disabled: true, name: 'fruit' }] as Set[]) {
      await run(style, select('default', set), { form: !!set.name }, async (page) => {
        assert.equal(await page.eval(`getComputedStyle(document.querySelector('${set.name ? 'select' : btn}')).cursor`), 'not-allowed')
      })
    }
  })
  test(`${style}: a second press on the trigger closes a list that stands under it, by mouse and by finger; a press outside returns the focus`, { timeout: 120_000 }, async () => {
    await run(style, select('popper'), { top: 200 }, async (page) => {
      await open(page)
      await clickOn(page, btn)
      await shut(page)
      await wait(300)
      assert.equal(await isOpen(page, list), false, 'it does not open again')
      await open(page)
      await page.click(700, 600)
      await shut(page)
      assert.ok(await focusIs(page, btn))
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const p = await centre(page, btn)
      const tap = async () => { await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(400) }
      await tap()
      assert.equal(await isOpen(page, list), true, 'a tap opens')
      await tap()
      assert.equal(await isOpen(page, list), false, 'a second tap closes')
    })
  })

  test(`${style}: under the trigger the list slides 8 px down and grows from 95 % and leaves without the slide; over it new-york alone fades in and grows`, { timeout: 120_000 }, async () => {
    // the transform of each frame for 200 ms from now: [scale, slide]
    const frames = `new Promise((done) => { const l = document.querySelector('${list}'), seen = [], t0 = performance.now(); const f = () => { const m = new DOMMatrix(getComputedStyle(l).transform); seen.push([m.a, m.f]); performance.now() - t0 < 200 ? requestAnimationFrame(f) : done(seen) }; f() })`
    await run(style, select('popper'), { top: 200 }, async (page) => {
      await page.focusVisible(btn)
      const opening = page.eval<[number, number][]>(`(() => { document.querySelector('${btn}').click(); return ${frames} })()`)
      const [first, ...rest] = await opening
      assert.ok(first![0] < 0.96 && first![1] < -7, `from 95 % and 8 px back: ${first}`)
      assert.ok(rest.some(([a, y]) => a > 0.96 && a < 0.999 && y < -0.5 && y > -7), 'it moves through the middle')
      await wait(300)
      const closing = await page.eval<[number, number][]>(`(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return ${frames} })()`)
      assert.ok(closing.some(([a]) => a > 0.955 && a < 0.995), `it shrinks: ${JSON.stringify(closing.slice(0, 4))}`)
      assert.ok(closing.every(([, y]) => y === 0), `no jump: ${JSON.stringify(closing.slice(0, 4))}`)
    })
    await run(style, select('default', { value: 'banana' }), { top: 300 }, async (page) => {
      await clickOn(page, btn)
      const got = await page.eval(`document.querySelector('${list}').getAnimations().map((a) => [a.effect.getTiming().duration, a.effect.getKeyframes().map((k) => k.opacity + ' ' + k.scale)])`)
      assert.deepEqual(got, style === 'new-york' ? [[150, ['0 0.95', '1 1']]] : [])
    })
  })

  test(`${style}: lines between groups only where the items say so`, { timeout: 120_000 }, async () => {
    for (const [look, lines] of [['scrollable', 0], ['groups', 1], ['rtl', 1], ['default', 0]] as const) {
      await run(style, select(look), { top: 300 }, async (page) => {
        assert.equal(await page.eval(`document.querySelectorAll('[id*="b1.sep"]').length`), lines, look)
      })
    }
  })

  test(`${style}: nova and rhea are no taller than the room under the trigger, new-york as tall as the window allows; a list with room grows as it is scrolled`, { timeout: 180_000 }, async () => {
    await run(style, select('scrollable', { value: 'gmt' }), { top: 300, height: 700 }, async (page) => {
      await open(page)
      const t = await rect(page, trigger), p = await rect(page, panel)
      assert.equal(await offset(page), 0)
      if (style === 'new-york') assert.ok(p.h > 640, `${p.h}`)
      else assert.ok(Math.abs(p.h - (700 - t.b - 9)) <= 1, `${p.h} under a trigger that ends at ${t.b}`)
    })
    // the placeholder's list starts at the trigger and has room over it
    await run(style, select('scrollable'), { top: 400, height: 700 }, async (page) => {
      await open(page)
      const before = (await rect(page, panel)).h
      const p = await centre(page, panel)
      await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: p.x, y: p.y, deltaX: 0, deltaY: 40 })
      await until(async () => (await rect(page, panel)).h > before + 20, `the list grows from ${before}`)
    })
  })

  test(`${style}: on a phone a long word stays in the window: nova and rhea keep the trigger's width, new-york the window's`, { timeout: 120_000 }, async () => {
    await run(style, select('default', { items: `Short\nA very long choice that does not fit the width of the trigger at all, nor of a phone window`, value: 'short' }), { top: 300, width: 390 }, async (page) => {
      await open(page)
      const t = await rect(page, trigger), p = await rect(page, panel)
      assert.ok(p.x >= 0 && p.r <= 390, `${p.x}..${p.r}`)
      if (style !== 'new-york') assert.ok(Math.abs(p.w - t.w) <= 1, `${p.w} against ${t.w}`)
    })
  })

  test(`${style}: the check stands on the chosen row alone; the up arrow scrolls up; PageDown and PageUp go a page; Chosen takes the words; in a popover a press behind the list closes the list alone`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { value: 'Banana' }), { top: 300 }, async (page) => {
      assert.equal(await shows(page), 'Banana', 'by its words')
      await open(page)
      await choose(page, 'Grapes')
      await open(page)
      assert.deepEqual(await page.eval(`[...document.querySelectorAll('${panel} [role=option]')].filter((r) => getComputedStyle(r.lastElementChild).opacity === '1').map((r) => r.textContent.trim())`), ['Grapes'])
    })
    await run(style, select('scrollable', { value: 'clt' }), { top: 300, height: 700 }, async (page) => {
      await open(page)
      const scrolled = () => page.eval<number>(`document.querySelector('${panel}').scrollTop`)
      const before = await scrolled()
      const u = await at(page, `document.querySelector('[id$="b1.up"]')`)
      await page.hover(u.x, u.y)
      await until(async () => (await scrolled()) < before - 40, 'the up arrow scrolls up')
      await page.hover(5, 5)
      await press(page, 'Home')
      const index = () => page.eval<number>(`[...document.querySelectorAll('${panel} [role=option]')].indexOf(document.activeElement)`)
      const key = async (name: string, code: number) => { await page.key(name, name, code) }
      await key('PageDown', 34)
      const down = await index()
      assert.ok(down > 3, `a page down: ${down}`)
      await key('PageUp', 33)
      assert.equal(await index(), 0)
    })
    await run(style, select(), { top: 300 }, async (page) => {
      await page.eval(`(() => { const d = document.createElement('div'); d.popover = 'auto'; d.id = 'dlg'; d.style.cssText = 'width:600px;height:500px'; d.append(document.querySelector('[data-i="shadcn-select"]')); document.body.append(d); d.showPopover() })()`)
      await open(page)
      await page.click(20, 20)
      await shut(page)
      assert.equal(await isOpen(page, '#dlg'), true)
    })
  })

  // the layer behind the open list (a press on it closes the list alone, as shadcn's: driven on its page, New York and Nova, mouse and touch)
  test(`${style}: what lies behind the open list is no control, covers the whole window wherever the Select stands, and a wheel over it moves nothing`, { timeout: 240_000 }, async () => {
    const veil = `document.querySelector('${list}').lastElementChild`
    for (const [where, put] of [
      ['the page', `void 0`],
      ['a scrolling box', `(() => { const d = document.createElement('div'); d.id = 'holder'; d.style.cssText = 'height:120px;width:300px;overflow:auto'; const tall = document.createElement('div'); tall.style.height = '600px'; d.append(island, tall); document.body.prepend(d) })()`],
      ['a clipped card with a transform', `(() => { const d = document.createElement('div'); d.id = 'holder'; d.style.cssText = 'height:60px;width:220px;overflow:hidden;transform:translateZ(0)'; d.append(island); document.body.prepend(d) })()`],
      ['a modal dialog', `(() => { const d = document.createElement('dialog'); d.id = 'holder'; d.style.cssText = 'width:400px;height:300px'; d.append(island); document.body.append(d); d.showModal() })()`],
    ] as const) {
      await run(style, select(), { top: 100 }, async (page) => {
        await page.eval(`(() => { document.body.style.minHeight = '2000px'; const island = document.querySelector('[data-i="shadcn-select"]'); ${put} })()`)
        await open(page)
        const corners = await page.eval<boolean[]>(`[[1, 1], [innerWidth - 2, 1], [1, innerHeight - 2], [innerWidth - 2, innerHeight - 2]].map(([x, y]) => document.elementFromPoint(x, y) === ${veil})`)
        assert.deepEqual(corners, [true, true, true, true], where)
        const moved = () => page.eval<number[]>(`[scrollY, document.querySelector('#holder')?.scrollTop ?? 0]`)
        const before = await moved()
        for (const [x, y] of [[700, 600], [30, 110]] as const) await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: 200 })
        await wait(400)
        assert.deepEqual(await moved(), before, `${where}: the page stands still`)
        // nothing a reader or Tab can reach
        const { result } = (await page.send('Runtime.evaluate', { expression: veil })) as { result: { objectId: string } }
        const { nodes } = (await page.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false })) as { nodes: { ignored: boolean }[] }
        assert.deepEqual([nodes[0]!.ignored, await page.eval(`${veil}.tabIndex`), await page.eval(`${veil}.textContent`)], [true, -1, ''], where)
        // Tab closes the list and goes on: it never lands on the layer
        await press(page, 'Tab')
        await shut(page)
        assert.equal(await page.eval(`document.activeElement === ${veil} || document.querySelector('${list}').contains(document.activeElement)`), false, where)
        await open(page)
        await page.click(700, 600)
        await shut(page)
        assert.equal(await page.eval(`document.querySelector('${list}').children.length`), 3, `${where}: gone with the list`)
      })
    }
  })

  test(`${style}: one Select opened by script right after the other closed leaves the page free`, { timeout: 120_000 }, async () => {
    await run(style, [...select(), { block: 'shadcn.select', look: 'default', id: 'b2' }], { top: 300, row: true }, async (page) => {
      await open(page)
      // in the same task: the first list's `toggle` is still to come
      await page.eval(`(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.querySelector('[id$="b2.btn"]').click() })()`)
      await wait(300)
      assert.equal(await page.eval(`document.documentElement.style.overflow`), 'hidden')
      await press(page, 'Escape')
      await wait(300)
      assert.equal(await page.eval(`document.documentElement.style.overflow`), '')
    })
  })

  test(`${style}: the arrows leave the list's four corners as they are, light and dark`, { timeout: 120_000 }, async () => {
    for (const scheme of ['light', 'dark']) {
      await run(style, select('scrollable', { value: 'gmt' }), { top: 300, height: 700 }, async (page) => {
        await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
        await open(page)
        // the edge alone: no words in the corners, and scrolled to where both arrows show
        await page.eval(`(() => { const p = document.querySelector('${panel}'); for (const c of p.children) c.style.visibility = 'hidden'; p.scrollTop = (p.scrollHeight - p.clientHeight) / 2 })()`)
        // a list with room grows at the first scroll: scroll again once it has
        await wait(300)
        await page.eval(`(() => { const p = document.querySelector('${panel}'); p.scrollTop = (p.scrollHeight - p.clientHeight) / 2 })()`)
        await wait(400)
        assert.deepEqual(await page.eval(`['up', 'down'].map((i) => getComputedStyle(document.querySelector('[id$="b1.' + i + '"]')).display)`), ['flex', 'flex'], 'both arrows show')
        const r = await rect(page, panel)
        const size = v.list.radius + 2
        const corners = async () => {
          const shots: string[] = []
          for (const [x, y] of [[r.x - 1, r.y - 1], [r.r - size + 1, r.y - 1], [r.x - 1, r.b - size + 1], [r.r - size + 1, r.b - size + 1]] as const) shots.push(await page.shot({ x, y, width: size, height: size }))
          return shots
        }
        const shown = await corners()
        await page.eval(`for (const i of ['up', 'down']) document.querySelector('[id$="b1.' + i + '"]').style.visibility = 'hidden'`)
        const hidden = await corners()
        // the strip smooths the same curve a second time, up to 8 levels of 255; a strip that covers the edge (rhea, four round corners on 24 px) is 34 off
        const off = await page.eval<number[]>(`(async (a, b) => { const read = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data }; const out = []; for (let n = 0; n < 4; n++) { const x = await read(a[n]), y = await read(b[n]); let most = 0; for (let k = 0; k < x.length; k++) most = Math.max(most, Math.abs(x[k] - y[k])); out.push(most) } return out })(${JSON.stringify(shown)}, ${JSON.stringify(hidden)})`)
        assert.ok(off.every((d) => d <= 10), `${scheme}: the corners differ by ${off}`)
      })
    }
  })

  test(`${style} with a name: 14 px words, grey while the empty choice stands; right to left they and the chevron change sides`, { timeout: 120_000 }, async () => {
    const look = (page: Page) => page.eval<{ size: string; grey: boolean; left: string; right: string; chevron: number }>(`(() => { const s = document.querySelector('select'), c = getComputedStyle(s), e = document.createElement('i'); e.style.color = 'var(--s-c-shadcn-muted-foreground)'; s.parentElement.append(e); const grey = c.color === getComputedStyle(e).color; e.remove(); const b = s.getBoundingClientRect(), v = document.querySelector('${trigger} svg').getBoundingClientRect(); return { size: c.fontSize, grey, left: c.paddingLeft, right: c.paddingRight, chevron: (v.x - b.x) / b.width } })()`)
    await run(style, select('default', { name: 'fruit' }), { form: true }, async (page) => {
      // the control's colour and paddings are in transition for 150 ms once the module has run
      await wait(400)
      const empty = await look(page)
      assert.deepEqual([empty.size, empty.grey], ['14px', true])
      assert.ok(empty.chevron > 0.5)
      await page.eval(`(() => { const s = document.querySelector('select'); s.selectedIndex = 2; s.dispatchEvent(new Event('change', { bubbles: true })) })()`)
      await until(async () => !(await look(page)).grey, 'the text colour once chosen')
      await page.eval(`document.querySelector('form').reset()`)
      await until(async () => (await look(page)).grey, 'grey again after a reset')
    })
    await run(style, select('default', { name: 'fruit', value: 'banana' }), { form: true }, async (page) => {
      await wait(400)
      assert.equal((await look(page)).grey, false)
    })
    await run(style, select('default', { name: 'fruit', rtl: true } as unknown as Set), { form: true }, async (page) => {
      await wait(400)
      const got = await look(page)
      assert.ok(got.chevron < 0.3, `chevron at ${got.chevron}`)
      assert.ok(parseFloat(got.left) > parseFloat(got.right), `${got.left} and ${got.right}`)
      assert.equal(await page.eval(`getComputedStyle(document.querySelector('select')).direction`), 'rtl')
    })
  })
  // the four things a control laid over another can lose (the review of Combobox): the ring, the keyboard after a press on the chevron, the red invalid edge, right to left; in both schemes, with and without a `name`
  for (const scheme of ['light', 'dark']) {
    for (const [mode, set, where] of [['button', {}, {}], ['field', { name: 'fruit' }, { form: true }], ['right to left', { rtl: true }, {}]] as const) {
      test(`${style} ${scheme} ${mode}: a ring from the keyboard, the keys work after a press on the chevron, invalid is red`, { timeout: 120_000 }, async () => {
        const control = mode === 'field' ? 'select' : btn
        const colours = (page: Page) => page.eval<{ edge: string; red: string; ring: string }>(`(() => { const t = document.querySelector('${trigger}'), c = document.querySelector('${control}'); const box = c.tagName === 'SELECT' ? c : t; const e = document.createElement('i'); e.style.color = 'var(--s-c-shadcn-destructive)'; t.append(e); const red = getComputedStyle(e).color; e.remove(); return { edge: getComputedStyle(box).borderTopColor, red, ring: getComputedStyle(c).boxShadow + ' ' + getComputedStyle(t).boxShadow } })()`)
        const scheme_ = (page: Page) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
        await run(style, select('default', { ...set, width: 200 } as unknown as Set), { top: 300, ...where }, async (page) => {
          await scheme_(page)
          await page.focusVisible(control)
          await wait(400)
          assert.match((await colours(page)).ring, /0px 0px 0px 3px|0px 0px 0px 2px/, 'a ring')
          await page.eval(`document.activeElement.blur()`)
          const t = await rect(page, trigger)
          // where the chevron is drawn
          await page.click(mode === 'right to left' ? t.x + 18 : t.r - 18, t.y + t.h / 2)
          await until(() => isOpen(page, list), 'the list opens')
          await wait(200)
          await press(page, 'ArrowDown')
          await press(page, 'Enter')
          await shut(page)
          assert.ok(await focusIs(page, control), 'the focus is back on the control')
          await press(page, 'ArrowDown')
          await until(() => isOpen(page, list), 'and the keys still open it')
        })
        await run(style, select('default', { ...set, invalid: true } as unknown as Set), { top: 300, ...where }, async (page) => {
          await scheme_(page)
          await wait(400)
          const got = await colours(page)
          // Nova and Rhea draw the dark edge at half strength, as shadcn does
          const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).join()
          assert.equal(rgb(got.edge), rgb(got.red), `${got.edge} against ${got.red}`)
          await page.focusVisible(control)
          await wait(400)
          assert.match((await colours(page)).ring, /0px 0px 0px 3px|0px 0px 0px 2px/, 'its ring')
        })
      })
    }
  }
}

// Press, drag and release, and a struck item: every one by real input (a pointercancel alone is made by script: a mouse cannot be made to send it)
const mouse = (page: Page, type: 'mouseMoved' | 'mousePressed' | 'mouseReleased', p: { x: number; y: number }, buttons: number, button = 'left', modifiers = 0) => page.send('Input.dispatchMouseEvent', { type, ...p, button, buttons, modifiers, clickCount: 1 })
const down = async (page: Page, p: { x: number; y: number }) => { await mouse(page, 'mouseMoved', p, 0); await mouse(page, 'mousePressed', p, 1); await wait(150) }
const up = async (page: Page, p: { x: number; y: number }) => { await mouse(page, 'mouseMoved', p, 1); await mouse(page, 'mouseReleased', p, 0); await wait(200) }

for (const style of STYLES as readonly StyleName[]) {
  const ny = style === 'new-york'

  test(`${style}: the list opens as the mouse goes down; drag and release choose; a plain click chooses nothing`, { timeout: 180_000 }, async () => {
    await run(style, select(), { top: 300 }, async (page) => {
      const t = await centre(page, btn)
      await down(page, t)
      assert.equal(await isOpen(page, list), true, 'open with the button down')
      await up(page, t)
      assert.deepEqual([await isOpen(page, list), await shows(page)], [true, 'Select a fruit'], 'a plain click')
      await page.click(700, 650)
      await shut(page)
      await down(page, t)
      await up(page, await at(page, row('Banana')))
      await shut(page)
      assert.equal(await shows(page), 'Banana')
      // held still, then let go on a row: Base UI chooses after 400 ms, Radix does not
      await down(page, t)
      await wait(500)
      await mouse(page, 'mouseReleased', t, 0)
      await wait(200)
      assert.equal(await isOpen(page, list), ny)
      if (ny) await press(page, 'Escape')
      // let go outside the list, and outside the window: it closes, and the next click works
      for (const away of [{ x: 700, y: 650 }, { x: -20, y: -20 }]) {
        await down(page, t)
        await up(page, away)
        await shut(page)
        await page.click(t.x, t.y)
        assert.equal(await isOpen(page, list), true)
        await press(page, 'Escape')
      }
      await down(page, t)
      await page.eval(`dispatchEvent(new PointerEvent('pointercancel'))`)
      await up(page, await at(page, row('Apple')))
      assert.equal(await shows(page), 'Banana', 'after a cancel the release chooses nothing')
      await press(page, 'Escape')
      for (const [button, buttons, modifiers] of [['right', 2, 0], ['left', 1, 2]] as const) {
        await mouse(page, 'mousePressed', t, buttons, button, modifiers)
        await mouse(page, 'mouseReleased', t, 0, button, modifiers)
        await wait(200)
        assert.equal(await isOpen(page, list), false, `${button} ${modifiers}`)
      }
    })
    await run(style, select('popper'), {}, async (page) => {
      const t = await centre(page, btn)
      await down(page, t)
      await up(page, t)
      assert.equal(await isOpen(page, list), true, 'let go on the trigger it stays open (no light dismiss)')
      await page.click(t.x, t.y)
      await shut(page)
    })
  })

  test(`${style}: a press on a heading leaves Escape working; in a dialog Escape and a press outside close the list alone`, { timeout: 180_000 }, async () => {
    await run(style, select('groups'), { top: 300 }, async (page) => {
      await page.eval(`(() => { const d = document.createElement('dialog'); d.id = 'holder'; d.style.cssText = 'width:400px;height:300px'; d.append(document.querySelector('[data-i="shadcn-select"]')); document.body.append(d); d.showModal() })()`)
      const inDialog = () => page.eval<boolean>(`document.getElementById('holder').open`)
      await open(page)
      const heading = await at(page, `document.querySelector('[id$="b1.g0l"]')`)
      await page.click(heading.x, heading.y)
      await press(page, 'Escape')
      await shut(page)
      assert.equal(await inDialog(), true)
      await open(page)
      await page.click(5, 5)
      await shut(page)
      assert.equal(await inDialog(), true)
    })
  })

  test(`${style}: nothing chosen puts the check on the placeholder's row; a struck item is dimmed and no way chooses it`, { timeout: 180_000 }, async () => {
    const selected = `[...document.querySelectorAll('${panel} [aria-selected=true]')].map((r) => r.textContent.trim())`
    if (!ny)
      await run(style, select(), { top: 300 }, async (page) => {
        await open(page)
        assert.deepEqual(await page.eval(selected), ['Select a fruit'])
      })
    await run(style, select('default', { items: 'Apple\n~~Grapes~~\nMango' }), { top: 300 }, async (page) => {
      await open(page)
      assert.deepEqual(await page.eval(`[${row('Grapes')}.getAttribute('aria-disabled'), getComputedStyle(${row('Grapes')}).opacity]`), ['true', '0.5'])
      const g = await at(page, row('Grapes'))
      await page.click(g.x, g.y)
      assert.equal(await isOpen(page, list), true)
      assert.deepEqual(await lit(page).then((l) => l.includes('Grapes')), false)
      await press(page, 'Home')
      await press(page, 'ArrowDown')
      // nova and rhea have the placeholder's row first; Radix's arrows pass a struck item, Base UI's stop on it
      if (!ny) await press(page, 'ArrowDown')
      assert.equal(await focused(page), ny ? 'Mango' : 'Grapes')
      if (!ny) {
        await press(page, 'Enter')
        assert.equal(await isOpen(page, list), true, 'Enter on it does nothing')
      }
      await press(page, 'Escape')
      await open(page)
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'g', text: 'g' })
      assert.notEqual(await focused(page), 'Grapes', 'typing')
      await press(page, 'Escape')
      await down(page, await centre(page, btn))
      await up(page, g)
      assert.equal(await isOpen(page, list), true, 'released on it')
      assert.equal(await shows(page), 'Select a fruit')
    })
  })

  test(`${style}: at 390 px by touch a tap opens and chooses, a swipe from the trigger opens nothing`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { items: 'Apple\n~~Grapes~~\nMango' }), { top: 300, width: 390 }, async (page) => {
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: true })
      const touch = (type: string, touchPoints: { x: number; y: number }[]) => page.send('Input.dispatchTouchEvent', { type, touchPoints })
      const tap = async (p: { x: number; y: number }) => { await touch('touchStart', [p]); await touch('touchEnd', []); await wait(400) }
      const t = await centre(page, btn)
      await touch('touchStart', [t])
      for (let dy = 10; dy <= 100; dy += 30) await touch('touchMove', [{ x: t.x, y: t.y - dy }])
      await touch('touchEnd', [])
      await wait(400)
      assert.equal(await isOpen(page, list), false, 'a swipe')
      const u = await centre(page, btn)
      await tap(u)
      assert.equal(await isOpen(page, list), true, 'a tap')
      await inside(page, 700)
      await tap(await at(page, row('Grapes')))
      assert.equal(await isOpen(page, list), true)
      await tap(await at(page, row('Mango')))
      await shut(page)
      assert.equal(await shows(page), 'Mango')
    })
  })
}

// read from Chrome's accessibility tree, as a reader gets it: not from the attributes
const axTree = async (page: Page) => ((await page.send('Accessibility.getFullAXTree')) as { nodes: { nodeId: string; parentId?: string; ignored: boolean; role?: { value: string }; name?: { value: string }; value?: { value: unknown }; properties?: { name: string; value: { value: unknown } }[] }[] }).nodes
for (const style of STYLES as readonly StyleName[]) {
  test(`${style}: a reader is told each item's group, and that the list of a named Select is open`, { timeout: 180_000 }, async () => {
    for (const set of [undefined, { name: 'food' }])
      await run(style, select('groups', set), { top: 300, form: !!set }, async (page) => {
        const control = set ? 'select' : btn
        const expanded = async () => (await axTree(page)).filter((n) => !n.ignored && n.properties?.some((p) => p.name === 'expanded')).map((n) => n.properties!.find((p) => p.name === 'expanded')!.value.value)
        assert.deepEqual(await expanded(), [false])
        const open2 = async () => { await clickOn(page, control === btn ? btn : trigger); await until(() => isOpen(page, list), 'the list opens'); await wait(200) }
        await open2()
        const nodes = await axTree(page)
        const by = new Map(nodes.map((n) => [n.nodeId, n]))
        const group = (words: string) => { let n = nodes.find((x) => x.role?.value === 'option' && x.name?.value === words); while (n && n.role?.value !== 'group') n = by.get(n.parentId!); return n?.name?.value }
        assert.deepEqual([group('Apple'), group('Carrot')], ['Fruits', 'Vegetables'])
        assert.deepEqual(await expanded(), [true])
        // still named and still says what is chosen, while the select is a button for this
        const own = async () => (await axTree(page)).find((n) => !n.ignored && n.properties?.some((p) => p.name === 'expanded'))!
        assert.ok((await own()).name?.value, 'named')
        assert.match(JSON.stringify([(await own()).name, (await own()).value]), /Select a fruit/)
        // and back on every way of closing
        for (const close of ['Escape', 'Tab', 'choose', 'outside']) {
          if (!(await isOpen(page, list))) await open2()
          if (close === 'choose') await choose(page, 'Apple')
          else if (close === 'outside') await page.click(700, 650)
          else await press(page, close)
          await shut(page)
          assert.deepEqual(await expanded(), [false], close)
          if (set) assert.equal(await page.eval(`document.querySelector('${control}').getAttribute('role')`), null, close)
        }
      })
  })
}

test('nova: closing the list puts back only what it locked: another style the page set on <html> meanwhile stays', { timeout: 120_000 }, async () => {
  await run('nova', select(), { top: 300 }, async (page) => {
    await open(page)
    await page.eval(`document.documentElement.style.color = 'rgb(1, 2, 3)'`)
    await press(page, 'Escape')
    await shut(page)
    assert.deepEqual(await page.eval(`[document.documentElement.style.color, document.documentElement.style.overflow]`), ['rgb(1, 2, 3)', ''])
  })
})

// a named Select whose placeholder is an item: the native select's option and the list's row are one apart from the other lists
for (const style of ['nova', 'rhea'] as const) {
  test(`${style}: a named Select posts, shows and checks the row chosen, by pointer and by keys, and the placeholder's row again`, { timeout: 180_000 }, async () => {
    await run(style, select('default', { name: 'fruit' }), { top: 300, form: true }, async (page) => {
      const field = 'select'
      const state = () => page.eval<unknown[]>(`(() => { const s = document.querySelector('${field}'), rows = [...document.querySelectorAll('${panel} [role=option]')], words = (r) => r.textContent.trim()
        return [s.options[s.selectedIndex].text, new FormData(s.form).get('fruit'), rows.filter((r) => getComputedStyle(r.lastElementChild).opacity === '1').map(words), rows.filter((r) => r.getAttribute('aria-selected') === 'true').map(words)] })()`)
      const show = async () => { await clickOn(page, trigger); await until(() => isOpen(page, list), 'the list opens'); await wait(200) }
      const banana = ['Banana', 'banana', ['Banana'], ['Banana']]
      const none = ['Select a fruit', '', ['Select a fruit'], ['Select a fruit']]
      await show()
      assert.deepEqual(await state(), none)
      await choose(page, 'Banana')
      assert.deepEqual(await state(), banana, 'by pointer')
      await show()
      await choose(page, 'Select a fruit')
      assert.deepEqual(await state(), none, 'the placeholder again')
      await show()
      await press(page, 'ArrowDown')
      await press(page, 'ArrowDown')
      await press(page, 'Enter')
      await shut(page)
      assert.deepEqual(await state(), banana, 'by keys')
    })
  })
}

for (const style of STYLES as readonly StyleName[]) {
  test(`${style}: a list with no item to choose (all struck, or none written) opens without an error and the keys close it`, { timeout: 180_000 }, async () => {
    for (const items of ['~~Apple~~\n~~Mango~~', ''])
      await run(style, select('groups', { items }), { top: 300 }, async (page) => {
        await page.eval(`window.__bad = []; addEventListener('error', (e) => __bad.push(e.message))`)
        for (const close of ['Escape', 'Tab', 'outside']) {
          await open(page)
          await press(page, 'ArrowDown')
          await press(page, 'Enter')
          if (close === 'outside') await page.click(700, 650)
          else await press(page, close)
          await shut(page)
          assert.ok(await focusIs(page, btn), close)
        }
        assert.deepEqual(await page.eval('window.__bad'), [], items || 'empty')
      })
  })
}
