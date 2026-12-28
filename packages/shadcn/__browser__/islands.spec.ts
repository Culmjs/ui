// The island foundation in a real browser, on a site made as `culm init` makes one and built with `culm build` (so under the policy core writes):
// a `keep` module finds the block's own nodes, dresses one by a state, opens a popover layer inside it, and its clean-up runs on a change of page in place.
// The probe module is a local island of the site (__browser__/islands/probe.ts), built by the same function as the kit's own. ISLANDS_KEEP=1 keeps the site and prints it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openPage, retryUntil } from '@culmjs/ui-base'
import { buildModule } from '../../../scripts/gen-islands.mts'
import { CULM } from '../__tests__/fixture.ts'

// an id is used once in a whole site, so each page's nodes carry its letter
const box = (id: string) => ({
  id,
  kind: 'row',
  style: { base: { padding: [8, 8, 8, 8], bg: '#ffffff' }, when: [{ state: 'mark', is: 'on', decl: { bg: '#ffeeee' } }] },
  children: [{ id: `${id}t`, kind: 'text', props: { level: 'span', runs: [{ text: `Item ${id.slice(1)}` }] } }],
})
const island = (p: string) => ({
  id: `${p}isl`,
  kind: 'island',
  props: { island: 'probe' },
  state: [{ name: 'mark', values: ['off', 'on'], initial: 'off' }],
  children: [
    box(`${p}it1`),
    box(`${p}it2`),
    box(`${p}it3`),
    { id: `${p}open`, kind: 'button', props: { label: 'Open' } },
    { id: `${p}pop`, kind: 'box', props: { layer: 'popover-auto' }, children: [{ id: `${p}popt`, kind: 'text', props: { level: 'p', runs: [{ text: 'In the layer' }] } }] },
  ],
})
const nav = (p: string) => ({ id: `${p}links`, kind: 'row', children: [['one', '/'], ['two', '/two'], ['plain', '/plain']].map(([to, url]) => ({ id: `${p}to${to}`, kind: 'button', props: { label: to, link: { page: url } } })) })
const page = (id: string, slug: string, children: object[]) => ({ id, title: id, slug, on: true, inMenu: false, inFooter: false, icon: '', root: { id: `${id}root`, kind: 'column', name: 'Page', children } })

async function probeSite() {
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-island-'))
  const site = join(dir, 'site')
  execFileSync('node', [CULM, 'init', site], { stdio: 'pipe' })
  const settings = await readFile(join(site, 'site.json'), 'utf8')
  await writeFile(join(site, 'site.json'), settings.replace('"schemaVersion": 2,', '"schemaVersion": 2,\n  "navigation": "swap",').replace('"home.json"', '"home.json", "two.json", "plain.json"'))
  await mkdir(join(site, 'islands'), { recursive: true })
  await writeFile(join(site, 'islands/probe.js'), buildModule(fileURLToPath(new URL('./islands/probe.ts', import.meta.url))))
  await writeFile(join(site, 'islands/probe.json'), JSON.stringify({ budget: 2000, size: { h: 40 }, load: 'now', keep: true }))
  await writeFile(join(site, 'pages/home.json'), JSON.stringify(page('home', '/', [nav('h'), island('h')])))
  await writeFile(join(site, 'pages/two.json'), JSON.stringify(page('two', '/two', [nav('t'), island('t')])))
  await writeFile(join(site, 'pages/plain.json'), JSON.stringify(page('plain', '/plain', [nav('p')])))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  return { dir, site }
}

// a host that serves `/two` as `/two/index.html`, as a site's host does: a change of page in place fetches the address as linked
async function serve(dist: string) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname
    const js = path.endsWith('.js')
    try {
      const body = await readFile(join(dist, js ? path : join(path, 'index.html')))
      res.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  return { port: (server.address() as AddressInfo).port, close: () => new Promise((r) => (server.closeAllConnections(), server.close(r))) }
}

test('a keep island uses the block’s own nodes and is cleaned up on a change of page in place', { timeout: 120_000 }, async () => {
  const { dir, site } = await probeSite()
  const server = await serve(join(site, 'dist'))
  const url = `http://127.0.0.1:${server.port}/`
  const chrome = await openPage('about:blank', 800, 600)
  try {
    await chrome.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('unhandledrejection',e=>__bad.push(String(e.reason)));addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective+' '+e.blockedURI))`,
    })
    await chrome.send('Page.navigate', { url })
    const state = () => chrome.eval<{ mounts: number; cleans: number; keys: number; kids: string[] }>('window.__probe')
    const until = (expression: string) => retryUntil(async () => assert.ok(await chrome.eval(expression), expression), Date.now() + 10_000, 50)
    await until('window.__probe?.mounts === 1')
    assert.deepEqual((await state()).kids, ['Item it1', 'Item it2', 'Item it3'], 'mount sees the block’s own nodes')
    const bg = (id: string) => chrome.eval<string>(`getComputedStyle(document.getElementById('w-${id}')).backgroundColor`)
    assert.equal(await bg('hit2'), 'rgb(255, 238, 238)', 'the state the module set dresses its item')
    assert.equal(await bg('hit1'), 'rgb(255, 255, 255)', 'and no other')
    await chrome.eval(`document.getElementById('w-hopen').click()`)
    assert.ok(await chrome.eval(`document.getElementById('w-hpop').matches(':popover-open')`), 'the layer inside the island opens')

    // a swap: the marker on window stays, so the page did not load anew
    await chrome.eval(`(window.__same = 1, document.querySelector('a[href^="/two"]').click())`)
    await until(`location.pathname.startsWith('/two') && window.__probe.mounts === 2`)
    assert.equal(await chrome.eval('window.__same'), 1, 'swapped in place')
    assert.equal((await state()).cleans, 1)
    const keys = (await state()).keys
    await chrome.key('a', 'KeyA', 65)
    assert.equal((await state()).keys, keys + 1, 'one document listener, not two')

    await chrome.eval(`document.querySelector('a[href^="/plain"]').click()`)
    await until(`location.pathname.startsWith('/plain') && window.__probe.cleans === 2`)
    assert.equal(await chrome.eval('window.__same'), 1)
    await chrome.key('a', 'KeyA', 65)
    assert.equal((await state()).keys, keys + 1, 'the listener went with the island')
    assert.deepEqual(await chrome.eval('window.__bad'), [], 'no error and nothing the policy refused')

    // without script the block is what is written
    await chrome.send('Emulation.setScriptExecutionDisabled', { value: true })
    await chrome.send('Page.navigate', { url })
    await until(`document.readyState === 'complete' && !!document.getElementById('w-hit3')`)
    assert.equal(await bg('hit2'), 'rgb(255, 255, 255)')
  } finally {
    await chrome.close()
    await server.close()
    if (process.env.ISLANDS_KEEP) console.log('kept', site)
    else await rm(dir, { recursive: true, force: true })
  }
})
