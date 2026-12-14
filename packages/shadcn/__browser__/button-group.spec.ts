import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'
import { LOOK } from '../__tests__/fixture.ts'
import { openPage } from '@culmjs/ui-base'

const registry = createRegistry()
registry.use(ui)

// Core folds a row to a column at 600 px and below unless a phone layer sets a direction.
for (const width of [390, 600]) {
  test(`at ${width} px the three group buttons share one row and stay inside the viewport`, async () => {
    const r = insertBlock(registry, 'shadcn.button-group', 'default', 'bg1')
    assert.ok(r.ok)
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok)
    const dir = await mkdtemp(join(tmpdir(), 'culm-ui-page-'))
    await writeFile(join(dir, 'index.html'), compiled.html)
    const page = await openPage(pathToFileURL(join(dir, 'index.html')).href, width, 844)
    try {
      const boxes = await page.eval<{ top: number; left: number; right: number }[]>(
        `[...document.querySelectorAll('a')].map((a) => { const b = a.getBoundingClientRect(); return { top: b.top, left: b.left, right: b.right } })`,
      )
      assert.equal(boxes.length, 3)
      assert.equal(new Set(boxes.map((b) => b.top)).size, 1, JSON.stringify(boxes))
      for (const b of boxes) assert.ok(b.left >= 0 && b.right <= width, JSON.stringify(boxes))
      assert.ok(boxes[0].right <= boxes[1].left + 1 && boxes[1].right <= boxes[2].left + 1, JSON.stringify(boxes))
    } finally {
      await page.close()
      await rm(dir, { recursive: true, force: true })
    }
  })
}
