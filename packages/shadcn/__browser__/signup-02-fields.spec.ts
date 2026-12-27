// signup-02's four fields can be seen, in every style, light and dark: each has a fill or a border that differs from what lies behind it. shadcn's Rhea file leaves them invisible; the owner chose Rhea's own
// input (2026-12-27), so in Rhea each is also drawn as signup-01's, the same style's input on a screen that passes no class.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'

// per input: its fill and border, the first painted background behind it, and whether either differs from that (a fully transparent colour draws nothing)
const PROBE = `[...document.querySelectorAll('form input:not([tabindex]):not([type=hidden])')].map((e) => {
  const clear = (c) => c === 'transparent' || /(, 0|\\/ 0)\\)$/.test(c)
  let behind = 'rgb(255, 255, 255)'
  for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (!clear(c)) { behind = c; break } }
  const s = getComputedStyle(e)
  const fill = !clear(s.backgroundColor) && s.backgroundColor !== behind
  const border = parseFloat(s.borderTopWidth) > 0 && !clear(s.borderTopColor) && s.borderTopColor !== behind
  return { paint: s.backgroundColor + ' | ' + s.borderTopColor, seen: fill || border }
})`

test('signup-02\'s four fields are seen in every style, light and dark, and Rhea\'s are Rhea\'s own input', { timeout: 300_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'signup-02-fields-'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    for (const style of ['new-york', 'nova', 'rhea'] as const) {
      const plugin = makePlugin(style)
      const registry = createRegistry()
      registry.use(plugin)
      const shot = async (block: string, scheme: 'light' | 'dark') => {
        const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
        const r = insertBlock(registry, block, 'default', 's1')
        assert.ok(r.ok)
        site.pages[0].root.children = [r.root]
        const c = compilePage(site, 'home', { registry })
        assert.ok(c.ok)
        writeFileSync(join(dir, 'p.html'), c.html)
        await page.setScheme(scheme)
        await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
        await new Promise((res) => setTimeout(res, 800))
        return page.eval<{ paint: string; seen: boolean }[]>(PROBE)
      }
      for (const scheme of ['light', 'dark'] as const) {
        const fields = await shot('shadcn.signup-02', scheme)
        assert.equal(fields.length, 4, `${style} ${scheme}: four inputs`)
        assert.deepEqual(fields.filter((f) => !f.seen), [], `${style} ${scheme}: invisible fields`)
        if (style !== 'rhea') continue
        const own = (await shot('shadcn.signup-01', scheme))[0].paint
        assert.deepEqual(fields.map((f) => f.paint), [own, own, own, own], `rhea ${scheme}: signup-01's input`)
      }
    }
  } finally {
    await page.close()
  }
})
