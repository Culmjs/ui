// shadcn.scroll-area on a site made by `culm init` and built by `culm build`, so under the policy core writes and with its module loaded as a file,
// in a Chrome that draws its scrollbars (the other specs' driver hides them, which would hide a jump). One area stands inside another: a block with
// a script fits inside, because the island holds only a track.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { createRegistry, insertBlock, type Node } from '@culmjs/core'
import { openPage, retryUntil } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'

const area = (id: string, look: string) => {
  const registry = createRegistry()
  registry.use(ui)
  const r = insertBlock(registry, 'shadcn.scroll-area', look, id)
  assert.ok(r.ok, JSON.stringify(r))
  return r.root as Node
}

test('a built site: the module loads under the page’s policy, a scroll area holds another, and nothing moves where scrollbars are drawn', { timeout: 240_000 }, async () => {
  // drawn scrollbars: the driver hides them unless this is set
  process.env.CULM_CHROME_ARGS = ''
  const outer = area('s1', 'vertical')
  outer.children![0]!.children!.splice(1, 0, area('s2', 'horizontal'))
  const site = await blocksSite([outer as never])
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const dist = join(site, 'dist')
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
  const page = await openPage('about:blank', 900, 700)
  try {
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message||e.target.src)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective+' '+e.blockedURI))`,
    })
    const until = (expression: string) => retryUntil(async () => assert.ok(await page.eval(expression), expression), Date.now() + 10_000, 50)
    const load = async (script: boolean) => {
      await page.send('Emulation.setScriptExecutionDisabled', { value: !script })
      await page.send('Page.navigate', { url })
      await until(`document.readyState === 'complete' && !!document.querySelector('[id$="s2.title"]')`)
    }
    // the two viewports and, in each, its first words or picture
    const places = () => page.eval<string>(`JSON.stringify([...document.querySelectorAll('section[aria-labelledby]')].flatMap((v) => [v, v.querySelector('p:not([data-tw-hidden]), figure, div div')]).map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, e.clientWidth] }))`)
    await load(false)
    assert.ok(await page.eval(`(() => { const d = document.body.appendChild(document.createElement('div')); d.style.cssText = 'overflow:scroll;width:100px;height:100px'; const w = d.offsetWidth - d.clientWidth; d.remove(); return w > 0 })()`), 'this Chrome draws no scrollbar: the check would pass for nothing')
    const before = await places()
    await load(true)
    const drawn = `[...document.querySelectorAll('[data-i="shadcn-scrollbar"]')].filter((e) => e.getBoundingClientRect().height > 0).length`
    await until(`${drawn} === 2`)
    assert.equal(await places(), before)
    // the outer area's vertical thumb and the inner one's horizontal thumb, each sized
    assert.deepEqual(await page.eval(`['s1.thumby', 's2.thumbx'].map((id) => { const r = document.querySelector('[id$="' + id + '"]').getBoundingClientRect(); return r.width > 0 && r.height > 0 })`), [true, true])
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')
  } finally {
    await page.close()
    await new Promise((r) => (server.closeAllConnections(), server.close(r)))
    await removeSite(site)
  }
})
