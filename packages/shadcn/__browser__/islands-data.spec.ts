// The two blocks with modules of their own on one page (each block's behaviour is in islands-data-table.spec.ts and islands-scroller.spec.ts): it builds with the lines
// of culm.json their guides give, both modules start, and neither says anything the policy refuses.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'

const BLOCKS = [
  { block: 'shadcn.data-table', id: 't1', look: 'default' },
  { block: 'shadcn.message-scroller', id: 'sc', look: 'demo' }, // the heaviest pair is Rhea's previous-context: 33,650 B of css and 19,712 of scripts, and 523 B more with the next scroller
]
const LIMITS = { css: 34_000, appScripts: 21_000 }

test('a data table and a message scroller on one page: the site builds and both run', { timeout: 300_000 }, async () => {
  const site = await blocksSite(BLOCKS, LIMITS)
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveDir(`${site}/dist`)
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${server.port}/` })
    const q = (id: string) => `document.querySelector('[id$="-${id}"]')`
    await retryUntil(async () => assert.ok(await page.eval(`${q('t1.boxall')}?.getAttribute('role') === 'checkbox' && ${q('sc.body')}?.getAttribute('role') === 'log'`)), Date.now() + 10_000, 50)
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
