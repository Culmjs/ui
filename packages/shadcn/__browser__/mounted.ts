// A block's page with its module mounted by hand: the module's own source on the block's own nodes, as core's islands host mounts a kept island.
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import type { Page } from '@culmjs/ui-base'
import type { StyleName } from '../src/styles/index.ts'
import { withBlocks, type Spec, type Where } from './popup-behaviour.ts'

/** `root` is a page expression giving the mounted element of one instance, from `m`, the n-th element matching `mark`. */
export async function withMounted(style: StyleName, name: string, mark: string, root: string, specs: Spec[], where: Where, run: (page: Page) => Promise<void>) {
  const code = transformSync(readFileSync(new URL(`../src/islands/${name}.ts`, import.meta.url), 'utf8'), { loader: 'ts', format: 'iife', globalName: '__kit' }).code
  await withBlocks(style, specs, where, async (page) => {
    await page.eval(`${code};for (const m of document.querySelectorAll(${JSON.stringify(mark)})) __kit.default(${root}); 1`)
    await run(page)
  })
}
