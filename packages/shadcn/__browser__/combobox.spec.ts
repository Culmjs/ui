// shadcn.combobox in a real browser, on a `culm init` site built and checked by the CLI: the keys and the pointer, and the list without script. It posts nothing (__tests__/combobox.spec.ts).
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { serveSite } from './serve-site.ts'
import { readFile, writeFile } from 'node:fs/promises'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const block = (name: string, look: string, id: string) => {
  const r = insertBlock(registry, `shadcn.${name}`, look, id)
  assert.ok(r.ok)
  return r.root
}

const KEYS: Record<string, number> = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27 }
const press = (page: Page, key: string) => page.key(key, key, KEYS[key])

const read = (page: Page, id: string) =>
  page.eval<{ open: boolean; shown: string[]; text: string; empty: boolean }>(`(() => {
    const q = (s) => document.querySelector('[id$="${id}' + s + '"]')
    const list = q('.list'), input = document.querySelector('[id$="${id}.field"] input, [id$="${id}.box"] input')
    const drawn = (e) => e.getClientRects().length > 0
    return {
      open: list.matches(':popover-open'),
      shown: [...list.querySelectorAll('[role=option]')].filter(drawn).map((e) => e.textContent),
      text: q('.field') ? q('.trigger').textContent.trim() : input.value,
      empty: drawn(q('.empty')),
    }
  })()`)

test('shadcn.combobox filters and chooses; without script the list opens', { timeout: 240_000 }, async () => {
  const site = await blocksSite([])
  const file = join(site, 'pages/home.json')
  const doc = JSON.parse(await readFile(file, 'utf8'))
  doc.root.children[0].children = [{ id: 'pair', kind: 'row', name: 'Pair', slot: {}, style: { base: { gap: 16 }, phone: { direction: 'column' } }, children: [block('combobox', 'default', 'x1'), block('combobox', 'popup', 'x2'), block('combobox', 'disabled', 'x3')] }]
  await writeFile(file, JSON.stringify(doc))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  execFileSync('node', [CULM, 'check'], { cwd: site, stdio: 'pipe' })
  const server = await serveSite(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    await until(`!!document.querySelector('[id$="x1.box"] input') && !!document.querySelector('[id$="x2.field"] input')`)
    const all = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro']

    // the input look
    await page.eval(`document.querySelector('[id$="x1.box"] input').focus()`)
    assert.equal((await read(page, 'x1')).open, false)
    await press(page, 'ArrowDown')
    await until(`document.querySelector('[id$="x1.list"]').matches(':popover-open')`)
    assert.deepEqual((await read(page, 'x1')).shown, all)
    await page.send('Input.insertText', { text: 'x' })
    assert.deepEqual((await read(page, 'x1')).shown, ['Next.js', 'Nuxt.js', 'Remix'])
    await page.send('Input.insertText', { text: 'zz' })
    assert.equal((await read(page, 'x1')).empty, true)
    await page.eval(`(() => { const i = document.querySelector('[id$="x1.box"] input'); i.value = 'ast'; i.dispatchEvent(new Event('input')) })()`)
    assert.deepEqual((await read(page, 'x1')).shown, ['Astro'])
    await press(page, 'ArrowDown')
    await press(page, 'Enter')
    const chosen = await read(page, 'x1')
    assert.deepEqual([chosen.open, chosen.text], [false, 'Astro'])

    assert.ok(await page.eval(`(() => { const b = document.querySelector('[id$="x1.trigger"]'); return b.querySelector('svg').getBoundingClientRect().left > b.getBoundingClientRect().left + b.offsetWidth / 2 })()`), 'the chevron is at the end of the typed control')

    assert.deepEqual(await page.eval(`[document.querySelector('[id$="x3.box"] input').disabled, document.querySelector('[id$="x3.trigger"]').disabled]`), [true, true])

    // the popup look: a press opens it, the search has the focus, a press on a row chooses
    const at = (s: string) => page.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector('[id$="${s}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
    const t = await at('x2.trigger')
    await page.click(t.x, t.y)
    await until(`document.activeElement === document.querySelector('[id$="x2.field"] input')`)
    const row = await page.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll('[id$="x2.list"] [role=option]')][3].getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 } })()`)
    await page.click(row.x, row.y)
    const picked = await read(page, 'x2')
    assert.deepEqual([picked.open, picked.text], [false, 'Remix'])

    assert.deepEqual(await page.eval('window.__bad'), [])

    await page.send('Emulation.setScriptExecutionDisabled', { value: true })
    await page.send('Page.navigate', { url })
    await until(`document.readyState === 'complete' && !!document.querySelector('[id$="x1.trigger"]')`)
    assert.equal(await page.eval(`document.querySelectorAll('input[role=combobox]').length`), 0)
    const b = await at('x1.trigger')
    await page.click(b.x, b.y)
    assert.equal(await page.eval(`document.querySelector('[id$="x1.list"]').matches(':popover-open') && document.querySelectorAll('[id$="x1.options"] [id*=".item"]').length > 4`), true)
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
