// A block's page as a visitor gets it: the blocks on a site made as `culm init` makes one, built with `culm build` with the default limits,
// the module loaded by core's host under the policy core writes.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, join } from 'node:path'
import { applySetting, createRegistry, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openPage, retryUntil, type Page } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { CULM, kitSite } from '../__tests__/fixture.ts'
import type { Spec, Where } from './popup-behaviour.ts'

export type Built = Where & { dir?: 'rtl'; css?: number }

/** The site of `specs`, built; `edit` changes a block's nodes before the build. */
export async function builtSite(style: StyleName, specs: Spec[], where: Built = {}): Promise<{ dir: string; url: string; close: () => Promise<void> }> {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const children = specs.map((s) => {
    const r = insertBlock(registry, s.block, s.look ?? 'default', s.id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let node = r.root as Node
    for (const [k, v] of Object.entries(s.set ?? {})) {
      const a = applySetting(registry, node, k, v)
      assert.ok(a.ok, a.ok ? '' : JSON.stringify(a.problems))
      node = a.root as Node
    }
    s.edit?.(node)
    return node
  })
  const site = await kitSite([style === 'new-york' ? '@culmjs/ui-shadcn' : `@culmjs/ui-shadcn/${style}`])
  const home = JSON.parse(await readFile(join(site, 'pages/home.json'), 'utf8'))
  const top = { id: 'homeroot', kind: 'column', name: 'Page', style: { base: { padding: [where.top ?? 120, where.padding ?? 24, 24, where.padding ?? 24], align: where.align ?? 'center', gap: 24, ...(where.row ? { direction: 'row', justify: 'between' } : {}) } }, children }
  await writeFile(join(site, 'pages/home.json'), JSON.stringify({ ...home, root: top }))
  if (where.css) {
    const settings = JSON.parse(await readFile(join(site, 'culm.json'), 'utf8'))
    await writeFile(join(site, 'culm.json'), JSON.stringify({ ...settings, limits: { css: where.css } }))
  }
  if (where.dir) {
    const settings = JSON.parse((await readFile(join(site, 'site.json'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
    await writeFile(join(site, 'site.json'), JSON.stringify({ ...settings, lang: 'ar', languages: [{ code: 'ar', dir: 'rtl' }] }))
  }
  try {
    execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  } catch (e) {
    assert.fail(`culm build\n${(e as { stdout: Buffer }).stdout}\n${(e as { stderr: Buffer }).stderr}`)
  }
  const server = createServer(async (req, res) => {
    if (req.method === 'POST') return res.writeHead(200, { 'content-type': 'text/html' }).end('sent')
    const path = new URL(req.url!, 'http://x').pathname
    const js = path.endsWith('.js')
    try {
      const body = await readFile(join(site, 'dist', js ? path : join(path, 'index.html')))
      res.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  return {
    dir: site,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`,
    close: async () => {
      server.closeAllConnections()
      server.close()
      await rm(dirname(site), { recursive: true, force: true })
    },
  }
}

/** Runs on the built page once every element matching `mark` also matches `ready` (the module has run on it); no error and nothing refused after. */
export async function withMounted(style: StyleName, mark: string, ready: string, specs: Spec[], where: Built, run: (page: Page) => Promise<void>) {
  const site = await builtSite(style, specs, where)
  const page = await openPage('about:blank', where.width ?? 900, where.height ?? 700)
  try {
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__bad=[];addEventListener('error',e=>__bad.push(String(e.message)),true);addEventListener('securitypolicyviolation',e=>__bad.push('csp '+e.violatedDirective))` })
    await page.send('Page.navigate', { url: site.url })
    const n = (s: string) => `document.querySelectorAll(${JSON.stringify(s)}).length`
    await retryUntil(async () => assert.ok(await page.eval(`document.readyState === 'complete' && ${n(mark)} > 0 && ${n(mark)} === ${n(ready)}`), 'the module ran'), Date.now() + 10_000, 50)
    await page.eval('document.fonts.ready.then(() => true)')
    await run(page)
    assert.deepEqual(await page.eval('window.__bad'), [], 'no error and nothing the policy refused')
  } finally {
    await page.close()
    await site.close()
  }
}
