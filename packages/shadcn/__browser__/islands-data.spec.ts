// The data table's and the message scroller's modules (src/islands/) on a built site, with a real mouse and keyboard; then the same page without script.
// The kit's messages are static, so "new text" and "older messages above" are put in the transcript by the spec, as a live source would.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { SETTLE } from './settle.ts'

const BLOCKS = [
  { block: 'shadcn.data-table', id: 't1', look: 'default' },
  { block: 'shadcn.message-scroller', id: 'sc', look: 'scrollable' },
  { block: 'shadcn.message-scroller', id: 'op', look: 'opening-position' },
  { block: 'shadcn.message-scroller', id: 'de', look: 'commands' },
]

test('data table and message scroller: the modules, and what is left without them', { timeout: 300_000 }, async () => {
  const site = await blocksSite(BLOCKS)
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveDir(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const q = (id: string) => `document.querySelector('[id$="-${id}"]')`
    const click = async (id: string) => {
      const [x, y] = await page.eval<number[]>(`(()=>{const e=${q(id)};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
      await page.click(x, y)
      await page.eval(SETTLE)
    }
    const emails = () => page.eval<string[]>(`[...${q('t1.tbl')}.tBodies[0].rows].slice(1,-1).filter(r=>r.offsetHeight).map(r=>r.cells[2].textContent.trim())`)
    const count = () => page.eval<string>(`${q('t1.count')}.textContent.trim()`)
    const all = () => page.eval<string>(`${q('t1.boxall')}.getAttribute('aria-checked')`)

    await until(`${q('t1.boxall')}?.getAttribute('role') === 'checkbox'`)
    const made = await emails()
    assert.equal(made.length, 5)
    assert.equal(await count(), '0 of 5 row(s) selected.')

    // sorting moves the real rows
    await page.eval(`window.__row = ${q('t1.r1')}`)
    await click('t1.sort')
    assert.deepEqual(await emails(), [...made].sort((a, b) => a.localeCompare(b)))
    assert.equal(await page.eval(`window.__row === ${q('t1.r1')}`), true, 'the same row node')
    await click('t1.sort')
    assert.deepEqual(await emails(), [...made].sort((a, b) => b.localeCompare(a)))

    // ticks: one is "some", the header ticks all, and again none
    await click('t1.box1')
    await until(`${q('t1.count')}.textContent.trim() === '1 of 5 row(s) selected.'`)
    assert.equal(await all(), 'mixed')
    await click('t1.boxall')
    await until(`${q('t1.count')}.textContent.trim() === '5 of 5 row(s) selected.'`)
    assert.equal(await all(), 'true')
    await click('t1.boxall')
    await until(`${q('t1.count')}.textContent.trim() === '0 of 5 row(s) selected.'`)
    assert.equal(await all(), 'false')

    // the header's "some" is a check on the unfilled box, as shadcn's; a press anywhere in a box's cell ticks it
    const [cx, cy] = await page.eval<number[]>(`(()=>{const r=${q('t1.box2')}.closest('td').getBoundingClientRect();return[r.x+3,r.y+3]})()`)
    await page.click(cx, cy)
    await until(`${q('t1.count')}.textContent.trim() === '1 of 5 row(s) selected.'`)
    await page.eval(SETTLE)
    const paint = () => page.eval<string[]>(`(s=>[s.color, s.backgroundColor])(getComputedStyle(${q('t1.boxall')}))`)
    const [mark, fill] = await paint()
    assert.notEqual(mark, 'rgba(0, 0, 0, 0)')
    await click('t1.boxall')
    await until(`${q('t1.count')}.textContent.trim() === '5 of 5 row(s) selected.'`)
    await page.eval(SETTLE)
    assert.notEqual((await paint())[1], fill, 'all is filled, some is not')
    await click('t1.boxall')
    await until(`${q('t1.count')}.textContent.trim() === '0 of 5 row(s) selected.'`)

    // pages of 10: the block has five rows, so copies are put in before the module reads them
    const { identifier } = (await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `new MutationObserver((m,o)=>{const none=document.querySelector('[id$="-t1.none"]');if(!none)return;o.disconnect();const r=document.querySelector('[id$="-t1.r1"]');for(let i=0;i<7;i++)none.before(r.cloneNode(true))}).observe(document,{childList:true,subtree:true})`,
    })) as { identifier: string }
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/?p` })
    await until(`location.search === '?p' && ${q('t1.count')}?.textContent.trim() === '0 of 12 row(s) selected.'`)
    assert.equal((await emails()).length, 10)
    assert.ok(await page.eval(`${q('t1.prev')}.disabled && !${q('t1.next')}.disabled`))
    await click('t1.next')
    assert.equal((await emails()).length, 2)
    assert.ok(await page.eval(`!${q('t1.prev')}.disabled && ${q('t1.next')}.disabled`))
    await click('t1.prev')
    assert.equal((await emails()).length, 10)
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`location.search === '' && ${q('t1.boxall')}?.getAttribute('role') === 'checkbox'`)

    // typing filters by email; the count follows; nothing found says so
    await click('t1.box1')
    const first = await page.eval<string>(`${q('t1.r1')}.cells[2].textContent.trim()`)
    await click('t1.filter')
    await page.send('Input.insertText', { text: first.slice(0, 5).toUpperCase() })
    assert.deepEqual(await emails(), [first])
    assert.equal(await count(), '1 of 1 row(s) selected.')
    await page.send('Input.insertText', { text: 'zzz' })
    await page.key('Enter', 'Enter', 13)
    assert.deepEqual(await emails(), [])
    assert.ok(await page.eval(`${q('t1.nonec')}.offsetHeight > 0`), 'No results')
    assert.equal(await count(), '0 of 0 row(s) selected.')
    for (let i = 0; i < first.slice(0, 5).length + 3; i++) await page.key('Backspace', 'Backspace', 8)
    assert.equal((await emails()).length, 5)
    assert.equal(await page.eval(`${q('t1.nonec')}.offsetHeight`), 0)
    assert.ok(await page.eval(`${q('t1.prev')}.disabled && ${q('t1.next')}.disabled`), 'one page')

    // the Columns menu, which needs no script, still hides a column
    await click('t1.colsbtn')
    await until(`${q('t1.colpanel')}.offsetHeight > 0`)
    const [x, y] = await page.eval<number[]>(`(()=>{const b=[...${q('t1.colpanel')}.querySelectorAll('button')].find(b=>/status/i.test(b.textContent));const r=b.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
    await page.click(x, y)
    await until(`${q('t1.r1status')}.offsetHeight === 0`)
    await page.key('Escape', 'Escape', 27)

    // a transcript with a status line opens at the top, says where the reader is, and offers the end
    const view = q('sc.body')
    const at = () => page.eval<{ top: number; max: number }>(`({top:${view}.scrollTop,max:${view}.scrollHeight-${view}.clientHeight})`)
    const status = () => page.eval<string>(`${q('sc.status')}.textContent.trim()`)
    const shown = () => page.eval<string>(`getComputedStyle(${q('sc.latest')}).visibility`)
    assert.equal((await at()).top, 0)
    assert.equal(await status(), 'You are at the top. You can only scroll down.')
    await until(`getComputedStyle(${q('sc.latest')}).visibility === 'visible'`)
    await page.eval(`${view}.scrollTop = 100`)
    await until(`${q('sc.status')}.textContent.trim() === 'You can scroll both ways.'`)
    await click('sc.latest')
    await until(`${view}.scrollHeight - ${view}.clientHeight - ${view}.scrollTop < 2`)
    await until(`getComputedStyle(${q('sc.latest')}).visibility === 'hidden'`)
    assert.equal(await status(), 'You are at the bottom. You can only scroll up.')

    // new text is followed while the reader is at the end, and not otherwise
    const add = (where: 'append' | 'prepend') => page.eval(`(()=>{const v=${view},n=v.lastElementChild.cloneNode(true);n.removeAttribute('id');for(const c of n.querySelectorAll('[id]'))c.removeAttribute('id');v.${where}(n)})()`)
    await add('append')
    await until(`${view}.scrollHeight - ${view}.clientHeight - ${view}.scrollTop < 2`)
    await page.eval(`${view}.scrollTop = 100`)
    await until(`getComputedStyle(${q('sc.latest')}).visibility === 'visible'`)
    await add('append')
    await page.eval(SETTLE)
    assert.equal((await at()).top, 100, 'a reader above stays put')

    // older messages above: what was read stays where it was
    const where = () => page.eval<number>(`window.__kept.getBoundingClientRect().top - ${view}.getBoundingClientRect().top`)
    await page.eval(`window.__kept = ${view}.children[1]`)
    const before = await where()
    await add('prepend')
    await page.eval(SETTLE)
    assert.ok(Math.abs((await where()) - before) <= 1, `moved ${(await where()) - before}`)
    assert.equal(await shown(), 'visible')

    // a saved transcript opens at its newest message
    assert.ok(await page.eval(`(v=>v.scrollHeight - v.clientHeight - v.scrollTop < 2)(${q('de.body')})`))

    // gap message-scroller-live: a static page has nothing to jump to by name; this fails when it closes
    await page.eval(`${q('de.body')}.scrollTop = 0`)
    await click('de.jump')
    assert.equal(await page.eval(`${q('de.body')}.scrollTop`), 0)

    // the three tabs of opening-position: the last turn at first, then the start and the end
    const pos = () => page.eval<{ top: number; max: number }>(`({top:${q('op.body')}.scrollTop,max:${q('op.body')}.scrollHeight-${q('op.body')}.clientHeight})`)
    const last = await pos()
    assert.ok(last.max > 0, 'it scrolls')
    await click('op.pos1')
    assert.equal((await pos()).top, 0)
    await click('op.pos2')
    assert.ok((await pos()).max - (await pos()).top < 2)
    await click('op.pos3')
    assert.ok(Math.abs((await pos()).top - last.top) <= 1)
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')

    // without script: the whole table, the transcript in its scrolling box, no jump button
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`document.readyState === 'complete' && !!${q('t1.tbl')}`)
    assert.equal((await emails()).length, 5)
    assert.equal(await page.eval(`${q('t1.nonec')}.offsetHeight`), 0)
    assert.equal(await page.eval(`${q('sc.latest')}.offsetHeight`), 0)
    assert.equal(await page.eval(`getComputedStyle(${view}).overflowY`), 'auto')
  } finally {
    await page.close()
    await server.close()
    if (process.env.ISLANDS_KEEP) console.log('kept', site)
    else await removeSite(site)
  }
})
