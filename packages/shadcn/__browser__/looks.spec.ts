import test from 'node:test'
import assert from 'node:assert/strict'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { VALUES } from '../src/palette.ts'

const registry = createRegistry()
registry.use(ui)

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16)
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`
}

test('each of the 5 looks renders shadcn.button default with that look\'s --primary', { timeout: 120_000 }, async () => {
  assert.equal(ui.looks!.length, 5)
  const seen = new Set<string>()
  for (const look of ui.looks!) {
    const name = look.id.slice('shadcn-'.length) as keyof typeof VALUES
    const site = emptySite('Ada', look)
    const r = insertBlock(registry, 'shadcn.button', 'default', 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 800)
    try {
      for (const [i, scheme] of (['light', 'dark'] as const).entries()) {
        await page.setScheme(scheme)
        // the button's transition-all (150 ms) fades the fill after a scheme change: read it settled
        await page.eval(`Promise.all(document.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => 0))).then(() => true)`)
        const bg = await page.eval<string>(`getComputedStyle(document.querySelector('main button')).backgroundColor`)
        assert.equal(bg, rgb(VALUES[name].primary[i]), `${look.id} ${scheme}`)
        seen.add(`${bg}`)
      }
    } finally {
      await page.close()
    }
  }
  assert.equal(seen.size, 10, [...seen].join(' ')) // five bases, light and dark: ten different fills
})
