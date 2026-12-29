// The message scroller's two modules (src/islands/message-scroller.ts and message-replay.ts) on a built site with a real mouse and keyboard: one behaviour a test.
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { apply, createRegistry, memoryStore, type Node } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import ui from '../src/index.ts'
import { LUCIDE } from '../src/blocks/icon-shape.ts'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { SETTLE } from './settle.ts'

const LOOKS = ['demo', 'anchoring', 'group-chat', 'previous-context', 'streaming', 'opening-position', 'load-history', 'animation', 'commands', 'visibility', 'scrollable']
const id = (look: string) => look.replace('-', '')
/** The same site BUILT right to left, beside the left-to-right one: core turns the block's sides at build, which `dir="rtl"` written into a built page does not. */
async function buildRtl(at: string) {
  const [settings, culm] = [await readFile(join(at, 'site.json'), 'utf8'), await readFile(join(at, 'culm.json'), 'utf8')]
  const turned = settings.replace(/"languages": \[\s*\{\s*"code": "en"\s*\}\s*\]/, '"languages": [{ "code": "ar", "dir": "rtl" }]')
  assert.notEqual(turned, settings)
  await writeFile(join(at, 'site.json'), turned)
  await writeFile(join(at, 'culm.json'), culm.replace('"out":"dist"', '"out":"dist-rtl"'))
  execFileSync('node', [CULM, 'build'], { cwd: at, stdio: 'pipe' })
  await writeFile(join(at, 'site.json'), settings)
  await writeFile(join(at, 'culm.json'), culm)
  const html = await readFile(join(at, 'dist-rtl/index.html'), 'utf8')
  assert.match(html, /<html[^>]*dir="rtl"/)
  return html
}
const block = (look: string) => ({ block: 'shadcn.message-scroller', id: id(look), look })
/** New York's transcript padding; a turn settles under it, the one before peeking 64 px (read from the live page) */
const PAD = 24

let site: string
let rtlPage: string
let server: Awaited<ReturnType<typeof serveDir>>
let page: Awaited<ReturnType<typeof openPage>>

before(async () => {
  // all eleven looks on one page are over every ceiling; a look alone is not (the last test)
  site = await blocksSite(LOOKS.map(block), { css: false, appScripts: 48_000 })
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  rtlPage = await buildRtl(site)
  server = await serveDir(join(site, 'dist'))
  page = await openPage('about:blank', 1280, 900)
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
})
after(async () => {
  await page?.close()
  await server?.close()
  if (site) await removeSite(site)
})

const q = (at: string) => `document.querySelector('[id$="-${at}"]')`
const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
let visit = 0
async function load() {
  await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/?${++visit}` })
  await until(`location.search === '?${visit}' && ${q('scrollable.body')}?.getAttribute('role') === 'log' && ${q('visibility.body')}?.getAttribute('role') === 'log'`)
}
// a menu held to its button follows a scroll a frame later: scroll, settle, then measure
async function point(expression: string) {
  await page.eval(`(${expression}).scrollIntoView({block:'center'})`)
  await page.eval(SETTLE)
  return page.eval<number[]>(`(r=>[r.x+r.width/2,r.y+r.height/2])((${expression}).getBoundingClientRect())`)
}
async function press(expression: string) {
  const [x, y] = await point(expression)
  await page.click(x, y)
  await page.eval(SETTLE)
}
const click = (at: string) => press(q(at))
async function pick(menu: string, words: string) {
  await until(`${q(menu)}.offsetHeight > 0`)
  await page.eval(SETTLE)
  await press(`[...${q(menu)}.querySelectorAll('button')].find(b=>b.textContent.includes(${JSON.stringify(words)}))`)
}
const messages = (look: string) => `[...${q(id(look) + '.body')}.children].filter(m=>!m.id.endsWith('.empty')&&m.offsetHeight)`
const count = (look: string) => page.eval<number>(`${messages(look)}.length`)
const words = (at: string) => page.eval<string>(`${q(at)}.textContent.trim()`)
const off = (at: string) => page.eval<boolean>(`${q(at)}.disabled`)
const topOf = (look: string, n: number) => page.eval<number>(`${messages(look)}.at(${n}).getBoundingClientRect().top-${q(id(look) + '.body')}.getBoundingClientRect().top`)
// (a jump scrolls smoothly: wait for it to arrive)
async function near(look: string, n: number, want: number) {
  await retryUntil(async () => {
    const got = await topOf(look, n)
    assert.ok(Math.abs(got - want) <= 2, `${look}: message ${n} at ${got}, not ${want}`)
  }, Date.now() + 3000, 50)
}
const atEnd = (look: string) => `(v=>v.scrollHeight-v.clientHeight-v.scrollTop<2)(${q(id(look) + '.body')})`
const visibility = (at: string) => `getComputedStyle(${q(at)}).visibility`
const clean = async () => assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')

test('a transcript with a status line opens at the top and says where the reader is', async () => {
  await load()
  assert.equal(await page.eval(`${q('scrollable.body')}.scrollTop`), 0)
  assert.equal(await words('scrollable.status'), 'You are at the top. You can only scroll down.')
  const gap = await page.eval<number[]>(`(([b,v,c])=>[v.bottom-b.bottom,(b.x+b.width/2)-(c.x+c.width/2)])([${q('scrollable.body')},${q('scrollable.viewport')},${q('scrollable.card')}].map(e=>e.getBoundingClientRect()))`)
  assert.deepEqual(gap.map(Math.round), [0, 0], 'the jump button takes no room from the transcript')
  assert.match(await page.eval<string>(`${q('scrollable.body')}.style.maskImage`), /gradient/, 'more below fades')
  await page.eval(`${q('scrollable.body')}.scrollTop = 100`)
  await until(`${q('scrollable.status')}.textContent.trim() === 'You can scroll both ways.'`)
  await clean()
})

test('the jump button goes to the end, then hides, and the fade goes with it', async () => {
  await load()
  await until(`${visibility('scrollable.latest')} === 'visible'`)
  await click('scrollable.latest')
  await until(atEnd('scrollable'))
  await until(`${visibility('scrollable.latest')} === 'hidden'`)
  assert.equal(await words('scrollable.status'), 'You are at the bottom. You can only scroll up.')
  assert.equal(await page.eval(`${q('scrollable.body')}.style.maskImage`), '')
})

const add = (where: 'append' | 'prepend') => page.eval(`(()=>{const v=${q('scrollable.body')},n=v.lastElementChild.cloneNode(true);n.removeAttribute('id');for(const c of n.querySelectorAll('[id]'))c.removeAttribute('id');v.${where}(n)})()`)

test('new text is followed at the end, and not while the reader is above', async () => {
  await load()
  await page.eval(`${q('scrollable.body')}.scrollTop = 1e6`)
  await until(`${visibility('scrollable.latest')} === 'hidden'`)
  await add('append')
  await until(atEnd('scrollable'))
  await page.eval(`${q('scrollable.body')}.scrollTop = 100`)
  await until(`${visibility('scrollable.latest')} === 'visible'`)
  await add('append')
  await page.eval(SETTLE)
  assert.equal(await page.eval(`${q('scrollable.body')}.scrollTop`), 100)
})

test('text put in above keeps what is read where it is', async () => {
  await load()
  await page.eval(`(window.__kept = ${q('scrollable.body')}.children[1], ${q('scrollable.body')}.scrollTop = 100)`)
  await page.eval(SETTLE)
  const where = () => page.eval<number>(`window.__kept.getBoundingClientRect().top - ${q('scrollable.body')}.getBoundingClientRect().top`)
  const before = await where()
  await add('prepend')
  await page.eval(SETTLE)
  assert.ok(Math.abs((await where()) - before) <= 1, `moved ${(await where()) - before}`)
})

test('the jump menu goes to the turn its row names, also after the rows are reordered', async () => {
  await load()
  assert.ok(await page.eval(atEnd('commands')), 'opens at the newest')
  await click('commands.jump')
  await pick('commands.jumpmenu', 'What should I compare')
  await near('commands', 2, PAD)
  await load()
  await page.eval(`(m=>{const b=m.querySelectorAll('button');b[0].closest('[id$="${'.jumpmenu'}"] > *').before(b[2].closest('[id$=".jumpmenu"] > *'))})(${q('commands.jumpmenu')})`)
  await click('commands.jump')
  await pick('commands.jumpmenu', 'Can you turn that')
  await near('commands', 4, PAD)
})

test('the outline opens under the pointer, stays on a click and goes to a turn', async () => {
  await load()
  const [x, y] = await point(q('visibility.rail'))
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  await until(`${q('visibility.railmenu')}.offsetHeight > 0`)
  await page.click(x, y)
  await page.eval(SETTLE)
  assert.ok(await page.eval(`${q('visibility.railmenu')}.offsetHeight > 0`), 'the click does not close it')
  await pick('visibility.railmenu', 'What was the customer impact?')
  await near('visibility', 2, PAD)
  const bars = await page.eval<string[]>(`[...document.querySelectorAll('[id*="-visibility.bar"]')].map(b=>b.style.opacity)`)
  assert.equal(bars.filter((o) => o === '1').length, 1, 'one bar is the current turn')
})

test('the three position tabs open the transcript at the start, the end and the last turn', async () => {
  await load()
  const top = () => page.eval<number>(`${q('openingposition.body')}.scrollTop`)
  const last = await top()
  assert.ok(last > 0, 'opens at the last turn')
  const chosen = () => page.eval<string[]>(`[...${q('openingposition.choices')}.querySelectorAll('button')].filter(b=>b.offsetHeight&&getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)').map(b=>b.textContent.trim())`)
  assert.deepEqual(await chosen(), ['last-anchor'])
  await click('openingposition.pos1')
  assert.equal(await top(), 0)
  assert.deepEqual(await chosen(), ['start'])
  assert.equal(await page.eval('document.activeElement.textContent.trim()'), 'start')
  await click('openingposition.pos2')
  assert.ok(await page.eval(atEnd('opening-position')))
  await click('openingposition.pos3')
  assert.ok(Math.abs((await top()) - last) <= 1)
})

test('Send adds the written message, streams the reply after it, and waits for it', async () => {
  await load()
  assert.equal(await count('demo'), 0)
  assert.ok(!(await off('demo.reload')) && (await off('streaming.reload')), 'as shadcn: the demo’s Restart is on, the stream’s waits')
  await click('demo.send')
  assert.equal(await count('demo'), 1)
  assert.ok(await off('demo.send'))
  await until(`${messages('demo')}.length === 2`)
  const early = await page.eval<number>(`${messages('demo')}[1].textContent.length`)
  await until(`!${q('demo.send')}.disabled`)
  assert.ok(early < (await page.eval<number>(`${messages('demo')}[1].textContent.length`)), 'it streams')
  assert.match(await words('demo.body'), /arrive, so users always see/)
  assert.match(await words('demo.draft'), /^Okay, but when someone/)
  await near('demo', 0, PAD)
  await click('demo.send')
  await until(`!${q('demo.send')}.disabled`)
  await near('demo', 2, PAD + 64)
  await clean()
})

test('after the last message Send is off and the draft says so; Restart starts over', async () => {
  await load()
  for (let i = 0; i < 4; i++) {
    await click('demo.send')
    if (i < 3) await until(`!${q('demo.send')}.disabled`)
  }
  await until(`${q('demo.draft')}.textContent.trim() === 'No messages queued. Reset the conversation.'`)
  assert.ok(await off('demo.send'))
  await until(`!${q('demo.reload')}.disabled`)
  await click('demo.reload')
  assert.equal(await count('demo'), 0)
  assert.match(await words('demo.draft'), /^I'm building/)
  assert.ok(await page.eval(`${q('demo.empty')}.offsetHeight > 0`))
})

test('Restart waits while a reply is on its way, and a screen reader hears the transcript is busy', async () => {
  await load()
  await click('demo.send')
  await until(`${q('demo.body')}.getAttribute('aria-busy') === 'true'`)
  assert.ok(await off('demo.reload'))
  await until(`!${q('demo.send')}.disabled`)
  assert.equal(await page.eval(`${q('demo.body')}.getAttribute('aria-busy')`), 'false')
  assert.ok(!(await off('demo.reload')))
})

test('anchoring: a press adds one message, and the chosen role’s turn goes under the top', async () => {
  await load()
  await click('anchoring.send')
  await click('anchoring.send')
  await click('anchoring.send')
  assert.equal(await count('anchoring'), 3)
  await near('anchoring', 2, PAD + 64)
  await click('anchoring.role2')
  assert.equal(await page.eval(`${q('anchoring.role2on')}.offsetHeight > 0 && !${q('anchoring.role2')}.offsetHeight`), true)
  assert.equal(await count('anchoring'), 0, 'the other role starts over')
  await click('anchoring.send')
  await click('anchoring.send')
  await near('anchoring', 1, PAD + 64)
})

test('group chat: the marker, then the written reply, then nothing more', async () => {
  await load()
  await click('groupchat.act')
  await near('group-chat', -1, PAD + 64)
  assert.equal(await words('groupchat.act'), 'Send Message as Rocky')
  const marker = `${messages('group-chat')}[3]`
  const stands = await topOf('group-chat', 3)
  assert.ok(await page.eval(`getComputedStyle(${marker}).display === 'grid' && ${marker}.firstElementChild.offsetWidth > 40`), 'the marker stands between its two lines')
  await click('groupchat.act')
  assert.equal(await count('group-chat'), 5)
  await near('group-chat', 3, stands)
  assert.ok(await off('groupchat.act'))
})

test('the jump button pressed while a reply streams takes up following to the reply’s end', async () => {
  await load()
  await click('demo.send')
  await until(`!${q('demo.send')}.disabled`)
  await click('demo.send')
  await until(`${q('demo.latest')}.style.visibility === 'visible'`)
  await click('demo.latest')
  await until(`!${q('demo.send')}.disabled`)
  await until(atEnd('demo'))
  assert.equal(await page.eval(`${q('demo.latest')}.style.visibility`), 'hidden')
})

test('a conversation that fits opens from the top, as last-anchor falls back to the end', async () => {
  await load()
  // at the end, which here cuts no word: the first message's top is still inside the card
  assert.ok(await page.eval(atEnd('group-chat')))
  assert.ok(await page.eval(`${q('groupchat.body')}.scrollTop < ${PAD}`))
})

test('what grows without new words, as a picture does, is followed', async () => {
  await load()
  assert.ok(await page.eval(atEnd('commands')))
  await page.eval(`${messages('commands')}.at(-1).style.paddingBottom = '150px'`)
  await until(atEnd('commands'))
})

test('a reply keeps its links and bold words while it streams and after Restart; its picture waits for the words', async () => {
  await load()
  const reply = `${q('demo.body')}.children[2]`
  await page.eval(`(${reply}).querySelector('p').innerHTML = 'See <a href="#x">the <b>notes</b></a> ' + 'and more '.repeat(30); (${reply}).querySelector('p').parentElement.insertAdjacentHTML('beforeend', '<img alt="" width="10" height="10">')`)
  const html = await page.eval<string>(`(${reply}).querySelector('p').innerHTML`)
  await click('demo.send')
  await until(`(${reply}).offsetHeight > 0`)
  assert.equal(await page.eval(`(${reply}).querySelector('img').style.visibility`), 'hidden')
  await until(`!${q('demo.send')}.disabled`)
  assert.equal(await page.eval(`(${reply}).querySelector('p').innerHTML.replace(/ style="[^"]*"/g, '')`), html.replace(/ style="[^"]*"/g, ''))
  assert.equal(await page.eval(`(${reply}).querySelector('img').style.visibility`), '')
  await click('demo.reload')
  assert.equal(await page.eval(`(${reply}).querySelector('a b').textContent`), 'notes')
})

test('a long link wraps inside the card', async () => {
  await load()
  const reply = `${q('demo.body')}.children[2]`
  await page.eval(`(${reply}).querySelector('p').textContent = 'https://example.com/' + 'a'.repeat(200)`)
  await click('demo.send')
  await until(`!${q('demo.send')}.disabled`)
  assert.ok(await page.eval(`(v=>v.scrollWidth <= v.clientWidth)(${q('demo.body')})`))
  assert.ok(await page.eval(`(p=>p.scrollWidth <= p.clientWidth + 1 && p.getBoundingClientRect().right <= ${q('demo.body')}.getBoundingClientRect().right)((${reply}).querySelector('p'))`))
})

test('a scrollbar’s room is kept from the first press', async () => {
  await load()
  await click('streaming.send')
  assert.equal(await page.eval(`getComputedStyle(${q('streaming.body')}).scrollbarGutter`), 'stable')
})

test('at rest the cards, the composer and the controls are shadcn’s', async () => {
  await load()
  const box = (at: string) => page.eval<number[]>(`(r=>[r.x,r.width,r.height])(${q(at)}.getBoundingClientRect())`)
  for (const look of LOOKS) assert.equal((await box(id(look) + '.card'))[1], 384, look)
  assert.equal((await box('demo.emptyicon'))[1], 40)
  // two lines of the draft whatever it says: the composer keeps its height when the draft changes
  const tall = async () => (await box('demo.compose'))[2]
  assert.equal(await tall(), 102)
  await click('demo.send')
  await until(`!${q('demo.send')}.disabled`)
  assert.equal(await tall(), 102)
  await click('demo.plus')
  await until(`${q('demo.plusmenu')}.offsetHeight > 0`)
  assert.deepEqual(await page.eval(`[...${q('demo.plusmenu')}.querySelectorAll('button')].map(b=>b.textContent.trim())`), ['Add Photos & Files', 'Create Image', 'Deep Research', 'Web Search'])
  // the role toggles stand alone beside a round arrow; the tabs fill their row; the peek's value stands before its slider
  assert.deepEqual((await box('anchoring.send')).slice(1), [32, 32])
  assert.equal((await box('openingposition.choices'))[1], 334) // the card's 382 less New York's padding
  assert.ok((await box('previouscontext.extra'))[0] < (await box('previouscontext.track'))[0])
  assert.ok(await off('animation.reload'))
  // the preset's select is 80 px, and as wide as its words and chevron after another choice
  assert.equal((await box('animation.preset'))[1], 80)
  await click('animation.preset')
  await pick('animation.presetmenu', 'Spring Bounce')
  const [x, w] = await box('animation.preset')
  const [cx, cw] = await box('animation.preseti')
  assert.ok(w > 100 && cx + cw <= x + w - 8, `${w}`)
})

test('a reader who scrolls up while a reply streams is not pulled back', async () => {
  await load()
  await click('streaming.send')
  await until(`!${q('streaming.send')}.disabled`)
  await click('streaming.send')
  // the second reply has begun to arrive
  await until(`${messages('streaming')}.length === 4 && ${messages('streaming')}[3].textContent.trim() !== ''`)
  await page.eval(`(v=>(v.dispatchEvent(new WheelEvent('wheel')), v.scrollTop = 0))(${q('streaming.body')})`)
  await new Promise((r) => setTimeout(r, 600))
  assert.equal(await page.eval(`${q('streaming.body')}.scrollTop`), 0)
})

// a word that arrives between a reader's scroll and its scroll event must not take them back: written in one task, as the two can fall in one frame
test('a word that arrives just as the reader scrolls up does not pull them back', async () => {
  await load()
  await click('streaming.send')
  await until(`!${q('streaming.send')}.disabled`)
  assert.ok(await page.eval(`(v=>v.scrollTop>50)(${q('streaming.body')})`))
  await page.eval(SETTLE)
  await page.eval(`(v=>(v.dispatchEvent(new WheelEvent('wheel')), v.scrollTop = 0, v.lastElementChild.append(' more')))(${q('streaming.body')})`)
  await new Promise((r) => setTimeout(r, 600))
  assert.equal(await page.eval(`${q('streaming.body')}.scrollTop`), 0)
})

test('a reply starts about a second after its question', async () => {
  await load()
  await click('demo.send')
  const from = Date.now()
  await until(`${messages('demo')}.length === 2`)
  assert.ok(Date.now() - from < 2500, `${Date.now() - from} ms`)
})

test('the outline marks the turn being read, in its bar and its row, and a pointer that leaves closes it', async () => {
  await load()
  const marked = () => page.eval<string[]>(`[[...${q('visibility.rail')}.querySelectorAll('svg')].map(b=>b.style.opacity).join(), [...${q('visibility.railmenu')}.querySelectorAll('button')].map(b=>b.getAttribute('aria-current')).join()]`)
  await page.eval(`(v=>v.scrollTop=0)(${q('visibility.body')})`)
  await until(`${q('visibility.rail')}.querySelector('svg').style.opacity === '1'`)
  await page.eval(`(v=>v.scrollTop=v.scrollHeight)(${q('visibility.body')})`)
  await until(`${q('visibility.rail')}.querySelector('svg').style.opacity !== '1'`)
  const [bars, rows] = await marked()
  assert.ok(bars.endsWith(',1') && rows === ',,,location', `${bars} ${rows}`)
  const [x, y] = await point(q('visibility.rail'))
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
  await until(`${q('visibility.railmenu')}.matches(':popover-open')`)
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 })
  await until(`!${q('visibility.railmenu')}.matches(':popover-open')`)
})

test('the jump button gives the focus to the transcript, which has the title’s name', async () => {
  await load()
  await click('scrollable.latest')
  assert.equal(await page.eval(`document.activeElement === ${q('scrollable.body')}`), true)
  assert.equal(await page.eval(`${q('scrollable.body')}.getAttribute('aria-label')`), 'Scroll Status')
})

test('Send is the style’s primary button with an arrow up', async () => {
  await load()
  const drawn = await page.eval<string[]>(`(b=>[getComputedStyle(b).backgroundColor, getComputedStyle(${q('demo.latest')}).backgroundColor, b.querySelector('path').getBoundingClientRect().height > 0 && b.querySelector('path').getAttribute('d')])(${q('demo.send')})`)
  assert.notEqual(drawn[0], drawn[1])
  assert.ok(drawn[2].startsWith(LUCIDE['arrow-up'].d.slice(0, 20)), drawn[2])
})

test('the slider says how much of the reply before stays, by keys and by a press on the track', async () => {
  await load()
  assert.ok(await page.eval(atEnd('previous-context')), 'opens at its end')
  await click('previouscontext.thumb')
  await page.key('End', 'End', 35)
  assert.equal(await words('previouscontext.extra'), '128px')
  await page.key('ArrowLeft', 'ArrowLeft', 37)
  assert.equal(await words('previouscontext.extra'), '127px')
  const r = await page.eval<number[]>(`(r=>[r.left,r.right,r.top+r.height/2])(${q('previouscontext.track')}.getBoundingClientRect())`)
  await page.click(r[0] + 1, r[2])
  assert.equal(await words('previouscontext.extra'), '64px')
  await page.click(r[1] - 1, r[2])
  assert.equal(await words('previouscontext.extra'), '128px')
  await click('previouscontext.send')
  await near('previous-context', 2, 172)
})

test('streaming follows the end once the reply passes it', async () => {
  await load()
  await click('streaming.send')
  await until(`!${q('streaming.send')}.disabled`)
  await click('streaming.send')
  await until(`!${q('streaming.send')}.disabled`)
  assert.ok(await page.eval(atEnd('streaming')))
})

test('load history puts the earlier messages above, keeps the place, once', async () => {
  await load()
  const before = await topOf('load-history', 0)
  const first = await page.eval<string>(`${messages('load-history')}[0].id`)
  await click('loadhistory.act')
  assert.equal(await count('load-history'), 11)
  assert.equal(await words('loadhistory.act'), 'History Loaded')
  assert.ok(await off('loadhistory.act'))
  const kept = await page.eval<number>(`document.getElementById(${JSON.stringify(first)}).getBoundingClientRect().top-${q('loadhistory.body')}.getBoundingClientRect().top`)
  assert.ok(Math.abs(kept - before) <= 1, `moved ${kept - before}`)
  await click('loadhistory.reload')
  assert.equal(await count('load-history'), 6)
})

test('a sent message comes in by the chosen preset, and the check mark is on it', async () => {
  await load()
  const frames = async () => {
    const [x, y] = await point(q('animation.send'))
    await page.click(x, y)
    return page.eval<string>(`JSON.stringify(document.getAnimations().flatMap(a=>a.effect.getKeyframes()).filter(k=>k.translate))`)
  }
  for (const [name, start] of [['Slide Side', '18px'], ['Pop', '0px 6px'], ['Blur Fade', 'blur(4px)']]) {
    await click('animation.preset')
    await pick('animation.presetmenu', name)
    assert.equal(await words('animation.preset'), name)
    assert.ok(await page.eval(`${q('animation.presetcheck')}.parentElement.textContent.includes(${JSON.stringify(name)})`))
    assert.ok((await frames()).includes(start), name)
    await until(`!${q('animation.send')}.disabled`)
    await click('animation.reload')
  }
})

test('reduced motion: nothing animates in and the jump is at once', async () => {
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  try {
    await load()
    const [x, y] = await point(q('animation.send'))
    await page.click(x, y)
    assert.equal(await page.eval(`${q('animation.body')}.getAnimations({subtree:true}).length`), 0)
    await click('scrollable.latest')
    assert.ok(await page.eval(atEnd('scrollable')))
  } finally {
    await page.send('Emulation.setEmulatedMedia', { features: [] })
  }
})

test('nothing in a card moves or changes size when its module starts', async () => {
  const boxes = () =>
    page.eval<string[]>(`[...document.querySelectorAll('[id$=".card"]')].flatMap(c=>[...c.querySelectorAll('[id$=".head"] [id],[id$=".foot"] [id]')].filter(e=>e.offsetHeight&&!e.closest('[popover]')).map(e=>{const r=e.getBoundingClientRect(),o=c.getBoundingClientRect();return[e.id,r.x-o.x,r.y-o.y,r.width,r.height].map(v=>typeof v==='number'?Math.round(v):v).join(' ')+' '+getComputedStyle(e).opacity}))`)
  // the messages' own x and width too: a scrollbar that comes or goes narrows them (run with CULM_CHROME_ARGS="" to have bars)
  const widths = () => page.eval<string[]>(`[...document.querySelectorAll('[id$=".body"] > [id]')].filter(m=>m.offsetWidth).map(m=>m.id+' '+Math.round(m.getBoundingClientRect().x)+' '+m.offsetWidth)`)
  await load()
  await page.eval(SETTLE)
  const on = await boxes()
  const wide = await widths()
  await page.send('Emulation.setScriptExecutionDisabled', { value: true })
  try {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/?still` })
    await until(`location.search === '?still' && document.readyState === 'complete'`)
    assert.deepEqual(on, await boxes())
    assert.deepEqual(wide, await widths())
    // without script: the transcript scrolls, no jump button
    assert.equal(await page.eval(`getComputedStyle(${q('scrollable.body')}).overflowY`), 'auto')
    // gap message-scroller-gutter: shadcn reserves the scrollbar's room (scrollbar-gutter-stable) and a block cannot say so; fails when core writes it
    assert.equal(await page.eval(`getComputedStyle(${q('scrollable.body')}).scrollbarGutter`), 'auto')
    assert.equal(await page.eval(`${q('scrollable.latest')}.offsetHeight`), 0)
  } finally {
    await page.send('Emulation.setScriptExecutionDisabled', { value: false })
  }
})

test('forced colours show which tab is chosen and how far the slider is', async () => {
  await load()
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  try {
    const edge = (at: string) => page.eval<string>(`(c=>c.borderTopWidth+' '+c.borderTopColor)(getComputedStyle(${q(at)}))`)
    assert.notEqual(await edge('openingposition.pos3on'), await edge('openingposition.pos1'), 'the chosen tab has an edge the others have not')
    assert.match(await edge('previouscontext.fill'), /^2px (?!rgba\(0, 0, 0, 0\))/, 'the filled part is solid')
    assert.match(await edge('previouscontext.rail'), /^1px /, 'the rail is an outline')
  } finally {
    await page.send('Emulation.setEmulatedMedia', { features: [] })
  }
})

test('the chosen tab is as wide as it was before it was chosen', async () => {
  await load()
  const width = (at: string) => page.eval<number>(`${q(at)}.getBoundingClientRect().width`)
  const was = await width('openingposition.pos1')
  await click('openingposition.pos1')
  assert.equal(await width('openingposition.pos1on'), was)
})

test('a screen reader hears a name on every control, which pill is pressed and what the slider holds', async () => {
  await load()
  await page.send('Accessibility.enable')
  const { nodes } = (await page.send('Accessibility.getFullAXTree')) as { nodes: { ignored: boolean; role?: { value: string }; name?: { value: string }; properties?: { name: string; value: { value: unknown } }[] }[] }
  const of = (role: string) => nodes.filter((n) => !n.ignored && n.role?.value === role)
  assert.deepEqual(of('button').filter((n) => !n.name?.value), [], 'no nameless button')
  const pressed = of('button').filter((n) => n.properties?.some((p) => p.name === 'pressed' && String(p.value.value) === 'true')).map((n) => n.name!.value)
  assert.deepEqual(pressed.sort(), ['User', 'last-anchor'])
  assert.deepEqual(of('slider').map((n) => n.name?.value), ['Previous message peek'])
  assert.equal(of('log').length, LOOKS.length)
})

test('a turn the owner adds with core’s own insert operation is a turn: it is answered, and it is where the transcript opens', { timeout: 120_000 }, async () => {
  const own = await blocksSite([block('streaming'), block('opening-position')], { css: false, appScripts: 48_000 })
  try {
    const project = await openProject(own)
    const registry = createRegistry({ limits: { appScripts: 48_000 } })
    registry.use(ui)
    const doc = project.loaded.doc!
    const find = (n: Node, id: string): Node | undefined => (n.id === id ? n : n.children?.map((c) => find(c, id)).find(Boolean))
    // a copy of one of the block's messages with the owner's words and no ids: core names the new nodes itself
    const copy = (from: string, words: string) => {
      const strip = ({ id: _, ...n }: Node): object => ({ ...n, ...(n.props && 'runs' in n.props ? { props: { ...n.props, runs: [{ text: words }] } } : {}), ...(n.children ? { children: n.children.map(strip) } : {}) })
      return strip(structuredClone(find(doc.pages[0].root, from)!))
    }
    const add = (body: string, index: number, node: object) => ({ op: 'add', tree: { page: 'home' }, parent: body, index, node })
    const lastUser = find(doc.pages[0].root, 'openingposition.body')!.children!.filter((m) => m.children!.some((c) => (c.slot as { align?: string } | undefined)?.align === 'end')).at(-1)!
    const store = memoryStore({ s: doc })
    const done = await apply(store, registry, { site: 's', baseRevision: 0, key: 'k', ops: [
      add('streaming.body', 0, copy('streaming.m1', 'My own question')),
      add('streaming.body', 1, copy('streaming.m2', 'My own answer, streamed like the rest.')),
      add('openingposition.body', find(doc.pages[0].root, 'openingposition.body')!.children!.length, copy(lastUser.id, 'A turn of my own. '.repeat(60))),
    ] as never })
    assert.ok(done.ok, JSON.stringify(done))
    const head = (await store.head('s')) as { doc: typeof doc }
    await writeFile(join(own, 'pages/home.json'), JSON.stringify(head.doc.pages[0]))
    execFileSync('node', [CULM, 'build'], { cwd: own, stdio: 'pipe' })
    const host = await serveDir(join(own, 'dist'))
    try {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${host.port}/` })
      await until(`${q('openingposition.body')}?.getAttribute('role') === 'log'`)
      await click('streaming.send')
      await until(`!${q('streaming.send')}.disabled`)
      assert.equal(await count('streaming'), 2)
      assert.match(await page.eval<string>(`${messages('streaming')}[1].textContent.trim()`), /^(My own answer, streamed like the rest\.)+$/)
      assert.doesNotMatch(await words('streaming.draft'), /My own answer/)
      await click('openingposition.pos1')
      await click('openingposition.pos3')
      assert.ok(await page.eval(`(()=>{const v=${q('openingposition.body')},m=${messages('opening-position')}.at(-1),r=m.getBoundingClientRect().top-v.getBoundingClientRect().top;return Math.abs(r-${PAD + 64})<=2})()`), 'the added turn is the one anchored')
      await clean()
    } finally {
      await host.close()
    }
  } finally {
    await removeSite(own)
  }
})

test('in all three styles, left to right and right to left, the jump button is inside its card and the transcript keeps its height when the module starts', { timeout: 300_000 }, async () => {
  for (const style of ['', '/nova', '/rhea']) {
    const own = await blocksSite(['scrollable', 'demo', 'group-chat', 'opening-position'].map(block), { css: false, appScripts: 48_000 })
    try {
      await writeFile(join(own, 'culm.json'), JSON.stringify({ plugins: [`@culmjs/ui-shadcn${style}`], out: 'dist', limits: { css: false, appScripts: 48_000 } }))
      execFileSync('node', [CULM, 'build'], { cwd: own, stdio: 'pipe' })
      const html = join(own, 'dist/index.html')
      const pages = { ltr: await readFile(html, 'utf8'), rtl: await buildRtl(own) }
      for (const dir of ['ltr', 'rtl'] as const) {
        await writeFile(html, pages[dir])
        const host = await serveDir(join(own, 'dist'))
        try {
          const heights = () => page.eval<number[]>(`[...document.querySelectorAll('[id$=".body"]')].map(v=>Math.round(v.getBoundingClientRect().height))`)
          await page.send('Emulation.setScriptExecutionDisabled', { value: true })
          await page.send('Page.navigate', { url: `http://127.0.0.1:${host.port}/?off` })
          await until(`location.search === '?off' && document.readyState === 'complete'`)
          const off = await heights()
          await page.send('Emulation.setScriptExecutionDisabled', { value: false })
          await page.send('Page.navigate', { url: `http://127.0.0.1:${host.port}/?on` })
          await until(`location.search === '?on' && ${q('scrollable.body')}?.getAttribute('role') === 'log' && ${visibility('scrollable.latest')} === 'visible'`)
          await page.eval(SETTLE)
          assert.deepEqual(await heights(), off, `${style} ${dir}`)
          // forced colours: only the chosen tab has an edge
          await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
          const edges = await page.eval<string[]>(`[${q('openingposition.pos3on')},${q('openingposition.pos1')}].map(b=>getComputedStyle(b).borderTopWidth)`)
          await page.send('Emulation.setEmulatedMedia', { features: [] })
          assert.deepEqual(edges, ['1px', '0px'], `${style} ${dir}`)
          const [button, card] = await page.eval<number[][]>(`[${q('scrollable.latest')},${q('scrollable.card')}].map(e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.width]})`)
          assert.ok(Math.abs(button[0] - card[0]) <= 1, `${style} ${dir}: the button at ${button[0]}, its card at ${card[0]}`)
          await click('scrollable.latest')
          await until(atEnd('scrollable'))
        } finally {
          await page.send('Emulation.setScriptExecutionDisabled', { value: false })
          await host.close()
        }
      }
    } finally {
      await removeSite(own)
    }
  }
})

test('every word a module writes is the block’s own', async () => {
  // the built page with its hidden words changed, as a translated site would have them
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  await writeFile(html, was.replaceAll('You can scroll both ways.', 'İki yöne de.').replaceAll('History Loaded', 'Geçmiş geldi').replaceAll('No messages queued. Reset the conversation.', 'Bitti.'))
  try {
    await load()
    await page.eval(`${q('scrollable.body')}.scrollTop = 100`)
    await until(`${q('scrollable.status')}.textContent.trim() === 'İki yöne de.'`)
    await click('loadhistory.act')
    assert.equal(await words('loadhistory.act'), 'Geçmiş geldi')
  } finally {
    await writeFile(html, was)
  }
})

test('right to left: the slider and its arrow keys are mirrored, and a slide comes from the left', async () => {
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  await writeFile(html, rtlPage)
  try {
    await load()
    const x = () => page.eval<number>(`${q('previouscontext.thumb')}.getBoundingClientRect().x-${q('previouscontext.track')}.getBoundingClientRect().x`)
    assert.equal(Math.round(await x()), 59, 'the least is at the right')
    await click('previouscontext.thumb')
    await page.key('ArrowLeft', 'ArrowLeft', 37)
    assert.equal(await words('previouscontext.extra'), '65px')
    assert.ok((await x()) < 59)
    const ends = () => page.eval<number[]>(`(r=>[r(${q('previouscontext.track')}).right-r(${q('previouscontext.fill')}).right,r(${q('previouscontext.fill')}).left-r(${q('previouscontext.thumb')}).left])(e=>e.getBoundingClientRect())`)
    const [fromStart, underThumb] = await ends()
    assert.ok(Math.abs(fromStart) <= 1 && underThumb >= 0 && underThumb <= 16, `the fill runs from the right to the thumb: ${[fromStart, underThumb]}`)
    await click('animation.preset')
    await pick('animation.presetmenu', 'Slide Side')
    await click('animation.preset')
    await until(`${q('animation.presetmenu')}.offsetHeight > 0`)
    await retryUntil(async () => {
      const gap = await page.eval<number>(`(b=>{const t=document.createRange();const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n=w.nextNode();while(n&&!n.textContent.trim())n=w.nextNode();t.selectNodeContents(n);return t.getBoundingClientRect().left-${q('animation.presetcheck')}.getBoundingClientRect().right})(${q('animation.presetcheck')}.parentElement)`)
      assert.ok(gap >= 0, `the check mark stands left of the words: ${gap}`)
    }, Date.now() + 3000, 50)
    await page.key('Escape', 'Escape', 27)
    const [bx, by] = await point(q('animation.send'))
    await page.click(bx, by)
    assert.match(await page.eval<string>(`JSON.stringify(document.getAnimations().flatMap(a=>a.effect.getKeyframes()))`), /-18px/)
    // the jump button stays in the middle of its card, and the outline mirrors to the left of it, inside the block
    const centred = (at: string, over: string) => page.eval<number>(`(m=>m(${q(at)})-m(${q(over)}))(e=>{const r=e.getBoundingClientRect();return r.x+r.width/2})`)
    await until(`${visibility('scrollable.latest')} === 'visible'`)
    assert.ok(Math.abs(await centred('scrollable.latest', 'scrollable.card')) <= 1)
    assert.ok((await centred('visibility.rail', 'visibility.card')) < -192)
    await clean()
  } finally {
    await writeFile(html, was)
  }
})

// `culm init` sites centre a box that has a max width and no align of its own (`centreMaxWidth`); the parts inside a block must stand where live has them anyway
test('on an init site the bubbles stand at their ends and each caption under its card, both ways and on a phone', async () => {
  assert.match(await readFile(join(site, 'site.json'), 'utf8'), /"centreMaxWidth": true/)
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  // how far a part is from the left and the right of the box it stands in: a bubble in its message, a caption under its card
  const edges = `(()=>{const out=[];for(const e of document.querySelectorAll('[id]')){const m=/\\.(m\\d+[ua]|caption)$/.exec(e.id);if(!m||!e.offsetWidth)continue;const c=m[1]==='caption',p=c?document.getElementById(e.id.replace(/caption$/,'card')):e.parentElement,a=e.getBoundingClientRect(),b=p.getBoundingClientRect(),s=getComputedStyle(p);out.push([e.id.replace(/.*-/,''),a.left-b.left-(c?0:parseFloat(s.paddingLeft)),b.right-a.right-(c?0:parseFloat(s.paddingRight))])}return out})()`
  try {
    for (const dir of ['ltr', 'rtl'] as const) {
      await writeFile(html, dir === 'ltr' ? was : rtlPage)
      await load()
      for (const width of [1280, 390]) {
        await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
        await page.eval(SETTLE)
        const got = await page.eval<[string, number, number][]>(edges)
        assert.ok(got.some(([at]) => at === 'visibility.caption') && got.some(([at]) => at.endsWith('u')), `${got.map(([at]) => at)}`)
        for (const [at, l, r] of got) {
          const [start, end] = dir === 'ltr' ? [l, r] : [r, l]
          const gap = at.endsWith('caption') ? l - r : at.endsWith('u') ? end : start
          assert.ok(Math.abs(gap) <= 1, `${dir} ${width} ${at}: ${[l, r]}`)
        }
      }
    }
  } finally {
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    await writeFile(html, was)
  }
})

// the jump and outline menus, as shadcn's: one line a row, cut at the row's end, rows of 32 px (the outline's 4 px apart), 256 px wide
test('the jump and outline menus: one line a row and no more, as wide and as placed as shadcn’s, both ways', async () => {
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  const long = 'What should happen to a turn whose words are far longer than the row'
  try {
    for (const dir of ['ltr', 'rtl'] as const) {
      await writeFile(html, dir === 'ltr' ? was : rtlPage)
      await load()
      for (const [trigger, menu] of [['commands.jump', 'commands.jumpmenu'], ['visibility.rail', 'visibility.railmenu']]) {
        await click(trigger!)
        await until(`${q(menu!)}.offsetHeight > 0`)
        await page.eval(SETTLE)
        await page.eval(`${q(menu!)}.querySelector('button').textContent = ${JSON.stringify(long)}`)
        // live's rows are `line-clamp: 1` with words whole, in both menus, and the turn being read looks like the others
        const looks = await page.eval<string[]>(`[...${q(menu!)}.querySelectorAll('button')].map(b=>{const c=getComputedStyle(b);return [c.webkitLineClamp,c.wordBreak,c.overflowWrap,c.fontWeight,c.color,c.backgroundColor].join('|')})`)
        assert.ok(new Set(looks).size === 1 && looks[0]!.startsWith('1|normal|normal|400|'), `${menu}: ${[...new Set(looks)]}`)
        const got = await page.eval<{ rows: number[][]; width: number; from: number[]; gap: number }>(`(()=>{const m=${q(menu!)},all=[...m.querySelectorAll('button')],r=m.getBoundingClientRect(),t=${q(trigger!)}.getBoundingClientRect();return {width:r.width,from:[r.left-t.left,t.right-r.right,(r.top+r.bottom)/2-(t.top+t.bottom)/2],gap:all[2].getBoundingClientRect().top-all[1].getBoundingClientRect().bottom,rows:all.map(b=>{const c=getComputedStyle(b);return [b.scrollHeight-b.clientHeight,b.getBoundingClientRect().height,parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),parseFloat(c.paddingTop)+parseFloat(c.paddingBottom),b.clientHeight/parseFloat(c.lineHeight)]})}})()`)
        for (const [over, height, sides, block, lines] of got.rows) {
          // nothing of a second line: the box is one line high and has no padding above or below it
          assert.deepEqual([height, sides, block, Math.round(lines!)], [32, 0, 0, 1], `${dir} ${menu}: ${got.rows[0]}`)
          assert.ok(over! >= 0)
        }
        assert.equal(Math.round(got.width), 256)
        if (menu!.endsWith('railmenu')) {
          assert.equal(Math.round(got.gap), 4)
          // live: the panel lies 28 px over its button, from the start side, and is centred on it
          const [left, right, mid] = got.from
          assert.ok(Math.abs((dir === 'ltr' ? right! : left!) - 8) <= 1 && Math.abs(mid!) <= 6, `${dir}: ${got.from}`)
        }
        // the pointer off the button first: it would open the outline again
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
        await page.key('Escape', 'Escape', 27)
        await until(`${q(menu!)}.offsetHeight === 0`)
      }
    }
  } finally {
    await writeFile(html, was)
  }
})

test('right to left, the animation menu’s rows are turned once: the words 8 px from the right, the mark at the left', async () => {
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  await writeFile(html, rtlPage)
  try {
    await load()
    await click('animation.preset')
    await until(`${q('animation.presetmenu')}.offsetHeight > 0`)
    await page.eval(SETTLE)
    const got = await page.eval<number[][]>(`[...${q('animation.presetmenu')}.querySelectorAll('button')].map(b=>{const n=[...b.childNodes].find(n=>n.textContent.trim()),r=document.createRange();r.selectNodeContents(n);const t=r.getBoundingClientRect(),a=b.getBoundingClientRect();return [a.right-t.right,t.left-a.left]})`)
    for (const [start, end] of got) assert.ok(Math.abs(start! - 8) <= 1 && end! >= 8, `${got}`)
    const mark = await page.eval<number>(`${q('animation.presetcheck')}.getBoundingClientRect().left-${q('animation.presetmenu')}.querySelector('button').getBoundingClientRect().left`)
    assert.ok(Math.abs(mark - 8) <= 1, `${mark}`)
  } finally {
    await writeFile(html, was)
  }
})

test('a long word in the site’s own first message wraps in the draft box', async () => {
  const html = join(site, 'dist/index.html')
  const was = await readFile(html, 'utf8')
  try {
    await load()
    const at = await page.eval<number[]>(`(()=>{const d=${q('commands.draft')}??document.querySelector('[id$=".draft"]');d.textContent='https://example.com/'+'a'.repeat(120);return [d.scrollWidth-d.clientWidth,d.getBoundingClientRect().right-d.parentElement.getBoundingClientRect().right]})()`)
    assert.ok(at[0]! <= 1 && at[1]! <= 1, `${at}`)
  } finally {
    await writeFile(html, was)
  }
})

test('the outline’s button shows the grey ring of the block’s other buttons', async () => {
  await load()
  const ring = await page.eval<string>(`(b=>{b.focus({focusVisible:true});const s=getComputedStyle(b);return s.outlineStyle+' | '+s.boxShadow})(${q('visibility.rail')})`)
  assert.match(ring, /^none \| .*0px 0px 0px 3px/)
})

test('the animation select is a combobox over options, named by the card’s title', async () => {
  await load()
  const roles = () => page.eval<string[]>(`[${q('animation.preset')}.role, ${q('animation.preset')}.ariaLabel, ${q('animation.presetmenu')}.role, ...[...${q('animation.presetmenu')}.querySelectorAll('button')].map(b=>b.role+' '+b.ariaSelected)]`)
  const [select, name, list, first] = await roles()
  assert.deepEqual([select, name, list, first], ['combobox', 'Animation', 'listbox', 'option true'])
  await click('animation.preset')
  await pick('animation.presetmenu', 'Pop')
  assert.deepEqual((await roles()).filter((r) => r === 'option true').length, 1)
  assert.equal(await page.eval(`[...${q('animation.presetmenu')}.querySelectorAll('button')].find(b=>b.ariaSelected==='true').textContent.trim()`), 'Pop')
})

test('hidden and shown again while a reply streams, the chat ends where it would have ended', async () => {
  await load()
  await click('streaming.send')
  // hidden once the reply is under way: before its first words the reader is where they would be anyway
  await retryUntil(async () => assert.ok((await words('streaming.body')).length > 0 && await page.eval(`${q('streaming.body')}.getAttribute('aria-busy') === 'true'`)), Date.now() + 5000, 50)
  await new Promise((r) => setTimeout(r, 1500))
  await page.eval(`window.__card=${q('streaming.card')};__card.style.display='none'`)
  await until(`${q('streaming.body')}.getAttribute('aria-busy') === 'false'`)
  await page.eval(`__card.style.display=''`)
  await page.eval(SETTLE)
  const under = () => page.eval<number>(`(v=>v.scrollHeight-v.clientHeight-v.scrollTop)(${q('streaming.body')})`)
  await retryUntil(async () => assert.ok((await under()) <= 2, `${await under()} px above the end`), Date.now() + 3000, 50)
})

test('a change of page in place while a reply waits leaves nothing running and no error', { timeout: 120_000 }, async () => {
  const swap = await blocksSite([block('demo')], { css: false, appScripts: 48_000 })
  const settings = await readFile(join(swap, 'site.json'), 'utf8')
  await writeFile(join(swap, 'site.json'), settings.replace('"schemaVersion": 2,', '"schemaVersion": 2,\n  "navigation": "swap",').replace('"home.json"', '"home.json", "two.json"'))
  const home = JSON.parse((await readFile(join(swap, 'pages/home.json'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
  await writeFile(join(swap, 'pages/two.json'), JSON.stringify({ ...home, id: 'two', slug: '/two', title: 'Two', root: { ...home.root, id: 'tworoot', children: [] } }))
  execFileSync('node', [CULM, 'build'], { cwd: swap, stdio: 'pipe' })
  const host = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname
    const js = path.endsWith('.js')
    try {
      const body = await readFile(join(swap, 'dist', js ? path : join(path, 'index.html')))
      res.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => host.listen(0, '127.0.0.1', r))
  try {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${(host.address() as AddressInfo).port}/` })
    await until(`${q('demo.body')}?.getAttribute('role') === 'log'`)
    await click('demo.send')
    await page.eval(`(window.__same = 1, window.__body = ${q('demo.body')}, window.__was = window.__body.textContent, document.body.insertAdjacentHTML('beforeend', '<a href="/two" id="zz">two</a>'), document.getElementById('zz').click())`)
    await until(`location.pathname.startsWith('/two') && !window.__body.isConnected`)
    await page.eval('window.__was = window.__body.textContent')
    await new Promise((r) => setTimeout(r, 1500))
    assert.equal(await page.eval('window.__same'), 1, 'changed in place')
    assert.equal(await page.eval('window.__body.textContent'), await page.eval('window.__was'), 'the reply did not start')
    await clean()
  } finally {
    host.closeAllConnections()
    host.close()
    await removeSite(swap)
  }
})

// an init site's header and footer are 5.3 KB of its 16,000 B of css before the block: these looks need the line their guide gives
const OVER = ['demo', 'anchoring', 'previous-context', 'streaming', 'animation']
test('on a culm init site a look alone builds with the default limits, or with the css line its guide gives', { timeout: 300_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-scroller-'))
  const alone = join(dir, 'site')
  execFileSync('node', [CULM, 'init', alone], { stdio: 'pipe' })
  await mkdir(join(alone, 'node_modules/@culmjs'), { recursive: true })
  await symlink(fileURLToPath(new URL('..', import.meta.url)), join(alone, 'node_modules/@culmjs/ui-shadcn'))
  const home = JSON.parse((await readFile(join(alone, 'pages/home.json'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
  const build = async (look: string, limits?: object) => {
    await writeFile(join(alone, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', ...(limits ? { limits } : {}) }))
    home.root.children = [block(look)]
    await writeFile(join(alone, 'pages/home.json'), JSON.stringify(home))
    try {
      execFileSync('node', [CULM, 'build'], { cwd: alone, stdio: 'pipe' })
      return ''
    } catch (e) {
      return String((e as { stderr: Buffer }).stderr)
    }
  }
  for (const look of LOOKS) {
    const refused = await build(look)
    if (!OVER.includes(look)) assert.equal(refused, '', look)
    else {
      assert.match(refused, /css is \d+/, `${look} now fits: take it out of OVER and the guide`)
      assert.equal(await build(look, { css: 22_000 }), '', look)
    }
  }
  await rm(dir, { recursive: true, force: true })
})

// a chat in a closed tab, dialog or accordion has no height: nothing there may be measured or moved
const cardShown = (look: string, is: boolean) => page.eval(`(window.__shown = true, ${q(id(look) + '.card')}.style.display = ${is} ? '' : 'none')`).then(() => page.eval(SETTLE))
const place = (look: string) => page.eval<number[]>(`(v=>[Math.round(v.scrollTop),Math.round(v.scrollHeight),parseFloat(v.style.paddingBottom||0)])(${q(id(look) + '.body')})`)

test('hidden and shown again, an anchored turn and the room under it are as they were', async () => {
  await load()
  for (let i = 0; i < 3; i++) await click('anchoring.send')
  await near('anchoring', -1, PAD + 64)
  const was = await place('anchoring')
  assert.ok(was[2] > PAD, `there is room under it: ${was}`)
  await cardShown('anchoring', false)
  assert.equal(await page.eval(`${q('anchoring.body')}.style.paddingBottom`), `${was[2]}px`, 'the room is left alone while hidden')
  await cardShown('anchoring', true)
  await retryUntil(async () => assert.deepEqual(await place('anchoring'), was), Date.now() + 3000, 50)
  assert.equal(await page.eval(visibility('anchoring.latest')), 'hidden')
})

test('a chat mounted hidden opens where it was asked to when first shown: start, end, last turn', async () => {
  const { identifier } = (await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `new MutationObserver(()=>{if(!window.__shown)for(const e of document.querySelectorAll('[id$="-scrollable.card"],[id$="-commands.card"],[id$="-openingposition.card"]'))e.style.display='none'}).observe(document,{childList:true,subtree:true})` })) as { identifier: string }
  try {
    await load()
    assert.equal(await page.eval(`${q('commands.body')}.clientHeight`), 0, 'mounted with no height')
    await cardShown('scrollable', true)
    await until(`${visibility('scrollable.latest')} === 'visible'`)
    assert.equal(await page.eval(`${q('scrollable.body')}.scrollTop`), 0)
    assert.equal(await words('scrollable.status'), 'You are at the top. You can only scroll down.')
    await cardShown('commands', true)
    await until(`${atEnd('commands')} && ${q('commands.body')}.scrollTop > 0`)
    await cardShown('opening-position', true)
    await near('opening-position', 2, PAD + 64)
  } finally {
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
  }
  await clean()
})

test('the view made taller and shorter keeps an anchored turn where it was', async () => {
  await load()
  await near('opening-position', 2, PAD + 64)
  // a card's height is its owner's: in vh it follows the window's
  for (const height of [900, 500, 560]) {
    await page.eval(`${q('openingposition.card')}.style.height = '${height}px'`)
    await page.eval(SETTLE)
    await near('opening-position', 2, PAD + 64)
  }
})

test('the view’s height changed: a replayed anchored turn stays, and a chat at its end stays there', async () => {
  await load()
  const tallness = async (look: string, height: number) => (await page.eval(`${q(id(look) + '.card')}.style.height = '${height}px'`), await page.eval(SETTLE))
  for (let i = 0; i < 3; i++) await click('anchoring.send')
  await near('anchoring', -1, PAD + 64)
  for (const height of [900, 560]) (await tallness('anchoring', height), await near('anchoring', -1, PAD + 64))
  assert.ok(await page.eval(atEnd('commands')))
  await tallness('commands', 460) // nothing scrolls and no message changes: only the view does
  await until(atEnd('commands'))
})

test('the preset menu lies with the chosen row over its select, as shadcn’s', async () => {
  await load()
  for (const name of ['Fade', 'Pop']) {
    await click('animation.preset')
    await pick('animation.presetmenu', name)
    await click('animation.preset')
    await until(`${q('animation.presetmenu')}.offsetHeight > 0`)
    // (the menu slides in: wait for it to stand)
    await retryUntil(async () => {
      const off = await page.eval<number>(`[...${q('animation.presetmenu')}.querySelectorAll('button')].find(b=>b.textContent.includes(${JSON.stringify(name)})).getBoundingClientRect().top-${q('animation.preset')}.getBoundingClientRect().top`)
      assert.ok(Math.abs(off) <= 2, `${name}: ${off}`)
    }, Date.now() + 3000, 50)
    await page.key('Escape', 'Escape', 27)
    await until(`${q('animation.presetmenu')}.offsetHeight === 0`)
  }
})

test('the outline’s lit bar is the foreground, the others muted', async () => {
  await load()
  await page.eval(`${q('visibility.rail')}.scrollIntoView({block:'center'})`)
  const fills = () => page.eval<string[]>(`[...document.querySelectorAll('[id*="-visibility.bar"]')].map(b=>getComputedStyle(b).fill)`)
  const ink = () => page.eval<string>(`getComputedStyle(${q('visibility.rail')}).color`)
  await retryUntil(async () => {
    const [all, lit] = [await fills(), await ink()]
    assert.equal(all.filter((f) => f === lit).length, 1, `${all} against ${lit}`)
    assert.equal(all.at(-1), lit, 'the last turn’s, at the end')
  }, Date.now() + 3000, 50)
  await page.eval(`${q('visibility.body')}.scrollTop = 0`)
  await retryUntil(async () => {
    const [all, lit] = [await fills(), await ink()]
    assert.equal(all[0], lit)
    assert.notEqual(all.at(-1), lit, 'and back to muted')
  }, Date.now() + 3000, 50)
})
