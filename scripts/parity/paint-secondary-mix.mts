// Paints `color-mix(in oklch, var(--secondary), var(--foreground) 5%)` (the hover of a Nova or Rhea secondary button) in Chrome for each of the 26 Looks, light and dark, and writes scripts/parity/secondary-mix.json.
// Chrome's colour mixing is not the plain interpolation a script would write (stone light is #e7e7e7 painted, #e7e7e6 computed), so the value is read from the pixel Chrome paints.
// Run through the Chrome slot: SHADCN_SRC=<shadcn-ui/ui at c666d3cf> chrome-slot.sh node --import tsx scripts/parity/paint-secondary-mix.mts [--check]
// With --check it writes nothing and fails when the file differs from what Chrome paints now.
import fs from 'node:fs'
import path from 'node:path'
import { openPage } from '../../packages/base/src/index.ts'
import { KIT_ROOT, LEGACY, loadThemesTs, mergedThemes, sourceMdVars } from './themes-lib.mts'

const themes = mergedThemes(await loadThemesTs(path.resolve(process.env.SHADCN_SRC!)))
const legacy = sourceMdVars()
const looks = [...themes, ...LEGACY.map((name) => ({ name, light: legacy[name].light, dark: legacy[name].dark }))]
const page = await openPage('about:blank', 400, 300)
const out: Record<string, [string, string]> = {}
try {
  for (const t of looks) {
    const px = async (v: Record<string, string>) =>
      page.eval<string>(`(() => { const g = document.createElement('canvas').getContext('2d'); g.fillStyle = ${JSON.stringify(`color-mix(in oklch, ${v.secondary}, ${v.foreground} 5%)`)}; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('') })()`)
    out[t.name] = [await px(t.light), await px(t.dark)]
  }
} finally {
  await page.close()
}
const file = path.join(KIT_ROOT, 'scripts/parity/secondary-mix.json')
const text = JSON.stringify(out, null, 1) + '\n'
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== text) { console.error('secondary-mix.json differs from what Chrome paints now'); process.exit(1) }
  console.log('secondary-mix.json is what Chrome paints')
} else {
  fs.writeFileSync(file, text)
  console.log(JSON.stringify(out))
}
