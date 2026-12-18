#!/usr/bin/env node
// Writes scripts/parity/tailwind-colors.json: the Tailwind palettes of shadcn's /colors page, one swatch per palette and step with the name and the four values shadcn lists.
// Source: apps/v4/registry/_legacy-colors.ts at the pin (`colors`, the file the map names for /colors): 26 palettes of 11 steps, 50 to 950, each step with hex, rgb, hsl and oklch strings kept verbatim.
// The page's own files (apps/v4/lib/colors.ts and components/color-palette.tsx, which turn this data into the swatches' class and variable text) are not in the checkout nor in its git objects, so only
// what _legacy-colors.ts holds is here: black, white and the three keywords (inherit, current, transparent) are not swatches of a palette and are left out.
// Run: SHADCN_SRC=<shadcn-ui/ui at c666d3cf> node scripts/parity/build-colors.mjs
import fs from 'node:fs'
import path from 'node:path'

if (!process.env.SHADCN_SRC) {
  console.error('Set SHADCN_SRC to a shadcn-ui/ui checkout at c666d3cf (see scripts/parity/README.md).')
  process.exit(1)
}
const text = fs.readFileSync(path.join(process.env.SHADCN_SRC, 'apps/v4/registry/_legacy-colors.ts'), 'utf8')
const body = text.slice(0, text.indexOf('export const colorMapping')).replace(/\} as const\s*$/, '}') // the data object, without its `as const` and without the file's second export
const { colors } = await import(`data:text/javascript;base64,${Buffer.from(body).toString('base64')}`)
const palettes = Object.entries(colors)
  .filter(([, v]) => Array.isArray(v))
  .map(([name, steps]) => ({ name, swatches: steps.map((s) => ({ name: `${name}-${s.scale}`, scale: s.scale, hex: s.hex, rgb: s.rgb, hsl: s.hsl, oklch: s.oklch })) }))
const out = { source: 'shadcn-ui/ui c666d3cf934de461faf5ebfb24717cf06ab3bbd5 apps/v4/registry/_legacy-colors.ts', palettes }
fs.writeFileSync(path.join(import.meta.dirname, 'tailwind-colors.json'), JSON.stringify(out, null, 1) + '\n')
console.log(`${palettes.length} palettes, ${palettes.reduce((n, p) => n + p.swatches.length, 0)} swatches`)
