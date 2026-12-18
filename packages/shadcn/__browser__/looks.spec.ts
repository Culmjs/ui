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

test('each of the 26 looks renders shadcn.button default with that look\'s --primary', { timeout: 400_000 }, async () => {
  assert.equal(ui.looks!.length, 26)
  const seen = new Set<string>()
  for (const look of ui.looks!) {
    const name = look.id.slice('shadcn-'.length) as keyof typeof VALUES
    const site = emptySite('Ada', look)
    const r = insertBlock(registry, 'shadcn.button', 'default', 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    // a spinner and a skeleton beside the button: their motions never finish, so the wait below must not wait for them
    const loop = ['shadcn.spinner', 'shadcn.skeleton'].map((b, n) => {
      const m = insertBlock(registry, b, b === 'shadcn.spinner' ? 'default' : 'line', `m${n}`)
      assert.ok(m.ok, m.ok ? '' : JSON.stringify(m.problems))
      return m.root
    })
    site.pages[0].root.children = [r.root, ...loop]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
    const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 1280, 800)
    try {
      for (const [i, scheme] of (['light', 'dark'] as const).entries()) {
        await page.setScheme(scheme)
        // the button's transition-all (150 ms) fades the fill after a scheme change: read it settled. Only transitions are awaited: core's motion runtime loops the spinner and the skeleton forever
        assert.ok(await page.eval<number>(`document.getAnimations({ subtree: true }).filter((a) => !(a instanceof CSSTransition)).length`) >= 2, 'the page loops its spinner and skeleton')
        await page.eval(`Promise.all(document.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => 0))).then(() => true)`)
        const bg = await page.eval<string>(`getComputedStyle(document.querySelector('main button')).backgroundColor`)
        assert.equal(bg, rgb(VALUES[name].primary[i]), `${look.id} ${scheme}`)
        seen.add(`${bg}`)
      }
    } finally {
      await page.close()
    }
  }
  // 26 Looks, light and dark: as many different fills as there are different primaries in the palette tables (a colour theme's dark primary can be another Look's)
  assert.equal(seen.size, new Set(ui.looks!.flatMap((l) => VALUES[l.id.slice('shadcn-'.length) as keyof typeof VALUES].primary.map((p) => rgb(p)))).size, [...seen].join(' '))
})
