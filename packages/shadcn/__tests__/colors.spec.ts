import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { shadcnFile, sourceColors, type Palette } from '../../../scripts/parity/colors-lib.mts'

// The Colors page's data: the Tailwind palettes as shadcn's /colors shows them, in scripts/parity/tailwind-colors.json.
// build-colors.mjs writes it by running the pinned getColors() (apps/v4/lib/colors.ts), so each swatch has the page's own className, var, foreground and reshaped rgb, hsl and oklch.
const data: { source: string; palettes: Palette[] } = JSON.parse(readFileSync(join(import.meta.dirname, '../../../scripts/parity/tailwind-colors.json'), 'utf8'))

const PALETTES = ['neutral', 'stone', 'zinc', 'slate', 'gray', 'mauve', 'olive', 'mist', 'taupe', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
const SCALE = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

test('colors: 26 palettes of 11 steps, in the order shadcn lists them, each swatch named <palette>-<step>', () => {
  assert.deepEqual(data.palettes.map((p) => p.name), PALETTES)
  for (const p of data.palettes) {
    assert.deepEqual(p.swatches.map((s) => s.scale), SCALE, p.name)
    assert.deepEqual(p.swatches.map((s) => s.id), SCALE.map((n) => `${p.name}-${n}`), p.name)
    assert.deepEqual(p.swatches.map((s) => s.className), SCALE.map((n) => `${p.name}-${n}`), p.name)
    assert.deepEqual(p.swatches.map((s) => s.var), SCALE.map((n) => `--color-${p.name}-${n}`), p.name)
  }
  assert.equal(data.palettes.flatMap((p) => p.swatches).length, 286)
})

// One swatch of shadcn's own source disagrees with itself: violet-950's hex is indigo-950's (#1e1b4b) while its rgb, hsl and oklch are violet's (#2e1065). The data keeps the source's value as it is (the page shows what the source says);
// the exception is named here so that a fix in the source, or a second error, fails the test.
const SOURCE_ERRORS: Record<string, string> = { 'violet-950': 'hex is indigo-950\'s #1e1b4b; rgb 46 16 101 is #2e1065' }

// The forms getColors() gives (not the raw forms of _legacy-colors.ts): spaces, not commas and no function name, but for oklch, which keeps its function.
const toLinear = (n: number) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4)
test('colors: every swatch is in the page\'s form: hex, "r g b", "h s% l%", "oklch(l c h)", and a foreground that follows the luminance', () => {
  const off: string[] = []
  for (const s of data.palettes.flatMap((p) => p.swatches)) {
    assert.match(s.hex, /^#[0-9a-f]{6}$/, s.id)
    assert.match(s.rgb, /^\d+ \d+ \d+$/, s.id)
    assert.match(s.hsl, /^\d+(\.\d+)? \d+(\.\d+)?% \d+(\.\d+)?%$/, s.id)
    assert.match(s.oklch, /^oklch\(\d(\.\d+)? \d(\.\d+)? \d+(\.\d+)?\)$/, s.id)
    const [r, g, b] = s.rgb.split(' ').map(Number)
    if (s.hex !== `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`) off.push(s.id)
    const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
    assert.equal(s.foreground, luminance > 0.179 ? '#000' : '#fff', `${s.id} foreground`)
  }
  assert.deepEqual(off, Object.keys(SOURCE_ERRORS))
})

// With the pinned checkout at hand: the data is what the page's own getColors() returns, read from the git objects when the file is not on disk.
const SRC = process.env.SHADCN_SRC
test('colors: the data is the pinned getColors() of lib/colors.ts, every field of every swatch (skipped without SHADCN_SRC)', { skip: !SRC && 'SHADCN_SRC is not set' }, async () => {
  const source = await sourceColors(SRC!)
  assert.deepEqual(source.map((p) => p.name), data.palettes.map((p) => p.name))
  assert.deepEqual(data.palettes, source)
})

test('colors: the transforms are the ones lib/colors.ts has (skipped without SHADCN_SRC)', { skip: !SRC && 'SHADCN_SRC is not set' }, () => {
  const lib = shadcnFile(SRC!, 'apps/v4/lib/colors.ts')
  for (const part of ['"$1 $2 $3"', '/^hsl\\(([\\d.]+),([\\d.]+%),([\\d.]+%)\\)$/', 'luminance > 0.179 ? "#000" : "#fff"', 'className: `${name}-${color.scale}`', 'var: `--color-${name}-${color.scale}`']) assert.ok(lib.includes(part), `lib/colors.ts has ${part}`)
})
