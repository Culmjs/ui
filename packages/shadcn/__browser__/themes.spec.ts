import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openPage } from '@culmjs/ui-base'
import { LOOK_ORDER } from '../src/looks.ts'
import { parseVars, sourceMdVars } from '../../../scripts/parity/themes-lib.mts'

// The secondary button's hover in Nova and Rhea is `color-mix(in oklch, var(--secondary), var(--foreground) 5%)`: a value a script would only approximate, (it was a palette colour holding the pixel Chrome paints; it is core's mix now, in oklab,
// ). This paints both for each of the 26 Looks, light and dark, from the committed theme.css (SOURCE.md for gray and slate).
const REF = new URL('../../base/gate/reference/shadcn-themes/', import.meta.url)
const legacy = sourceMdVars()
const vars = (name: string) => (name === 'gray' || name === 'slate' ? legacy[name] : parseVars(readFileSync(new URL(`${name}.theme.css`, REF), 'utf8')))

test('secondary-mix (core\'s mix, in oklab) is within 2 levels of what Chrome paints for shadcn\'s color-mix(in oklch, secondary, foreground 5%), in every Look, light and dark', { timeout: 120_000 }, async () => {
  const page = await openPage('about:blank', 400, 300)
  try {
    for (const name of LOOK_ORDER) {
      const v = vars(name)
      const paint = (space: string, mode: 'light' | 'dark') =>
        page.eval<number[]>(`(() => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = ${JSON.stringify('X')}.replace('X', 'color-mix(in ' + ${JSON.stringify(space)} + ', ' + ${JSON.stringify(v[mode].secondary)} + ', ' + ${JSON.stringify(v[mode].foreground)} + ' 5%)'); g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) })()`)
      for (const mode of ['light', 'dark'] as const) {
        const [a, b] = [await paint('oklch', mode), await paint('oklab', mode)]
        assert.ok(a.every((x, i) => Math.abs(x - b[i]) <= 2), `${name} ${mode}: oklch ${a} against oklab ${b}`)
      }
    }
  } finally {
    await page.close()
  }
})
