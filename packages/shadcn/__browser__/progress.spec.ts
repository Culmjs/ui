import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { CULM, kitSite, removeSite } from '../__tests__/fixture.ts'
import { openPage } from '@culmjs/ui-base'

// The page loads /_culm/tools.js by an absolute path, so it is served over http from the built folder.
test('on the built fixture the reading bar starts at 0 and its fill grows as the page scrolls', async () => {
  const site = await kitSite()
  const server = createServer((req, res) => {
    const path = req.url === '/' ? '/index.html' : req.url!.split('?')[0]
    readFile(join(site, 'dist', path)).then(
      (body) => res.writeHead(200, { 'content-type': path.endsWith('.js') ? 'text/javascript' : 'text/html' }).end(body),
      () => res.writeHead(404).end(),
    )
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  try {
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe', timeout: 120_000 })
    const page = await openPage(`http://127.0.0.1:${(server.address() as { port: number }).port}/`, 1280, 800)
    try {
      const widths = () => page.eval<{ reading: number; top: number; docTop: number; scrollY: number; viewport: number; room: number; drawn: boolean }>(`(() => {
        const f = document.querySelector('[data-s-on="scroll:progress:page"]'), root = f.parentElement.parentElement, r = root.getBoundingClientRect()
        // what is drawn at the bar's centre: a sticky site header (z-index 40) must not cover it
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return { reading: f.getBoundingClientRect().width / f.parentElement.getBoundingClientRect().width * 100, top: r.top, docTop: r.top + scrollY, scrollY, viewport: innerHeight, room: document.documentElement.scrollHeight - innerHeight, drawn: !!hit && root.contains(hit) }
      })()`)
      const before = await widths()
      assert.ok(before.room > 400, `the fixture page must scroll: ${JSON.stringify(before)}`)
      assert.ok(before.reading < 1, JSON.stringify(before))
      await page.eval(`window.scrollTo(0, document.documentElement.scrollHeight)`)
      await new Promise((r) => setTimeout(r, 400))
      const after = await widths()
      console.log(`SPIKE reading fill: ${before.reading.toFixed(1)}% -> ${after.reading.toFixed(1)}%; scrolled ${after.scrollY} px, bar top ${after.top}`)
      // far enough that a bar that was not sticky would be well off-screen
      assert.ok(after.scrollY - before.docTop >= 2 * after.viewport, `scrolled less than 2 viewports past the bar: ${JSON.stringify(after)}`)
      assert.ok(after.reading > 90, JSON.stringify(after))
      assert.ok(after.top >= 0 && after.top <= 8, `the sticky bar stays in view: ${JSON.stringify(after)}`)
      assert.ok(after.drawn, `the bar is drawn on top, not under the header: ${JSON.stringify(after)}`)
    } finally {
      await page.close()
    }
  } finally {
    server.close()
    await removeSite(site)
  }
})
