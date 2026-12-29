// shadcn.data-table's module on a built site, with a real mouse and keyboard: the demo, the table as another site might have it (other words,
// other column order, a row gone, no rows), and dashboard-01's 68 rows in pages of 10. Then forced colours, and the page without script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { dataTableRow } from '../src/blocks/data-table.ts'
import ui, { makePlugin } from '../src/index.ts'
import { SETTLE } from './settle.ts'

const registry = createRegistry()
registry.use(ui)
const find = (n: Node, id: string): Node => (n.id.endsWith(id) ? n : (n.children ?? []).map((c) => find(c, id)).find(Boolean)!)
const demo = (id: string): Node => {
  const r = insertBlock(registry, 'shadcn.data-table', 'default', id)
  assert.ok(r.ok, JSON.stringify(r))
  return structuredClone(r.root)
}
const set = (root: Node, key: string, value: string): Node => {
  const r = applySetting(registry, root, key, value)
  assert.ok(r.ok, key + JSON.stringify(r))
  return r.root
}
/** `root` with `n` rows of dataTableRow, ids made the block's own. */
const withRows = (root: Node, n: number): Node => {
  const p = `${root.id}.`
  const own = (x: any): any => ({ ...x, id: p + x.id, ...(x.on ? { on: x.on.map((t: any) => (t.do.copy ? { ...t, do: { copy: p + t.do.copy } } : t)) } : {}), ...(x.props?.opens ? { props: { ...x.props, opens: p + x.props.opens } } : {}), ...(x.children ? { children: x.children.map(own) } : {}) })
  const table = find(root, '.tbl')
  const none = table.children!.pop()!
  table.children = [table.children![0], ...Array.from({ length: n }, (_, i) => own(dataTableRow('new-york', i + 1, { id: `pay${i + 1}`, status: 'Success', email: `user${String(i + 1).padStart(2, '0')}@example.com`, amount: '$1.00' }, undefined, i === n - 1))), none]
  return root
}
/** The block with the controls a site took out to stay under the css ceiling. */
const without = (n: Node, ids: RegExp): Node => ({ ...n, ...(n.children ? { children: n.children.filter((c) => !ids.test(c.id)).map((c) => without(c, ids)) } : {}) })
const TURKISH = { columns: 'Sütunlar', status: 'Durum', email: 'E-posta', amount: 'Tutar', previous: 'Önceki', next: 'Sonraki', count: '{total} satırdan {selected} tanesi seçildi.', empty: 'Sonuç yok.', actions: 'İşlemler', copy: 'Kimliği kopyala', customer: 'Müşteri', details: 'Ayrıntılar', open: 'Menüyü aç', selectAll: 'Tümünü seç', selectRow: 'Satırı seç' }

/** Rows `from` to `to` as lines of the `later` setting. */
const lines = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `Success | user${String(from + i).padStart(2, '0')}@example.com | $1.00 | pay${from + i}`).join('\n')
/** A site with the demo and its variants on `/`, and on `/big` 68 rows: 10 in the tree, 58 from the `later` setting. */
async function tableSite(): Promise<string> {
  const site = await blocksSite([])
  const turkish = Object.entries(TURKISH).reduce((t, [k, v]) => set(t, k, v), demo('tr'))
  const moved = demo('mv')
  for (const r of find(moved, '.tbl').children!) if (r.children!.length === 5) r.children!.splice(1, 0, ...r.children!.splice(2, 1))
  const gone = demo('dl')
  find(gone, '.tbl').children = find(gone, '.tbl').children!.filter((r) => !r.id.endsWith('.r3'))
  const none = demo('no')
  find(none, '.tbl').children = [find(none, '.tbl').children![0], find(none, '.tbl').children!.at(-1)!]
  // a site's own column, the Status column taken out, two ticked-off rows in the tree and two lines, one of them markup
  const own = demo('cu')
  const tableRows = find(own, '.tbl').children!.slice(1, -1)
  tableRows.forEach((r, i) => r.children!.splice(1, 1, { id: `cu.note${i + 1}c`, kind: 'table-cell', name: 'Note cell', slot: {}, children: [{ id: `cu.note${i + 1}`, kind: 'text', name: 'Note', slot: {}, props: { level: 'p', runs: [{ text: `n${i + 1}` }] } }] } as never))
  const custom = set(own, 'later', 'Failed | "z",o@example.com | $1,000.00 | pay6 | <img src=x onerror=__bad.push(1)>\nSuccess | aaa@example.com | $2.00 | pay7 | n7')
  // a row without its menu button (the first, which the later rows copy no more) and unpadded numbers
  const nobutton = demo('nb')
  const strip = (n: Node): Node => without(n, /\.more1$/)
  const nb = set(strip(nobutton), 'later', ['user10', 'user6', 'User2', 'Élodie'].map((u, i) => `Success | ${u}@example.com | $1.00 | nb${i}`).join('\n'))
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  const page = (id: string, slug: string, children: Node[]) => ({ ...home, id, slug, title: id, root: { id: `${id}root`, kind: 'column', name: 'Page', style: { base: { gap: 32 } }, children } })
  await writeFile(join(site, 'pages/home.json'), JSON.stringify(page('home', '/', [demo('t1'), turkish, moved, gone, none, without(withRows(demo('ln'), 12), /\.(cols|rowmenu|pid|more\d+|fform|box\d+|boxall|mark\d+)$/), without(withRows(demo('np'), 12), /\.(prev|next)$/), custom, nb])))
  await writeFile(join(site, 'pages/big.json'), JSON.stringify(page('big', '/big', [set(withRows(demo('bg'), 10), 'later', lines(11, 68))])))
  const json = await readFile(join(site, 'site.json'), 'utf8')
  await writeFile(join(site, 'site.json'), json.replace('"home.json"', '"home.json", "big.json"'))
  return site
}

test('data table: the module, and what is left without it', { timeout: 500_000 }, async () => {
  const site = await tableSite()
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveDir(join(site, 'dist'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective));window.__copied=[];navigator.clipboard.writeText=t=>(__copied.push(t),Promise.resolve())` })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const go = async (path: string, t: string) => {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}${path}` })
      await until(`document.readyState === 'complete' && !!${q(`${t}.tbl`)}`)
      await until(`${q(`${t}.boxall`)}.getAttribute('role') === 'checkbox'`)
    }
    const q = (id: string) => `document.querySelector('[id$="-${id}"]')`
    const click = async (id: string) => {
      const [x, y] = await page.eval<number[]>(`(()=>{const e=${q(id)};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
      await page.click(x, y)
      // off the rows, so a hover's fill is never read as a tick's
      await page.hover(2, 2)
      await page.eval(SETTLE)
    }
    const type = async (text: string) => {
      await page.send('Input.insertText', { text })
      await page.eval(SETTLE)
    }
    const erase = async (n: number) => {
      for (let i = 0; i < n; i++) await page.key('Backspace', 'Backspace', 8)
      await page.eval(SETTLE)
    }
    /** The rows drawn, in order: number, `*` when filled, `x` when its box says ticked, `_` when it draws no line under it. */
    const rows = (t: string) =>
      page.eval<string>(`[...${q(`${t}.tbl`)}.rows].filter(r=>r.hasAttribute('data-s-sel')&&r.offsetHeight).map(r=>{const s=getComputedStyle(r);return r.id.split('.r').pop()+(s.backgroundColor==='rgba(0, 0, 0, 0)'?'':'*')+(r.querySelector('button').getAttribute('aria-checked')==='true'?'x':'')+(parseFloat(s.borderBottomWidth)?'':'_')}).join(' ')`)
    const count = (t: string) => page.eval<string>(`${q(`${t}.count`)}.textContent.trim()`)
    const all = (t: string) => page.eval<string>(`${q(`${t}.boxall`)}.getAttribute('aria-checked')`)

    await go('/', 't1')
    assert.equal(await rows('t1'), '1 2 3 4 5_')
    assert.equal(await count('t1'), '0 of 5 row(s) selected.')

    // a tick fills its own row and no other, through a sort and an untick
    await click('t1.box1')
    assert.equal(await rows('t1'), '1*x 2 3 4 5_')
    assert.equal(await all('t1'), 'mixed')
    await click('t1.box3')
    await page.eval(`window.__row = ${q('t1.r1')}`)
    await click('t1.sort')
    assert.equal(await rows('t1'), '2 5 1*x 3*x 4_')
    assert.equal(await page.eval(`window.__row === ${q('t1.r1')}`), true, 'the same row node')
    await click('t1.box3')
    assert.equal(await rows('t1'), '2 5 1*x 3 4_')
    await click('t1.sort')
    assert.equal(await rows('t1'), '4 3 1*x 5 2_')
    await click('t1.sort')
    assert.equal(await rows('t1'), '2 5 1*x 3 4_', 'a third press sorts again')

    // one menu for every row: it opens at the pressed button, moves to another on one press, and Copy takes that row's ID (rows as sorted)
    const menuAt = (n: number) => page.eval<string>(`(()=>{const m=${q('t1.rowmenu')};if(!m.matches(':popover-open'))return'shut';const a=m.getBoundingClientRect(),b=${q(`t1.more${n}`)}.getBoundingClientRect();return Math.abs(a.right-b.right)<1&&(Math.abs(a.top-b.bottom-4)<1||Math.abs(b.top-a.bottom-4)<1)?'at '+[...document.querySelectorAll('[aria-expanded="true"][aria-label="Open menu"]')].map(x=>x.id.split('.more').pop()):JSON.stringify([a,b])})()`)
    await click('t1.more3')
    await until(`${q('t1.rowmenu')}.matches(':popover-open')`)
    assert.equal(await menuAt(3), 'at 3')
    const fillOf = (id: string) => page.eval<string>(`getComputedStyle(${q(id)}).backgroundColor`)
    const clear = 'rgba(0, 0, 0, 0)'
    // New York's own page: no width on either menu (162.9 and 128 there)
    assert.equal(await page.eval(`${q('t1.rowmenu')}.offsetWidth`), 163)
    assert.notEqual(await fillOf('t1.r3'), clear, 'the row of the open menu is shaded')
    assert.equal(await fillOf('t1.r2'), clear)
    await click('t1.tcopypaymentid')
    await until(`!${q('t1.rowmenu')}.matches(':popover-open')`)
    assert.deepEqual(await page.eval('window.__copied'), ['derv1ws0'])
    await click('t1.more2')
    assert.equal(await menuAt(2), 'at 2')
    // a button the open menu does not cover
    const free = await page.eval<number>(`[1,3,4,5].find(n=>{const b=document.querySelector('[id$="-t1.more'+n+'"]'),r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})`)
    assert.ok(free, 'a button stays clear of the open menu')
    await click(`t1.more${free}`)
    assert.equal(await menuAt(free), `at ${free}`, 'one press moves it to another row')
    await click(`t1.more${free}`)
    assert.equal(await menuAt(free), 'shut', 'the same button closes it')
    await click('t1.more1')
    await click('t1.tcopypaymentid')
    assert.deepEqual(await page.eval('window.__copied'), ['derv1ws0', 'm5gr84i9'])
    assert.equal(await page.eval(`${q('t1.more3')}.getAttribute('aria-label')`), 'Open menu')
    assert.equal(await page.eval(`${q('t1.more3')}.querySelector('svg').getAttribute('aria-hidden')`), 'true')

    // the filter matches inside an email; select all ticks only what it shows
    await click('t1.box1')
    await click('t1.filter')
    await type('45@')
    assert.equal(await rows('t1'), '2_')
    await click('t1.boxall')
    assert.equal(await count('t1'), '1 of 1 row(s) selected.')
    assert.equal(await all('t1'), 'true')
    await click('t1.filter')
    await erase(3)
    assert.equal(await count('t1'), '1 of 5 row(s) selected.')
    assert.equal(await rows('t1'), '2*x 5 1 3 4_')
    await type('nobody')
    await until(`${q('t1.nonec')}.offsetHeight > 0`)
    assert.equal(await count('t1'), '0 of 0 row(s) selected.')
    await erase(6)
    assert.equal(await page.eval(`${q('t1.nonec')}.offsetHeight`), 0)

    // the Columns menu says which columns show, to the eye and to a screen reader
    const items = () => page.eval<string>(`[...${q('t1.colpanel')}.querySelectorAll('button')].map(b=>b.getAttribute('role')+' '+b.getAttribute('aria-checked')).join()`)
    await click('t1.colsbtn')
    assert.equal(await page.eval(`${q('t1.colpanel')}.offsetWidth`), 128)
    assert.equal(await items(), 'menuitemcheckbox true,menuitemcheckbox true,menuitemcheckbox true')
    await click('t1.tstatus')
    await until(`${q('t1.r1status')}.offsetHeight === 0`)
    assert.equal(await items(), 'menuitemcheckbox false,menuitemcheckbox true,menuitemcheckbox true')

    // another language: the count's two numbers where its words put them, every word the site's
    await click('tr.box2')
    assert.equal(await count('tr'), '5 satırdan 1 tanesi seçildi.')
    for (const [id, word] of [['colsbtn', 'Sütunlar'], ['h1t', 'Durum'], ['sort', 'E-posta'], ['prev', 'Önceki'], ['next', 'Sonraki'], ['labactions', 'İşlemler'], ['tviewpaymentdetails', 'Ayrıntılar']]) assert.equal(await page.eval(`${q(`tr.${id}`)}.textContent.trim()`), word, id)
    // the buttons are as wide as their words, and the arrows stand after them
    assert.ok(await page.eval(`(b=>{const r=document.createRange();r.selectNodeContents(b.lastChild);const t=r.getBoundingClientRect(),i=b.querySelector('svg').getBoundingClientRect(),o=b.getBoundingClientRect();return i.left>=t.right+4&&i.right<=o.right-4})(${q('tr.colsbtn')})`), 'Sütunlar and its chevron fit')

    // columns in another order, a row gone, no rows
    await click('mv.sort')
    assert.equal(await rows('mv'), '2 5 1 3 4_')
    await click('mv.filter')
    await type('abe')
    assert.equal(await rows('mv'), '2_')
    await click('dl.box5')
    assert.equal(await count('dl'), '1 of 4 row(s) selected.')
    assert.equal(await all('dl'), 'mixed')
    await click('dl.boxall')
    assert.equal(await count('dl'), '4 of 4 row(s) selected.')
    assert.equal(await all('dl'), 'true')
    assert.equal(await count('no'), '0 of 0 row(s) selected.')
    assert.ok(await page.eval(`${q('no.nonec')}.offsetHeight > 0`), 'No results with no rows')

    // controls taken out: sort and pages still run; without a pager every row stays
    const shownRows = (t: string) => page.eval<string>(`[...${q(`${t}.tbl`)}.rows].filter(r=>r.hasAttribute('data-s-sel')&&r.offsetHeight).map(r=>r.id.split('.r').pop()).join(' ')`)
    const twelve = '1 2 3 4 5 6 7 8 9 10 11 12'
    assert.equal(await shownRows('ln'), '1 2 3 4 5 6 7 8 9 10')
    await click('ln.next')
    assert.equal(await shownRows('ln'), '11 12')
    await click('ln.sort')
    assert.equal(await shownRows('ln'), '1 2 3 4 5 6 7 8 9 10')
    assert.equal(await shownRows('np'), twelve)

    // a row whose menu button a site took out stops nothing: ticks, the sort (numbers in text as numbers, capitals aside), the other rows' menus
    const emails = (t: string) => page.eval<string>(`[...${q(`${t}.tbl`)}.rows].filter(r=>r.hasAttribute('data-s-sel')&&r.offsetHeight).map(r=>r.querySelector('[id$="email"]').textContent.split('@')[0]).join(' ')`)
    assert.equal(await page.eval(`${q('nb.boxall')}.getAttribute('role')`), 'checkbox')
    assert.equal(await page.eval(`[${q('nb.r2')},${q('nb.r7')}].every(r=>!r.querySelector('[command]').disabled)`), true)
    await click('nb.sort')
    assert.equal(await emails('nb'), 'abe45 carmella Élodie ken99 monserrat44 silas22 User2 user6 user10')
    await click('nb.boxall')
    assert.equal(await count('nb'), '9 of 9 row(s) selected.')
    await click('nb.boxall')

    // later rows copy the first row: a site's own column holds, a column taken out stays out, a value is text
    const cell = (n: number, name: string) => page.eval<string>(`${q(`cu.r${n}`)}.querySelector('[id*=".${n === 6 && name === 'note' ? 'note' : `r${n}${name}`}"]').textContent`)
    assert.equal(await shownRows('cu'), '1 2 3 4 5 6 7')
    assert.equal(await cell(6, 'email'), '"z",o@example.com')
    assert.equal(await cell(6, 'amount'), '$1,000.00')
    assert.equal(await cell(6, 'note'), '<img src=x onerror=__bad.push(1)>')
    assert.equal(await page.eval(`${q('cu.r6')}.querySelector('img') === null && !${q('cu.r6status')} && ${q('cu.r6')}.cells.length === ${q('cu.r1')}.cells.length && ${q('cu.r6')}.className === ${q('cu.r1')}.className`), true)
    await click('cu.sort')
    assert.equal(await shownRows('cu'), '6 7 2 5 1 3 4', 'the sort takes the later rows too')
    await click('cu.filter')
    await type('aaa')
    assert.equal(await shownRows('cu'), '7')
    await click('cu.box7')
    assert.equal(await count('cu'), '1 of 1 row(s) selected.')
    await click('cu.box7')
    assert.equal(await count('cu'), '0 of 1 row(s) selected.')
    await click('cu.filter')
    await erase(3)
    // a press anywhere in a later row's first cell ticks it, and the Columns menu hides its cells
    await click('cu.r6c0')
    assert.equal(await count('cu'), '1 of 7 row(s) selected.')
    await click('cu.colsbtn')
    await click('cu.temail')
    await until(`${q('cu.r6email')}.offsetHeight === 0`)

    // forced colours: an empty box draws nothing, a ticked one its check, and the chosen row keeps a mark
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
    const drawn = (n: number) => page.eval<string>(`getComputedStyle(${q(`t1.box${n}i`)}).opacity + ' ' + ${q(`t1.mark${n}`)}.getBoundingClientRect().width`)
    assert.equal(await drawn(3), '0 0')
    assert.equal(await drawn(2), '1 4')
    await page.send('Emulation.setEmulatedMedia', { features: [] })

    // 68 rows of their own, in pages of 10
    await go('/big/', 'bg')
    const ids = (from: number, to: number, mark = '') => Array.from({ length: to - from + 1 }, (_, i) => `${from + i}${mark}${from + i === to ? '_' : ''}`).join(' ')
    const off = (id: string) => page.eval<boolean>(`${q(`bg.${id}`)}.disabled`)
    assert.equal(await rows('bg'), ids(1, 10))
    assert.equal(await off('prev'), true)
    await click('bg.boxall')
    assert.equal(await count('bg'), '10 of 68 row(s) selected.')
    await click('bg.next')
    assert.equal(await rows('bg'), ids(11, 20))
    assert.equal(await all('bg'), 'false')
    await click('bg.box12')
    assert.equal(await count('bg'), '11 of 68 row(s) selected.')
    for (let i = 0; i < 5; i++) await click('bg.next')
    assert.equal(await rows('bg'), ids(61, 68))
    assert.equal(await off('next'), true)
    await click('bg.box68')
    assert.equal(await count('bg'), '12 of 68 row(s) selected.')
    await click('bg.more68')
    await click('bg.tcopypaymentid')
    assert.equal(await page.eval('window.__copied.at(-1)'), 'pay68')
    // a filter goes back to the first page
    await click('bg.filter')
    await type('user')
    assert.equal(await rows('bg'), ids(1, 10, '*x'), 'page 1 of 68 results, not the page it was on')
    await type('1')
    assert.equal(await rows('bg'), '10*x 11 12*x 13 14 15 16 17 18 19_')
    await erase(5)
    assert.equal(await rows('bg'), ids(1, 10, '*x'))
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')

    // the page's language gives the digits
    const lang = (await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('readystatechange',()=>document.documentElement.lang='fa')` })) as { identifier: string }
    await go('/big/', 'bg')
    assert.equal(await count('bg'), '۰ of ۶۸ row(s) selected.')
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: lang.identifier })

    // without script: the whole table, readable, its empty boxes empty
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    await until(`document.readyState === 'complete' && !!${q('t1.tbl')}`)
    assert.equal(await rows('t1').catch(() => ''), '1 2 3 4 5_')
    assert.equal(await page.eval(`${q('t1.nonec')}.offsetHeight`), 0)
    assert.equal(await page.eval(`getComputedStyle(${q('t1.box1i')}).opacity`), '0')
    assert.equal(await page.eval(`${q('t1.more1')}.disabled`), true, 'no menu without the script')
    assert.equal(await count('tr'), '5 satırdan 0 tanesi seçildi.')
    // the later rows need the script: without it the tree's rows, their count, and a pager that is off
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/big/` })
    await until(`document.readyState === 'complete' && !!${q('bg.tbl')}`)
    assert.equal(await page.eval(`${q('bg.tbl')}.tBodies[0].rows.length`), 12)
    assert.equal(await count('bg'), '0 of 10 row(s) selected.')
    assert.equal(await page.eval(`${q('bg.next')}.disabled`), true)
  } finally {
    await page.close()
    await server.close()
    if (process.env.ISLANDS_KEEP) console.log('kept', site)
    else await removeSite(site)
  }
})

test('on a right-to-left page the Columns menu keeps each check clear of its word, at the start of the row', { timeout: 120_000 }, async () => {
  const site = emptySite('Ada', ui.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.languages = [{ code: 'ar', dir: 'rtl' }]
  const r = insertBlock(registry, 'shadcn.data-table', 'rtl', 'dt')
  assert.ok(r.ok, JSON.stringify(r))
  site.pages[0].root.children = [set(r.root, 'rtl', 'site')]
  const compiled = compilePage(site, 'home', { registry, lang: 'ar' })
  assert.ok(compiled.ok, JSON.stringify(compiled))
  const file = join(mkdtempSync(join(tmpdir(), 'dt-rtl-')), 'p.html')
  writeFileSync(file, compiled.html)
  const page = await openPage('about:blank', 900, 700)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(file).href })
    await new Promise((done) => setTimeout(done, 500))
    const button = await page.eval<{ x: number; y: number }>(`(() => { const b = document.querySelector('[id$="colsbtn"]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
    await page.click(button.x, button.y)
    await new Promise((done) => setTimeout(done, 500))
    const rows = await page.eval<{ check: number[]; word: number[] }[]>(`[...document.querySelector('[id$="colpanel"]').children].map((row) => { const words = document.createRange(); words.selectNodeContents(row.querySelector('button')); const w = words.getBoundingClientRect(), c = row.querySelector('svg').getBoundingClientRect(); return { check: [c.left, c.right], word: [w.left, w.right] } })`)
    assert.equal(rows.length, 3)
    for (const { check, word } of rows) assert.ok(check[0] >= word[1], `check ${check} word ${word}`)
  } finally {
    await page.close()
  }
})

// both looks, on a site that reads left to right and on one that reads right to left, with the module
for (const dir of ['ltr', 'rtl'] as const)
  test(`data table, both looks, on a ${dir} site: the row menu opens under its button's end, the Columns menu's checks are clear of the words, ticks count`, { timeout: 300_000 }, async () => {
    const looks = (['default', 'rtl'] as const).map((l) => {
      const r = insertBlock(registry, 'shadcn.data-table', l, `l${l}`)
      assert.ok(r.ok, JSON.stringify(r))
      // the rtl look is drawn from the right by itself: a site built right to left leaves that to the page
      return l === 'rtl' && dir === 'rtl' ? set(r.root, 'rtl', 'site') : r.root
    })
    const site = await blocksSite(looks as never)
    if (dir === 'rtl') await writeFile(join(site, 'site.json'), (await readFile(join(site, 'site.json'), 'utf8')).replace(/"code": "en"/, '"code": "ar", "dir": "rtl"'))
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
    const server = await serveDir(join(site, 'dist'))
    const page = await openPage('about:blank', 1280, 900)
    try {
      await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
      await retryUntil(async () => assert.equal(await page.eval(`document.querySelectorAll('[role="checkbox"]').length`), 12), Date.now() + 10_000, 50)
      assert.equal(await page.eval('getComputedStyle(document.body.querySelector("main")).direction'), dir)
      const q = (id: string) => `document.querySelector('[id$="-${id}"]')`
      const click = async (id: string) => {
        const [x, y] = await page.eval<number[]>(`(()=>{const e=${q(id)};e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
        await page.click(x, y)
        await page.eval(SETTLE)
      }
      // a low window, the last row's button at its bottom edge: no room under it, so the menu opens over it and is all on the screen (the second table needs the page scrolled)
      await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 500, deviceScaleFactor: 1, mobile: false })
      let scrolled = 0
      for (const t of ['ldefault', 'lrtl']) {
        const [x, y] = await page.eval<number[]>(`(()=>{const e=${q(`${t}.more5`)};e.scrollIntoView({block:'end'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
        scrolled = await page.eval<number>('scrollY')
        await page.click(x, y)
        await page.eval(SETTLE)
        await retryUntil(async () => {
          const [open, top, bottom, high] = await page.eval<number[]>(`(()=>{const m=${q(`${t}.rowmenu`)},r=m.getBoundingClientRect();return[m.matches(':popover-open')?1:0,r.top,r.bottom,innerHeight]})()`)
          assert.ok(open && top >= 0 && bottom <= high, `${t}: open ${open}, menu ${top} to ${bottom} in ${high}`)
        }, Date.now() + 5_000, 50)
        await page.key('Escape', 'Escape', 27)
        await page.eval(SETTLE)
      }
      assert.ok(scrolled > 0, 'the page was scrolled')
      await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
      await page.eval('scrollTo(0, 0)')
      for (const t of ['ldefault', 'lrtl']) {
        const turned = dir === 'rtl' || t === 'lrtl'
        // the tick's column is on the side the table reads from, and nothing in a cell is a mirror image of itself
        const [tick, acts] = await page.eval<number[]>(`[${q(`${t}.box1`)},${q(`${t}.more1`)}].map(e=>e.getBoundingClientRect().left)`)
        assert.equal(tick > acts, turned, `${t}: tick at ${tick}, the row's button at ${acts}`)
        assert.deepEqual(await page.eval(`[...${q(`${t}.tbl`)}.querySelectorAll('p,button')].filter(e=>e.getClientRects().length).filter(e=>{let x=1;for(let a=e;a;a=a.parentElement){const m=getComputedStyle(a).transform;if(m!=='none')x*=new DOMMatrix(m).a}return x<0}).map(e=>e.id)`), [], `${t}: mirror images`)
        assert.equal(await page.eval(`getComputedStyle(${q(`${t}.filter`)}.querySelector('input')).direction`), turned ? 'rtl' : 'ltr', `${t}: the filter reads from the table's side`)
        await click(`${t}.sort`)
        assert.equal(await page.eval(`[...${q(`${t}.tbl`)}.rows].find(r=>r.hasAttribute('data-s-sel')).id.endsWith('.r2')`), true, `${t}: sorted by a press where the button is drawn`)
        await click(`${t}.box1`)
        assert.match(await page.eval<string>(`${q(`${t}.count`)}.textContent`), /^\D*[1١]/, `${t}: one row counted`)
        await click(`${t}.more1`)
        await retryUntil(async () => assert.ok((await page.eval<number>(`${q(`${t}.rowmenu`)}.offsetWidth`)) >= 128), Date.now() + 5_000, 50)
        await retryUntil(async () => assert.ok(await page.eval(`${q(`${t}.rowmenu`)}.matches(':popover-open')`)), Date.now() + 5_000, 50)
        const [menu, button] = await page.eval<number[][]>(`[${q(`${t}.rowmenu`)},${q(`${t}.more1`)}].map(e=>{const r=e.getBoundingClientRect();return[r.left,r.right]})`)
        const end = turned ? 0 : 1
        assert.ok(Math.abs(menu[end] - button[end]) < 1, `${t}: menu ${menu} button ${button}`)
        if (process.env.SHOTS) await writeFile(join(process.env.SHOTS, `dt-${dir}-${t}-row.png`), Buffer.from(await page.shot({ x: 0, y: 0, width: 1280, height: 900 }), 'base64'))
        await page.key('Escape', 'Escape', 27)
        await click(`${t}.colsbtn`)
        const rows = await page.eval<number[][]>(`[...${q(`${t}.colpanel`)}.children].map(row=>{const g=document.createRange();g.selectNodeContents(row.querySelector('button'));const w=g.getBoundingClientRect(),c=row.querySelector('svg').getBoundingClientRect();return[c.left,c.right,w.left,w.right]})`)
        for (const [cl, cr, wl, wr] of rows) assert.ok(turned ? cl >= wr : cr <= wl, `${t}: check ${cl}-${cr} word ${wl}-${wr}`)
        if (process.env.SHOTS) await writeFile(join(process.env.SHOTS, `dt-${dir}-${t}-cols.png`), Buffer.from(await page.shot({ x: 0, y: 0, width: 1280, height: 900 }), 'base64'))
        await page.key('Escape', 'Escape', 27)
      }
    } finally {
      await page.close()
      await server.close()
      await removeSite(site)
    }
  })

test('nova on a phone: the open buttons are filled, the row menu is on the screen and goes with the table as it scrolls', { timeout: 300_000 }, async () => {
  const nova = createRegistry()
  nova.use(makePlugin('nova'))
  const block = insertBlock(nova, 'shadcn.data-table', 'default', 'ph')
  assert.ok(block.ok, JSON.stringify(block))
  const site = await blocksSite([block.root] as never)
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn/nova'], out: 'dist', limits: { css: false } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveDir(join(site, 'dist'))
  const page = await openPage('about:blank', 320, 700)
  await page.setScheme('light')
  try {
    const q = (id: string) => `document.querySelector('[id$="-ph.${id}"]')`
    // without script nothing looks ready: the filter, the sort head, the ticks, the Columns rows, the pager and the row buttons are all off
    const controls = `[...document.querySelectorAll('main input:not([type=hidden]),main button')].filter(b=>b.id.includes('-ph.')).filter(b=>!b.hasAttribute('popovertarget')||/more\\d+$/.test(b.id))`
    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    // a reload answers before the new page is there: wait for the whole page, in the state only it has
    const loaded = (off: boolean) => retryUntil(async () => assert.ok(await page.eval(`document.readyState === 'complete' && ${q('more1')}?.disabled === ${off}`)), Date.now() + 10_000, 50)
    await loaded(true)
    assert.deepEqual(await page.eval(`${controls}.filter(b=>!b.disabled&&!/rowmenu|\\.tcopy|\\.tview/.test(b.id)).map(b=>b.id)`), [])
    await page.send('Emulation.setScriptExecutionDisabled', { value: false })
    await page.send('Page.reload')
    await loaded(false)
    assert.deepEqual(await page.eval(`${controls}.filter(b=>b.disabled&&!/\\.(prev|next)$/.test(b.id)).map(b=>b.id)`), [])
    const click = async (id: string) => {
      const [x, y] = await page.eval<number[]>(`(()=>{const e=${q(id)};e.scrollIntoView({block:'center',inline:'nearest'});const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`)
      await page.click(x, y)
      await page.hover(2, 2)
      await page.eval(SETTLE)
    }
    const fill = (id: string) => page.eval<string>(`getComputedStyle(${q(id)}).backgroundColor`)
    const clear = 'rgba(0, 0, 0, 0)'
    const shut = await fill('colsbtn')
    await click('colsbtn')
    assert.equal(await page.eval(`${q('colpanel')}.offsetWidth`), 176)
    assert.notEqual(await fill('colsbtn'), shut, 'Columns stays filled')
    await page.key('Escape', 'Escape', 27)
    await click('more2')
    assert.equal(await page.eval(`${q('rowmenu')}.offsetWidth`), 176)
    assert.notEqual(await fill('more2'), clear, 'the row button stays filled')
    assert.equal(await fill('more3'), clear, 'and no other')
    assert.notEqual(await fill('r2'), clear)
    const box = () => page.eval<number[]>(`(()=>{const m=${q('rowmenu')}.getBoundingClientRect(),b=${q('more2')}.getBoundingClientRect();return[m.left,m.right,m.right-b.right,document.documentElement.clientWidth]})()`)
    let [left, right, off, wide] = await box()
    assert.ok(left >= 4 && right <= wide - 4, `menu ${left}-${right} on a ${wide} px screen`)
    await page.eval(`${q('frame')}.scrollLeft -= 40`)
    await retryUntil(async () => {
      const [l, r] = await box()
      assert.ok(l >= 4 && r <= wide - 4)
      assert.notEqual(r, right, 'the menu moved with its button')
    }, Date.now() + 3000, 50)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
