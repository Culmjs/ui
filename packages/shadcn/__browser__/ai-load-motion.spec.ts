import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'

// A row that loads open does not fade on load (shadcn's Radix content does not: read on ui.shadcn.com, 2026-12-27), and does fade each time the visitor opens it again.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
// the six docs demos whose body is open as they load (scripts/parity-have.mts)
const DEMOS: [string, string][] = [['plan', 'done'], ['queue', 'completed'], ['terminal', 'runs'], ['stack-trace', 'reset'], ['test-results', 'run'], ['subagent', 'run']]

for (const style of ['new-york', 'nova', 'rhea'] as const)
  for (const [name, look] of DEMOS)
    test(`${style} shadcn.ai.${name} ${look}: the open row does not fade on load, and fades on every reopen`, { timeout: 120_000 }, async () => {
      const registry = createRegistry()
      const plugin = makePlugin(style)
      registry.use(plugin)
      const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
      const r = insertBlock(registry, `shadcn.ai.${name}`, look, 'b1')
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      site.pages[0].root.children = [r.root]
      const compiled = compilePage(site, 'home', { registry })
      assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
      const dir = await mkdtemp(join(tmpdir(), 'culm-ai-load-'))
      await writeFile(join(dir, 'page.html'), compiled.html)
      const page = await openPage('about:blank', 800, 900)
      try {
        // every css animation that starts, from before the first paint (the scroller's edge fade is not the row's)
        await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__started = []; addEventListener('animationstart', (e) => { if (!/^s-ef-/.test(e.animationName)) window.__started.push(Number(getComputedStyle(e.target).opacity)) }, true)` })
        const url = pathToFileURL(join(dir, 'page.html')).href
        await page.send('Page.navigate', { url })
        for (let i = 0; i < 200 && !(await page.eval<boolean>(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete'`)); i++) await wait(25)
        await wait(400)
        assert.ok((await page.eval<number>(`document.querySelectorAll('button[aria-expanded="true"]').length`)) > 0, 'a row is open on load')
        assert.deepEqual(await page.eval<number[]>('window.__started'), [], 'nothing animates on load')
        await page.eval(`(() => { window.__row = document.querySelector('button[aria-expanded="true"]'); return true })()`)
        for (const time of ['first', 'second']) {
          await page.eval(`(() => { window.__row.click(); window.__started = []; return true })()`)
          await wait(100)
          await page.eval(`(() => { window.__row.click(); return true })()`)
          await wait(400)
          assert.equal(await page.eval<string>(`window.__row.getAttribute('aria-expanded')`), 'true')
          // the opacity of what started, read as it starts: an animation that fades nothing is at 1
          const started = await page.eval<number[]>('window.__started')
          assert.ok(started.length === 1 && started[0] < 1, `the ${time} reopen fades the row: opacity at the start ${started}`)
        }
      } finally {
        await page.close()
        await rm(dir, { recursive: true, force: true })
      }
    })
