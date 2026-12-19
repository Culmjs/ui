#!/usr/bin/env node
// Writes scripts/parity/tailwind-colors.json: the Tailwind palettes as shadcn's /colors page shows them (26 palettes of 11 steps, 50 to 950).
// It runs the pinned `getColors()` of apps/v4/lib/colors.ts (see colors-lib.mts), so each swatch is what the page holds: id and className (`neutral-50`), var (`--color-neutral-50`), scale, hex,
// rgb ("250 250 250"), hsl ("0 0% 98%"), oklch ("oklch(0.99 0.00 0)") and foreground (`#000` or `#fff`, from the luminance). The page draws the oklch as the swatch and the className as its label, and a click copies the chosen format.
// Black, white and the keywords of _legacy-colors.ts are not arrays and are not on the page.
// Run: SHADCN_SRC=<shadcn-ui/ui at c666d3cf> node --import tsx scripts/parity/build-colors.mjs
import fs from 'node:fs'
import path from 'node:path'
import { sourceColors } from './colors-lib.mts'

if (!process.env.SHADCN_SRC) {
  console.error('Set SHADCN_SRC to a shadcn-ui/ui checkout at c666d3cf (see scripts/parity/README.md).')
  process.exit(1)
}
const palettes = await sourceColors(process.env.SHADCN_SRC)
const out = { source: 'shadcn-ui/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 apps/v4/lib/colors.ts getColors() over apps/v4/registry/_legacy-colors.ts', palettes }
fs.writeFileSync(path.join(import.meta.dirname, 'tailwind-colors.json'), JSON.stringify(out, null, 1) + '\n')
console.log(`${palettes.length} palettes, ${palettes.reduce((n, p) => n + p.swatches.length, 0)} swatches`)
