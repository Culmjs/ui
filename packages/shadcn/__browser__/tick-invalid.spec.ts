import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'

const registry = createRegistry()
registry.use(ui)

// invalid=true on a tick control turns the label destructive (a stopgap until core draws the controls). Each block is a rest control and an invalid one in a form, in a real Chrome, light and dark: the label colour differs and the pixels differ.
for (const id of ['shadcn.checkbox', 'shadcn.radio-group', 'shadcn.switch'])
  test(`${id} invalid=true draws a destructive label, light and dark`, { timeout: 60_000 }, async () => {
    const site = emptySite('Ada', LOOK)
    const f = insertBlock(registry, 'shadcn.form', 'signup', 'f1')
    assert.ok(f.ok)
    f.root.children = ['a1', 'a2'].map((n, i) => {
      const r = insertBlock(registry, id, 'default', n)
      assert.ok(r.ok)
      let root = r.root
      for (const [k, v] of Object.entries({ label: 'Words', ...(i ? { invalid: true } : {}) })) {
        const s = applySetting(registry, root, k, v)
        assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
        root = s.root
      }
      root.props = { ...root.props, post: n }
      return root
    })
    site.pages[0].root.children = [f.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    const page = await openPage(`data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}`, 800, 600)
    try {
      for (const scheme of ['light', 'dark'] as const) {
        await page.setScheme(scheme)
        const colours = await page.eval<string[]>("[...document.querySelectorAll('form > label:not(.s-trap), form > fieldset')].map((l) => getComputedStyle(l).color)")
        assert.equal(colours.length, 2, scheme)
        assert.notEqual(colours[0], colours[1], `${scheme}: invalid looks like rest`)
        const rects = await page.eval<{ x: number; y: number; width: number; height: number }[]>("[...document.querySelectorAll('form > label:not(.s-trap), form > fieldset')].map((l) => { const r = l.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: 24 } })")
        const [a, b] = [await page.shot({ ...rects[0], y: rects[0].y }), await page.shot({ ...rects[1], y: rects[1].y })]
        assert.notEqual(a, b, `${scheme}: the pixels are the same`)
      }
    } finally {
      await page.close()
    }
  })
