import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The Colors page's data: the Tailwind palettes of shadcn's /colors, in scripts/parity/tailwind-colors.json (written by scripts/parity/build-colors.mjs from apps/v4/registry/_legacy-colors.ts at the pin).
type Swatch = { name: string; scale: number; hex: string; rgb: string; hsl: string; oklch: string }
const data: { source: string; palettes: { name: string; swatches: Swatch[] }[] } = JSON.parse(readFileSync(join(import.meta.dirname, '../../../scripts/parity/tailwind-colors.json'), 'utf8'))

const PALETTES = ['neutral', 'stone', 'zinc', 'slate', 'gray', 'mauve', 'olive', 'mist', 'taupe', 'red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
const SCALE = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

test('colors: 26 palettes of 11 steps, in the order shadcn lists them, each swatch named <palette>-<step>', () => {
  assert.deepEqual(data.palettes.map((p) => p.name), PALETTES)
  for (const p of data.palettes) {
    assert.deepEqual(p.swatches.map((s) => s.scale), SCALE, p.name)
    assert.deepEqual(p.swatches.map((s) => s.name), SCALE.map((n) => `${p.name}-${n}`), p.name)
  }
  assert.equal(data.palettes.flatMap((p) => p.swatches).length, 286)
})

// One swatch of shadcn's own source disagrees with itself: violet-950's hex is indigo-950's (#1e1b4b) while its rgb, hsl and oklch are violet's (#2e1065). The data keeps the source's value as it is (the page shows what the source says);
// the exception is named here so that a fix in the source, or a second error, fails the test.
const SOURCE_ERRORS: Record<string, string> = { 'violet-950': 'hex is indigo-950\'s #1e1b4b; rgb(46,16,101) is #2e1065' }

test('colors: every swatch has a hex, and its rgb is that hex (but for the one error shadcn\'s source has)', () => {
  const off: string[] = []
  for (const s of data.palettes.flatMap((p) => p.swatches)) {
    assert.match(s.hex, /^#[0-9a-f]{6}$/, s.name)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.hex.slice(i, i + 2), 16))
    if (s.rgb !== `rgb(${r},${g},${b})`) off.push(s.name)
    assert.match(s.hsl, /^hsl\(\d+(\.\d+)?,\d+(\.\d+)?%,\d+(\.\d+)?%\)$/, s.name)
    assert.match(s.oklch, /^oklch\(\d(\.\d+)?,\d(\.\d+)?,\d+(\.\d+)?\)$/, s.name)
  }
  assert.deepEqual(off, Object.keys(SOURCE_ERRORS))
})

// With the pinned checkout at hand: every swatch's name and value is the source's, and the source has no palette or step the data lacks.
const SRC = process.env.SHADCN_SRC
test('colors: every swatch is shadcn\'s _legacy-colors.ts at the pin, name and value (skipped without SHADCN_SRC)', { skip: !SRC && 'SHADCN_SRC is not set' }, async () => {
  const text = readFileSync(join(SRC!, 'apps/v4/registry/_legacy-colors.ts'), 'utf8')
  const body = text.slice(0, text.indexOf('export const colorMapping')).replace(/\} as const\s*$/, '}')
  const { colors } = (await import(`data:text/javascript;base64,${Buffer.from(body).toString('base64')}`)) as { colors: Record<string, unknown> }
  const source = Object.entries(colors).filter(([, v]) => Array.isArray(v)) as [string, { scale: number; hex: string; rgb: string; hsl: string; oklch: string }[]][]
  assert.deepEqual(source.map(([n]) => n), data.palettes.map((p) => p.name))
  for (const [name, steps] of source) {
    const got = data.palettes.find((p) => p.name === name)!.swatches
    assert.equal(got.length, steps.length, name)
    for (const [i, s] of steps.entries()) assert.deepEqual(got[i], { name: `${name}-${s.scale}`, scale: s.scale, hex: s.hex, rgb: s.rgb, hsl: s.hsl, oklch: s.oklch }, `${name}-${s.scale}`)
  }
})
