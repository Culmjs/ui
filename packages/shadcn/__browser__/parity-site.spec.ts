// The parity site in a real Chrome: every built cell's frame loads a Culm page and logs no error, and the counts on index.html are the map's.
// With PARITY_SHOTS=<folder> it also saves a 1280 px screenshot of the index, the accordion page and the button page there.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openPage, serveDir, type Page } from '@culmjs/ui-base'

const ROOT = join(import.meta.dirname, '../../..')
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as { counts: { byStatus: Record<string, number> }; rows: { shadcn: string; section: string; page: string; status: string }[] }
const file = (section: string, slug: string) => (section === 'components' ? `components/${slug}.html` : section === 'ai-elements' ? `ai-elements/${slug}.html` : section === 'other-docs' ? `docs/${slug}.html` : `${slug}.html`)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

// Installed before the page loads, so it runs in every frame too: console.error calls, uncaught errors and failed loads (img, link, script).
const COLLECT = `(() => {
  const e = (window.__errs = [])
  const ce = console.error
  console.error = (...a) => { e.push('console.error: ' + a.join(' ')); ce.apply(console, a) }
  addEventListener('error', (ev) => e.push('error: ' + (ev.message || ev.target?.src || ev.target?.href || ev.target?.tagName)), true)
  addEventListener('unhandledrejection', (ev) => e.push('rejection: ' + ev.reason))
})()`

test('parity site in Chrome: every built cell\'s frame is a Culm page with no error, and index.html counts are the map\'s', { timeout: 600_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-parity-chrome-'))
  const site = join(dir, 'site')
  let server: Awaited<ReturnType<typeof serveDir>> | undefined
  let page: Page | undefined
  try {
    execFileSync('node', ['--import', 'tsx', join(ROOT, 'scripts/parity-site.mts'), site], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, UI_KIT_BUILT: '1' } })
    const dist = join(site, 'dist')
    server = await serveDir(dist)
    const base = `http://127.0.0.1:${server.port}/`

    const cdp = await openPage('about:blank', 1280, 900)
    page = cdp
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: COLLECT })
    const go = async (path: string) => {
      await cdp.send('Page.navigate', { url: base + path })
      for (let i = 0; i < 200 && (await cdp.eval<string>('document.readyState')) !== 'complete'; i++) await wait(50)
    }
    const shots = process.env.PARITY_SHOTS
    if (shots) await mkdir(shots, { recursive: true })
    const shoot = async (name: string, height: number) => {
      if (!shots) return
      await cdp.eval('window.scrollTo(0, 0)')
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height, deviceScaleFactor: 1, mobile: false })
      await wait(500)
      await writeFile(join(shots, name), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })
    }
    /** Scroll the whole page so every lazy frame is asked for, then wait until each has loaded. */
    const loadFrames = async () => {
      const h = await cdp.eval<number>('document.documentElement.scrollHeight')
      for (let y = 0; y < h; y += 500) {
        await cdp.eval(`window.scrollTo(0, ${y})`)
        await wait(80)
      }
      for (let i = 0; i < 300; i++) {
        if (await cdp.eval<boolean>(`[...document.querySelectorAll('iframe[data-src]')].every((f) => f.dataset.loaded)`)) return
        await wait(50)
      }
    }

    // index.html: the counts shown are the map's
    await go('index.html')
    const shown = await cdp.eval<Record<string, number>>(`Object.fromEntries([...document.querySelectorAll('[data-total]')].map((e) => [e.dataset.total, Number(e.textContent)]))`)
    for (const [s, n] of Object.entries(names.counts.byStatus)) if (s !== 'have') assert.equal(shown[s], n, `index.html shows ${shown[s]} ${s}; names.json has ${n}`)
    assert.equal(shown.have + shown['have-other'], names.counts.byStatus.have, `index.html shows ${shown.have} built and ${shown['have-other']} built in another style; names.json has ${names.counts.byStatus.have} have`)
    assert.equal(shown.all, names.rows.length)
    await shoot('index.png', 2300)

    // every page with a built cell: its frames
    const pages = [...new Set(names.rows.filter((r) => r.status === 'have').map((r) => file(r.section, r.page)))]
    let frames = 0
    for (const p of pages) {
      await go(p)
      await loadFrames()
      await wait(300) // a dialog frame is opened by a click after its load
      const cells = await cdp.eval<{ row: number; status: string; loaded: boolean; main: boolean; open: boolean | null; errors: string[]; title: string }[]>(`[...document.querySelectorAll('article.cell')].filter((c) => c.querySelector('iframe')).map((c) => {
        const f = c.querySelector('iframe'); const d = f.contentDocument
        return { row: Number(c.dataset.row), status: c.dataset.status, loaded: !!f.dataset.loaded, main: !!d?.querySelector('main'), open: f.hasAttribute('data-open') ? !!d?.querySelector('dialog[open]') : null, errors: f.contentWindow.__errs ?? ['no collector in the frame'], title: f.title }
      })`)
      for (const c of cells) {
        frames++
        assert.ok(c.loaded, `${p}: the frame of "${c.title}" (${c.status}) did not load`)
        assert.ok(c.main, `${p}: the frame of "${c.title}" is not a Culm page (no <main>)`)
        assert.notEqual(c.open, false, `${p}: the dialog of "${c.title}" did not open on load`)
        assert.deepEqual(c.errors, [], `${p}: the frame of "${c.title}" logged errors`)
      }
      // the cells on the page are the map's rows of that page
      const onPage = await cdp.eval<number>(`document.querySelectorAll('article.cell').length`)
      assert.equal(onPage, names.rows.filter((r) => file(r.section, r.page) === p).length, `${p}: its cell count`)
      assert.deepEqual(await cdp.eval('window.__errs'), [], `${p}: the page itself logged errors`)
      if (p === 'components/accordion.html') await shoot('accordion.png', 1500)
      if (p === 'components/alert-dialog.html') await shoot('alert-dialog.png', 2300)
      if (p === 'components/button.html') await shoot('button.png', 1900)
    }
    if (shots) {
      for (const [p, name] of [['direction.html', 'direction.png'], ['docs/utils/shimmer.html', 'shimmer.png']] as const) {
        await go(p.startsWith('docs') ? p : `components/${p}`)
        await loadFrames()
        await shoot(name, 1600)
      }
    }
    const haveCells = names.rows.filter((r) => r.status === 'have').length
    assert.ok(frames >= haveCells, `${frames} frames seen on the ${pages.length} pages with a built cell; ${haveCells} cells are built`)
    console.log(`parity site: ${pages.length} pages, ${frames} frames loaded with no error, ${haveCells} built cells`)
  } finally {
    await page?.close()
    await server?.close()
    await rm(dir, { recursive: true, force: true })
  }
})
