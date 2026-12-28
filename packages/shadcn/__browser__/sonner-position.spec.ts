import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { SETTLE } from './settle.ts'

// Sonner's `position`, on the rendered boxes of a real Chrome: the toast sits 24 px from the two edges it names (16 px under 600), centred for -center, 356 px wide, and the
// motion spec's slide enters from the edge it is pinned to. The six places of sonner's own css (`[data-x-position]`, `[data-y-position]`, offset 24px, mobile 16px).
const POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right']

for (const style of STYLES)
  test(`${style} sonner: the six positions put the toast where sonner puts it, at 800 and at 390 px`, { timeout: 120_000 }, async () => {
    for (const position of POSITIONS) {
      const registry = createRegistry()
      const plugin = makePlugin(style)
      registry.use(plugin)
      const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
      const r = insertBlock(registry, 'shadcn.sonner', 'default', 'b1')
      assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
      let root = r.root
      for (const [k, v] of Object.entries({ position, open: true })) {
        const a = applySetting(registry, root, k, v)
        assert.ok(a.ok, JSON.stringify(a))
        root = a.root
      }
      site.pages[0].root.children = [root]
      const compiled = compilePage(site, 'home', { registry })
      assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
      const dir = await mkdtemp(join(tmpdir(), 'culm-sonner-pos-'))
      await writeFile(join(dir, 'page.html'), compiled.html)
      for (const [width, edge] of [[800, 24], [390, 16]] as const) {
        const page = await openPage(pathToFileURL(join(dir, 'page.html')).href, width, 600)
        try {
          await page.eval('document.fonts.ready.then(() => true)')
          await page.eval('new Promise((r) => setTimeout(r, 900))') // the 400 ms slide-in at load
          await page.eval(SETTLE)
          const box = await page.eval<{ x: number; y: number; w: number; h: number; vw: number; vh: number }>(`(() => { const e = document.querySelector('[popover]').firstElementChild; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, vw: document.documentElement.clientWidth, vh: innerHeight } })()`)
          const where = `${position} at ${width}`
          const [v, h] = position.split('-')
          assert.ok(Math.abs(box.w - (width <= 600 ? width - 2 * edge : 356)) < 1, `${where}: ${box.w} wide`)
          if (v === 'top') assert.ok(Math.abs(box.y - edge) < 1, `${where}: ${box.y} from the top`)
          else assert.ok(Math.abs(box.vh - (box.y + box.h) - edge) < 1, `${where}: ${box.vh - box.y - box.h} from the bottom`)
          if (h === 'left') assert.ok(Math.abs(box.x - edge) < 1, `${where}: ${box.x} from the left`)
          else if (h === 'right') assert.ok(Math.abs(box.vw - (box.x + box.w) - edge) < 1, `${where}: ${box.vw - box.x - box.w} from the right`)
          else assert.ok(Math.abs(box.x + box.w / 2 - box.vw / 2) < 1, `${where}: centred, at ${box.x + box.w / 2} of ${box.vw}`)
        } finally {
          await page.close()
        }
      }
      await rm(dir, { recursive: true, force: true })
    }
  })
