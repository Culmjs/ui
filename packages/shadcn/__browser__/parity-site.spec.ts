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
const names = JSON.parse(readFileSync(join(import.meta.dirname, '../parity/names.json'), 'utf8')) as { counts: { byStatus: Record<string, number> }; rows: { shadcn: string; kind: string; section: string; page: string; heading: string; order: number; status: string }[] }
const slug = (s: string) => s.replace(/\s+/g, '-')
type R = (typeof names.rows)[number] & { categories?: string[] }
/** The pages a row's cell is on: a block is on every category it has (the screens lane: login-01 is built, on blocks/authentication/ and blocks/login/), any other row on one page. */
const files = (r: R): string[] => (r.section === 'blocks' ? (r.categories?.length ? r.categories.map((c) => `blocks/${c}/`) : ['blocks/']) : [file(r)])
const file = (r: R) => (r.section === 'components' ? `docs/components/${r.page}/` : r.section === 'ai-elements' ? `docs/ai-elements/${r.page}/` : r.section === 'other-docs' ? `docs/${r.page}/` : r.section === 'blocks' ? 'blocks/' : /* a block is on every category it has: `files` */ r.section === 'charts' ? `charts/${slug(r.heading)}/` : r.section === 'themes' ? 'themes/' : `create/${r.page}/`)
const STYLES = ['new-york', 'nova', 'rhea']
/** The example a built row draws (a component's page draws its first example). */
const frameName = (r: R) => (r.kind === 'component' ? names.rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0].shadcn : r.shadcn)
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

    const cdp = await openPage('about:blank', 1280, 800)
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
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
    }
    /** Scroll to every lazy frame until each has loaded. */
    const loadFrames = async () => {
      for (let i = 0; i < 300; i++) {
        // to the first frame still missing, each time: a frame that loads grows the page and pushes the later ones down
        if (await cdp.eval<boolean>(`(() => { const f = [...document.querySelectorAll('iframe[data-src]')].find((x) => !x.dataset.loaded); f?.scrollIntoView(); return !f })()`)) return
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
    const pages = [...new Set(names.rows.filter((r) => r.status === 'have').flatMap(files))]
    let frames = 0
    for (const p of pages) {
      await go(p)
      await loadFrames()
      await wait(300) // a dialog frame is opened by a click after its load
      const cells = await cdp.eval<{ row: number; status: string; loaded: boolean; main: boolean; open: boolean | null; cut: number; errors: string[]; title: string }[]>(`[...document.querySelectorAll('article.cell')].filter((c) => c.querySelector('iframe')).map((c) => {
        const f = c.querySelector('iframe'); const d = f.contentDocument
        return { row: Number(c.dataset.row), status: c.dataset.status, loaded: !!f.dataset.loaded, main: !!d?.querySelector('main'), open: f.hasAttribute('data-popup') ? [...d.querySelectorAll('main *')].some((e) => (getComputedStyle(e).position === 'absolute' || e.matches(':popover-open')) && e.checkVisibility() && e.getBoundingClientRect().height > 20) : f.hasAttribute('data-open') ? !!d?.querySelector('dialog[open]') : null, cut: f.hasAttribute('data-popup') ? [...d.querySelectorAll('main *')].filter((e) => !e.matches('main>div>*') && e.checkVisibility() && e.textContent.trim()).map((e) => e.getBoundingClientRect()).filter((b) => b.left < 0 || b.top < 0 || b.right > f.clientWidth || b.bottom > f.clientHeight).length : 0, errors: f.contentWindow.__errs ?? ['no collector in the frame'], title: f.title }
      })`)
      // (the arrangement's own box, `main>div>*`, is not judged: it draws nothing, and it is moved, not narrowed, to centre what it holds; everything in it is judged)
      for (const c of cells) {
        frames++
        assert.ok(c.loaded, `${p}: the frame of "${c.title}" (${c.status}) did not load`)
        assert.ok(c.main, `${p}: the frame of "${c.title}" is not a Culm page (no <main>)`)
        assert.notEqual(c.open, false, `${p}: the dialog or popup of "${c.title}" is not open`)
        assert.equal(c.cut, 0, `${p}: the popup of "${c.title}" is cut off by its frame`)
        assert.deepEqual(c.errors, [], `${p}: the frame of "${c.title}" logged errors`)
      }
      // a layer that covers the window (sheet, dialog, alert dialog, drawer, toast, sonner) is judged in a frame of 480 px at least, and its box lies inside the frame, not squeezed below its size (at 1280 x 800, where the frame's width allows)
      const readLayers = () => cdp.eval<{ title: string; fh: number; inside: boolean; squeezed: boolean; box: number[]; view: number[] }[]>(`[...document.querySelectorAll('article.cell')].filter((c) => c.querySelector('iframe')).map((c) => {
        const f = c.querySelector('iframe'), d = f.contentDocument, w = f.contentWindow
        const l = f.hasAttribute('data-popup') ? null : d?.querySelector('dialog[open], [popover]:popover-open')
        if (!l) return null
        const r = l.getBoundingClientRect()
        return { title: c.querySelector('h3, h2, .t')?.textContent ?? f.title, fh: f.getBoundingClientRect().height, inside: r.left >= -1 && r.top >= -1 && r.right <= w.innerWidth + 1 && r.bottom <= w.innerHeight + 1, squeezed: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, box: [r.left, r.top, r.right, r.bottom].map(Math.round), view: [w.innerWidth, w.innerHeight] }
      }).filter(Boolean)`)
      let layers = await readLayers()
      for (let i = 0; i < 12 && layers.some((l) => !l.inside); i++) { await wait(100); layers = await readLayers() } // a drawer slides in for 500 ms
      for (const q of ['sheet', 'dialog', 'alert-dialog', 'drawer']) if (p === `docs/components/${q}/`) assert.ok(layers.length > 0, `${p}: no open layer was found to judge`)
      // a toast or sonner frame shows a trigger or an open toast, and the toast lies over the window: its frame is 480 px high at least
      for (const h of await cdp.eval<number[]>(`[...document.querySelectorAll('iframe[data-src*="/sonner"], iframe[data-src*="/toast"], iframe[data-src*="-sonner"], iframe[data-src*="-toast"]')].map((f) => f.getBoundingClientRect().height)`)) assert.ok(h >= 480, `${p}: a toast or sonner frame is ${h} px high, under 480`)
      for (const l of layers) {
        assert.ok(l.fh >= 480, `${p}: the frame of "${l.title}" is ${l.fh} px high, under 480`)
        assert.ok(l.inside, `${p}: the open layer of "${l.title}" (${l.box}) is not inside its frame (${l.view})`)
        assert.ok(!l.squeezed, `${p}: the open layer of "${l.title}" is squeezed below its size`)
      }
      // the cells on the page are the map's rows of that page
      const onPage = await cdp.eval<number>(`document.querySelectorAll('article.cell').length`)
      assert.equal(onPage, names.rows.filter((r) => files(r).includes(p)).length, `${p}: its cell count`)
      assert.deepEqual(await cdp.eval('window.__errs'), [], `${p}: the page itself logged errors`)
      if (p === 'docs/components/accordion/') await shoot('accordion.png', 1500)
      if (p === 'docs/components/alert-dialog/') await shoot('alert-dialog.png', 2300)
      if (p === 'docs/components/button/') await shoot('button.png', 1900)
    }
    if (shots) {
      for (const [p, name] of [['docs/components/direction/', 'direction.png'], ['docs/utils/shimmer/', 'shimmer.png']] as const) {
        await go(p)
        await loadFrames()
        await shoot(name, 1600)
      }
    }
    // a frame is its own page in every style: each built example loads in New York, Nova and Rhea with no error
    const names2 = [...new Set(names.rows.filter((r) => r.status === 'have' && r.kind !== 'theme').map(frameName))]
    for (const st of STYLES) for (const n of names2) {
      await go(`view/${st}/${n}/`)
      assert.ok(await cdp.eval<boolean>(`!!document.querySelector('main')`), `/view/${st}/${n}/ is not a Culm page`)
      assert.deepEqual(await cdp.eval('window.__errs'), [], `/view/${st}/${n}/ logged errors`)
    }

    // where a frame puts its block, on a frame's own page 900 px wide (wider than a cell, so a cap shows). The numbers are shadcn's: `justify-center`, and the h-72, p-10, align and `*:max-w-*` of component-preview-tabs.tsx and the preview's mdx tag
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 800, deviceScaleFactor: 1, mobile: false })
    const placed = async (name: string, of: string) => {
      await go(`view/new-york/${name}/`)
      await cdp.eval('document.fonts.ready.then(() => true)')
      await wait(100)
      return cdp.eval<{ frame: number; top: number; bottom: number; mid: number; width: number }>(`(() => { const b = document.querySelector(${JSON.stringify(of)}).getBoundingClientRect(); return { frame: Math.round(document.querySelector('main>div').getBoundingClientRect().height), top: Math.round(b.top), bottom: Math.round(b.bottom), mid: Math.round((b.left + b.right) / 2), width: Math.round(b.width) } })()`)
    }
    const near = (got: number, want: number, what: string) => assert.ok(Math.abs(got - want) <= 1, `${what}: ${got}, not ${want}`)
    // no attributes: h-72, centred both ways
    const hover = await placed('tooltip-demo', 'main button')
    near(hover.frame, 288, 'tooltip-demo box height')
    near(hover.mid, 450, 'tooltip-demo centred across')
    near((hover.top + hover.bottom) / 2, 144, 'tooltip-demo centred down')
    // align="start" h-[300px] *:max-w-sm
    const acc = await placed('accordion-demo', 'main>div>*')
    assert.deepEqual([acc.frame, acc.top, acc.width, acc.mid], [300, 40, 384, 450], 'accordion-demo starts at the top of a 300 px box, capped and centred')
    // h-auto: the box is the block and its p-10
    const code = await placed('code-block-basic', 'main>div>*')
    assert.deepEqual([code.top, code.frame - code.bottom, code.mid], [40, 40, 450], 'code-block-basic: 40 px above and below, centred')
    // *:max-w-xs
    const input = await placed('input-demo', 'main>div>*')
    assert.deepEqual([input.width, input.mid], [320, 450], 'input-demo is capped at 320 and centred')
    near((input.top + input.bottom) / 2, 144, 'input-demo centred down')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })

    // the picker: Nova draws a shorter button than New York, a theme repaints the frame, a style the kit has not drawn says so, and the pick is kept
    const frame = (name: string) => `document.querySelector('article[data-frame="${name}"] iframe')`
    const pickSet = (k: string, v: string) => cdp.eval(`(() => { const s = document.getElementById('pick-${k}'); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change')) })()`)
    // the address is the loaded document's: the frame's `src` changes at once, while `contentDocument` is still the page before
    const buttonOf = (name: string) => cdp.eval<{ src: string; h: number; bg: string } | null>(`(() => { const f = ${frame(name)}; const b = f?.contentDocument?.querySelector('main button, main a'); return b && f.contentDocument.readyState === 'complete' ? { src: f.contentDocument.URL, h: Math.round(b.getBoundingClientRect().height), bg: getComputedStyle(b).backgroundColor } : null })()`)
    const until = async <T,>(read: () => Promise<T>, ok: (v: T) => boolean) => { let v = await read(); for (let i = 0; i < 100 && !ok(v); i++) { await wait(50); v = await read() } return v }
    await go('docs/components/button/')
    await loadFrames()
    const ny = await until(() => buttonOf('button-default'), (v) => !!v)
    assert.ok(ny?.src.endsWith('/view/nova/button-default/'), 'the default button is shown in Nova, as shadcn shows it')
    await pickSet('style', 'new-york')
    const ny2 = await until(() => buttonOf('button-default'), (v) => !!v && v.src.includes('/view/new-york/'))
    assert.ok(ny2 && ny2.src.endsWith('/view/new-york/button-default/'), 'the picker moved the frame to the New York build')
    await pickSet('style', 'nova')
    const nova = await until(() => buttonOf('button-default'), (v) => !!v && v.src.includes('/view/nova/'))
    assert.ok(nova && ny2 && nova.h < ny2.h, `a Nova button (${nova?.h} px) is not shorter than a New York one (${ny2?.h} px)`)
    assert.equal(await cdp.eval<string>(`document.querySelector('article[data-frame="button-default"] .pickcap').textContent`), 'Built in Nova.', 'the caption of a converted block (CONVERTED, W0.4) says it is built in Nova')
    await pickSet('theme', 'shadcn-zinc')
    const zinc = await until(() => buttonOf('button-default'), (v) => !!v && v.bg !== nova.bg)
    assert.notEqual(zinc?.bg, nova.bg, 'a theme did not repaint the frame')
    await pickSet('scheme', 'dark')
    assert.equal(await until(() => cdp.eval<string>(`${frame('button-default')}.contentDocument.querySelector('.s-site').className`), (c) => c.includes('s-scheme-dark')).then((c) => c.includes('s-scheme-dark')), true, 'the mode did not switch the frame to dark')
    await go('docs/components/alert-dialog/') // another page: the pick is kept
    assert.equal(await cdp.eval<string>(`document.getElementById('pick-style').value + '/' + document.getElementById('pick-theme').value + '/' + document.getElementById('pick-scheme').value`), 'nova/shadcn-zinc/dark')
    await loadFrames()
    const cellOf = await cdp.eval<{ picked: string | null; text: string; src: string }>(`(() => { const c = document.querySelector('article[data-frame="alert-dialog-demo"]'); return { picked: c.dataset.picked ?? null, text: c.querySelector('.pickcap').textContent, src: c.querySelector('iframe').src } })()`)
    assert.ok(cellOf.src.endsWith('/view/nova/alert-dialog-demo/'))
    assert.equal(cellOf.picked + '|' + cellOf.text, '|Built in Nova.')
    // every block is built in every style today, so mark one as New York's only: the picker must not pass it off as built
    const unbuilt = await cdp.eval<{ picked: string | null; text: string }>(`(() => { const c = document.querySelector('article[data-frame="alert-dialog-demo"]'); c.dataset.builtIn = c.dataset.drawn = 'new-york'; document.getElementById('pick-style').dispatchEvent(new Event('change')); return { picked: c.dataset.picked ?? null, text: c.querySelector('.pickcap').textContent } })()`)
    assert.equal(unbuilt.picked, 'other', 'a block not drawn in Nova looks like a built one')
    assert.match(unbuilt.text, /Not built in Nova yet/)
    await cdp.eval(`localStorage.removeItem('culm-parity-pick')`)

    const haveCells = names.rows.filter((r) => r.status === 'have').length
    assert.ok(frames >= haveCells, `${frames} frames seen on the ${pages.length} pages with a built cell; ${haveCells} cells are built`)
    console.log(`parity site: ${pages.length} pages, ${frames} frames loaded with no error, ${haveCells} built cells`)
  } finally {
    await page?.close()
    await server?.close()
    await rm(dir, { recursive: true, force: true })
  }
})
