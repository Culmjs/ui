// shadcn.date-picker on a built page, with a real mouse and keyboard: core's popover and the calendar's module together.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { openPage, serveDir, type Page } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'

let site: string
let server: Awaited<ReturnType<typeof serveDir>>
let page: Page
const sleep = (n: number) => new Promise((r) => setTimeout(r, n))
// the visitor's clock: 15 December 2026
const CLOCK = `{ const R = Date; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super('2026-12-15T12:00:00') } static now() { return new R('2026-12-15T12:00:00').getTime() } } }`
const picker = (id: string, look: string, more: object = {}) => ({ block: 'shadcn.date-picker', id, look, ...more })

before(async () => {
  site = await blocksSite([picker('demo', 'default'), picker('basic', 'basic'), picker('rtl', 'rtl'), picker('rng', 'range'), { kind: 'form', id: 'fm', props: { formId: 'f' }, children: [picker('dob', 'dob', { posts: 'yes', name: 'birth' })] }], { css: false, appScripts: 13_200 })
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  server = await serveDir(join(site, 'dist'))
  page = await openPage('about:blank', 1280, 900)
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
  await load()
})
after(async () => {
  await page?.close()
  await server?.close()
  if (site) await removeSite(site)
})
async function load() {
  await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
  await sleep(1500)
}

const q = (at: string) => `document.querySelector('[id$="${at}"]')`
const press = async (el: string) => {
  const [x, y] = await page.eval<number[]>(`(()=>{const e=${el};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
  await page.click(x!, y!)
  await sleep(450)
}
const escape = async () => {
  await page.key('Escape', 'Escape', 27)
  await sleep(450)
}
const day = (id: string, iso: string) => `${q(`${id}.panel`)}.querySelector('[data-day="${iso}"] button')`
const read = (id: string) =>
  page.eval<{ words: string; open: boolean; focus: string; month: string; icon: boolean; grey: boolean }>(`(()=>{const t=${q(`${id}.pick`)},p=${q(`${id}.panel`)},a=document.activeElement;return {
    words: t.textContent.trim(), open: p.matches(':popover-open'), focus: a === t ? 'trigger' : a === document.body ? 'BODY' : a.getAttribute('aria-label') || a.textContent.trim() || a.tagName,
    month: p.querySelector('table').getAttribute('aria-label'), icon: [...t.querySelectorAll('svg')].some((s)=>s.checkVisibility()), grey: t.style.color === ''}})()`)

test('the demo opens on this month with the focus on the previous button, stays open after a day, and says it', { timeout: 60_000 }, async () => {
  assert.deepEqual(await read('demo'), { words: 'Pick a date', open: false, focus: 'BODY', month: 'December 2026', icon: true, grey: true })
  await press(q('demo.pick'))
  assert.deepEqual(await read('demo'), { words: 'Pick a date', open: true, focus: 'Go to the Previous Month', month: 'December 2026', icon: true, grey: true })
  await press(day('demo', '2026-12-18'))
  let s = await read('demo')
  assert.deepEqual([s.words, s.open, s.icon, s.grey], ['December 18th, 2026', true, true, false])
  // away to another month, shut, and open again: the chosen day's month
  await press(`${q('demo.panel')}.querySelector('[id$=".m0next"]')`)
  assert.equal((await read('demo')).month, 'January 2027')
  await escape()
  s = await read('demo')
  assert.deepEqual([s.open, s.focus], [false, 'trigger'])
  await press(q('demo.pick'))
  assert.equal((await read('demo')).month, 'December 2026')
  // the same day again takes it back
  await press(day('demo', '2026-12-18'))
  assert.deepEqual([(await read('demo')).words, (await read('demo')).grey], ['Pick a date', true])
  await escape()
})

test('the date of birth shuts on a day, gives the focus back, posts it, and a reset takes it back', { timeout: 60_000 }, async () => {
  await press(q('dob.pick'))
  await press(day('dob', '2026-12-15'))
  const s = await read('dob')
  assert.deepEqual([s.words, s.open, s.focus, s.icon], ['12/15/2026', false, 'trigger', false])
  const posted = () => page.eval<string>(`new FormData(document.querySelector('form')).get('birth')`)
  assert.equal(await posted(), '2026-12-15')
  await page.eval(`document.querySelector('form').reset()`)
  await sleep(200)
  assert.deepEqual([(await read('dob')).words, await posted()], ['Select date', ''])
})

test('the basic picker has its label over the button, and the right-to-left one writes Arabic with Latin digits', { timeout: 60_000 }, async () => {
  assert.ok(await page.eval<boolean>(`[...document.querySelectorAll('span')].find((e) => e.textContent === 'Date').getBoundingClientRect().bottom <= ${q('basic.pick')}.getBoundingClientRect().top`))
  await press(q('rtl.pick'))
  await press(day('rtl', '2026-12-18'))
  assert.equal((await read('rtl')).words, 'ديسمبر 18, 2026')
  await escape()
})

test('the paint of the trigger: the demo stays grey while open and the basic stays as it is; New York (the default here) fills neither', { timeout: 60_000 }, async () => {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  await load()
  const paint = (id: string) => page.eval<[string, string]>(`(()=>{const s=getComputedStyle(${q(`${id}.pick`)});return[s.color,s.backgroundColor]})()`)
  const [demo, basic] = [await paint('demo'), await paint('basic')]
  assert.notEqual(demo[0], basic[0])
  assert.equal(demo[1], basic[1])
  for (const [id, rest] of [['demo', demo], ['basic', basic]] as const) {
    await press(q(`${id}.pick`))
    await page.hover(1, 1)
    await sleep(300)
    const open = await paint(id)
    assert.deepEqual(open, rest, `${id} open`)
    await escape()
  }
})

test('a press on the label presses the button; without the script the panel says nothing of a month', { timeout: 90_000 }, async () => {
  await load()
  await press(`${q('basic.pick')}.closest('[data-i]').parentElement.querySelector(':scope>span')`)
  let s = await read('basic')
  assert.deepEqual([s.open, s.focus], [true, 'Go to the Previous Month'])
  await escape()
  await page.send('Emulation.setScriptExecutionDisabled', { value: true })
  try {
    await load()
    await press(q('demo.pick'))
    const seen = await page.eval<[boolean, string[], string[]]>(`(()=>{const p=${q('demo.panel')};return[p.matches(':popover-open'),[...p.children].map((n)=>getComputedStyle(n).opacity),[...p.querySelectorAll('button')].filter((b)=>b.checkVisibility()&&b.closest('[id$=".m0prev"],[id$=".m0next"]')).map((b)=>b.id)]})()`)
    assert.deepEqual([seen[0], [...new Set(seen[1])], seen[2]], [true, ['0'], []])
    s = await read('demo')
    assert.equal(s.words, 'Pick a date')
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false })
  }
})

test('a range: two months, two presses say both ends, and on a phone every day can be reached', { timeout: 90_000 }, async () => {
  await load()
  assert.equal((await read('rng')).words, 'Jan 20, 2022 - Feb 09, 2022')
  await press(q('rng.pick'))
  await press(day('rng', '2022-01-10'))
  await press(day('rng', '2022-01-15'))
  const s = await read('rng')
  assert.deepEqual([s.words, s.open], ['Jan 10, 2022 - Jan 15, 2022', true])
  await escape()
  // a phone, and one with little height: the button where a scroll leaves it, at the middle, the foot and the head of the window
  try {
    for (const [height, block] of [[844, 'center'], [640, 'center'], [640, 'end'], [640, 'start']] as const) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height, deviceScaleFactor: 1, mobile: false })
    await load()
    await page.eval(`${q('rng.pick')}.scrollIntoView({block:'${block}'}),${q('rng.pick')}.click()`)
    await sleep(450)
    for (const iso of ['2022-01-01', '2022-02-28']) {
      // the panel scrolls inside itself
      const seen = await page.eval<[boolean, number, number, number]>(`(()=>{const b=${day('rng', 'ISO')};b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return[document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b,r.top,r.bottom,innerHeight]})()`.replace('ISO', iso))
      const hit = seen[0] && seen[1] >= 0 && seen[2] <= seen[3]
      assert.ok(hit, `${iso} is out of reach at ${height} ${block}: ${seen}`)
    }
    await escape()
    }
  } finally {
    await page.send('Emulation.clearDeviceMetricsOverride')
  }
})

test('the presets: the panel opens on the select, a choice picks that day, stays open and says both', { timeout: 60_000 }, async () => {
  // its own page: the presets look is its own module, over the other looks' bytes
  const own = await blocksSite([picker('pre', 'presets')], { css: false, appScripts: 14_000 })
  try {
    execFileSync('node', [CULM, 'build'], { cwd: own, stdio: 'pipe' })
    const served = await serveDir(join(own, 'dist'))
    try {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${served.port}/` })
      await sleep(1500)
      await press(q('pre.pick'))
      assert.equal(await page.eval(`document.activeElement.tagName + ' ' + document.activeElement.ariaLabel`), 'SELECT Select')
      // the face over the select is seen, and the month's arrows are inside its border, under it
      assert.deepEqual(await page.eval(`(()=>{const p=${q('pre.panel')},r=(e)=>e.getBoundingClientRect(),face=p.querySelector('[id$=".presetface"]');return [face.checkVisibility(),r(p.querySelector('[id$=".m0prev"]')).top>r(face).bottom]})()`), [true, true])
      // the list itself is the system's: the choice is made as the browser reports one
      await page.eval(`(()=>{const s=${q('pre.preset')}.querySelector('select');s.value='2';s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
      await sleep(450)
      const s = await read('pre')
      assert.deepEqual([s.words, s.open, s.month], ['December 18th, 2026', true, 'December 2026'])
      assert.equal(await page.eval(`${q('pre.preset')}.querySelector('button').textContent.trim()`), 'In 3 days')
      assert.equal(await page.eval(`${day('pre', '2026-12-18')}.closest('td').getAttribute('aria-selected')`), 'true')
      await escape()
      assert.equal((await read('pre')).focus, 'trigger')
    } finally {
      await served.close()
    }
  } finally {
    await removeSite(own)
  }
})

test('the looks with a field: typed words choose a day, a day fills the field, and the time field stands beside its button', { timeout: 90_000 }, async () => {
  // their own page: one more module over the picker's bytes
  const own = await blocksSite([picker('inp', 'input'), picker('nat', 'natural-language'), picker('tim', 'time')], { css: false, appScripts: 15_000 })
  try {
    execFileSync('node', [CULM, 'build'], { cwd: own, stdio: 'pipe' })
    const served = await serveDir(join(own, 'dist'))
    try {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${served.port}/` })
      await sleep(1500)
      const value = (id: string) => page.eval<string>(`${q(`${id}.typed`)}.querySelector('input').value`)
      const note = () => page.eval<string>(`${q('nat.note')}.textContent`)
      const type = async (id: string, words: string) => {
        await page.eval(`(()=>{const i=${q(`${id}.typed`)}.querySelector('input');i.focus();i.value=${JSON.stringify(words)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`)
        await sleep(100)
      }
      assert.deepEqual([await value('inp'), await value('nat'), await value('tim'), await note()], ['May 31, 2025', 'In 2 days', '10:30:00', 'Your post will be published on December 17, 2026.'])
      // the input: typing leaves the words as typed, and the panel opens on the typed month
      await type('inp', 'March 5, 2027')
      await page.key('ArrowDown', 'ArrowDown', 40)
      await sleep(450)
      let s = await read('inp')
      assert.deepEqual([await value('inp'), s.open, s.month], ['March 5, 2027', true, 'March 2027'])
      await press(day('inp', '2027-03-09'))
      s = await read('inp')
      assert.deepEqual([await value('inp'), s.open, s.focus], ['March 09, 2027', false, 'trigger'])
      // natural language: the note follows each keystroke, junk keeps the last date
      await type('nat', 'next week')
      assert.equal(await note(), 'Your post will be published on December 22, 2026.')
      await type('nat', 'next wee')
      assert.equal(await note(), 'Your post will be published on December 22, 2026.')
      await press(q('nat.pick'))
      await press(day('nat', '2026-12-12'))
      assert.deepEqual([await value('nat'), await note(), await page.eval('document.activeElement.tagName')], ['December 12, 2026', 'Your post will be published on December 12, 2026.', 'INPUT'])
      // the time look: the button says the day and shuts the panel, the field is the browser's own
      await press(q('tim.pick'))
      await press(day('tim', '2026-12-18'))
      s = await read('tim')
      assert.deepEqual([s.words, s.open], ['December 18th, 2026', false])
      assert.equal(await page.eval(`(()=>{const i=${q('tim.typed')}.querySelector('input');return i.type+' '+i.ariaLabel+' '+(i.getBoundingClientRect().left>${q('tim.pick')}.getBoundingClientRect().right)})()`), 'time Time true')
    } finally {
      await served.close()
    }
  } finally {
    await removeSite(own)
  }
})
