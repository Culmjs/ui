import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openPage } from '@culmjs/ui-base'
import { EXTRA } from '../src/styles/theme-extra.ts'
import { LOOK_ORDER } from '../src/looks.ts'
import { parseVars, sourceMdVars } from '../../../scripts/parity/themes-lib.mts'

// The secondary button's hover in Nova and Rhea is `color-mix(in oklch, var(--secondary), var(--foreground) 5%)`: a value a script would only approximate, so styles/theme-extra.ts holds the pixel Chrome paints
// (scripts/parity/paint-secondary-mix.mts). This paints it again for each of the 26 Looks, light and dark, from the committed theme.css (SOURCE.md for gray and slate).
const REF = new URL('../../base/gate/reference/shadcn-themes/', import.meta.url)
const legacy = sourceMdVars()
const vars = (name: string) => (name === 'gray' || name === 'slate' ? legacy[name] : parseVars(readFileSync(new URL(`${name}.theme.css`, REF), 'utf8')))

test('secondary-mix of every Look is the colour Chrome paints for color-mix(in oklch, secondary, foreground 5%)', { timeout: 120_000 }, async () => {
  const page = await openPage('about:blank', 400, 300)
  try {
    for (const name of LOOK_ORDER) {
      const v = vars(name)
      const painted = await Promise.all(
        (['light', 'dark'] as const).map((mode) =>
          page.eval<string>(`(() => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = ${JSON.stringify(`color-mix(in oklch, ${v[mode].secondary}, ${v[mode].foreground} 5%)`)}; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('') })()`),
        ),
      )
      assert.deepEqual([...EXTRA.nova['secondary-mix'][name]], painted, name)
      assert.deepEqual([...EXTRA.rhea['secondary-mix'][name]], painted, name)
    }
  } finally {
    await page.close()
  }
})
