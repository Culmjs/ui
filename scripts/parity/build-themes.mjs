#!/usr/bin/env node
// Builds, from shadcn's own theme values at the pin:
//   packages/base/gate/reference/shadcn-themes/<name>.theme.css   the 24 themes as the create page applies them (base colour, or neutral with the theme over it), values verbatim
//   packages/shadcn/src/theme-values.ts                           the 21 palette tables not in palette.ts (mauve, olive, mist, taupe and the 17 colour themes), literal hex
//   packages/shadcn/src/styles/theme-extra.ts                     the three extra colours of Nova and Rhea (card-ring, secondary-mix, ring-30), literal hex, for all 26 Looks
// Run: SHADCN_SRC=<shadcn-ui/ui at c666d3cf> node --import tsx scripts/parity/build-themes.mjs     (reads local files only)
// `secondary-mix` is painted in Chrome (scripts/parity/paint-secondary-mix.mts writes secondary-mix.json): it is `color-mix(in oklch, ...)`, which a script here would only approximate.
import fs from 'node:fs'
import path from 'node:path'
import { checkLook } from '@culmjs/core'
import { oklchToHex } from '../../packages/base/src/oklch.ts'
import { KIT_ROOT, REF_DIR, LEGACY, loadThemesTs, mergedThemes, sourceMdVars } from './themes-lib.mts'

if (!process.env.SHADCN_SRC) {
  console.error('Set SHADCN_SRC to a shadcn-ui/ui checkout at c666d3cf (see scripts/parity/README.md).')
  process.exit(1)
}
const themes = mergedThemes(await loadThemesTs(path.resolve(process.env.SHADCN_SRC)))
const legacy = sourceMdVars()
const all = [...themes, ...LEGACY.map((name) => ({ name, light: legacy[name].light, dark: legacy[name].dark }))]

// ---------- the reference theme.css of each theme
const template = fs.readFileSync(path.join(KIT_ROOT, 'packages/base/gate/reference/shadcn/theme.css'), 'utf8')
const head = template.slice(template.indexOf('\n@custom-variant') + 1, template.indexOf('\n:root {') + 1)
const tail = template.slice(template.indexOf('@layer base'))
const block = (sel, vars) => `${sel} {\n${Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}\n`
fs.mkdirSync(REF_DIR, { recursive: true })
for (const t of themes) {
  const note = t.kind === 'base-colour' ? `the base colour ${t.name}, its own cssVars` : `the colour theme ${t.name} over the neutral base (create page: { ...neutral, ...theme }); the theme sets ${t.sets.light.length} variables in light and ${t.sets.dark.length} in dark`
  const css = `/* shadcn-ui/ui at c666d3cf934de461faf5ebfb24717cf06ab3bbd5: apps/v4/registry/themes.ts, ${note}. Values verbatim.
   Mappings, the dark variant and the base rules are packages/base/gate/reference/shadcn/theme.css's (the neutral page's), unchanged.
   Written by scripts/parity/build-themes.mjs. */
${head}${block(':root', t.light)}\n${block('.dark', t.dark)}\n${tail}`
  fs.writeFileSync(path.join(REF_DIR, `${t.name}.theme.css`), css)
}

// ---------- the cells every theme's reference page holds: a button (default, secondary), a badge (default, secondary), a card and an input, as the New York pages of those four write them
// A cell is an element at the column's own indent (4 spaces) in button.html, badge.html, card.html and input.html; the first of each (and the second of button and badge) is copied, class strings verbatim.
const ref = (f) => fs.readFileSync(path.join(KIT_ROOT, 'packages/base/gate/reference/shadcn', f), 'utf8').split('\n')
const cellsOf = (f) => {
  const lines = ref(f)
  const out = []
  for (let i = 0; i < lines.length; i++) {
    if (!/^ {4}<[a-z]/.test(lines[i])) continue
    const open = lines[i].match(/^ {4}<([a-z]+)/)[1]
    let j = i
    if (open === 'input') { out.push([lines[i]]); continue } // a void element: the cell is its one line
    while (!(lines[j].trimEnd().endsWith(`</${open}>`) && (j === i ? lines[j].includes(`</${open}>`) : /^ {4}<\/[a-z]+>$/.test(lines[j])))) j++
    out.push(lines.slice(i, j + 1))
    i = j
  }
  return out
}
const indent = (cell, by) => cell.map((l) => ' '.repeat(by) + l).join('\n')
const [btn1, btn2] = cellsOf('button.html')
const [bdg1, bdg2] = cellsOf('badge.html')
const [card1] = cellsOf('card.html')
const [input1] = cellsOf('input.html')
fs.writeFileSync(path.join(REF_DIR, 'cells.html'), `<!-- The cells of every theme's reference page (the theme is the page's theme.css: <name>.theme.css), class strings verbatim from the New York pages of the same folder's parent (shadcn-ui/ui apps/v4/registry/new-york-v4/ui at c666d3cf934de461faf5ebfb24717cf06ab3bbd5):
     button.html children 1 and 2 (default, secondary), badge.html children 1 and 2 (default, secondary, as a <span>), card.html child 1 (title, description, content, footer button), input.html child 1 (rest).
     The column has three children: 1 a column of the two buttons and the two badges (items-start), 2 the card, 3 a form holding the input. Written by scripts/parity/build-themes.mjs. -->
<main>
  <div class="flex flex-col gap-4 p-6">
    <div class="flex flex-col items-start gap-4">
${indent(btn1, 2)}
${indent(btn2, 2)}
${indent(bdg1, 2)}
${indent(bdg2, 2)}
    </div>
${card1.join('\n')}
    <form class="flex flex-col gap-4">
${indent(input1, 2)}
    </form>
  </div>
</main>
`)

// ---------- the palette values: the 18 variables, then the opacity entries and tinted, in palette.ts's order
const paletteSrc = fs.readFileSync(path.join(KIT_ROOT, 'packages/shadcn/src/palette.ts'), 'utf8')
const NAMES = [...[...paletteSrc.matchAll(/export const NAMES = \[([^\]]*)\]/g)][0][1].matchAll(/'([^']+)'/g)].map((m) => m[1])
const tinted = (primary, lightness) => {
  const [, , C, H] = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(primary)
  return oklchToHex(`oklch(${lightness} ${Number(C) * 0.4} ${H})`)
}
function values(t) {
  const out = {}
  for (const k of NAMES) {
    const m = /^(.+)-(\d+)$/.exec(k)
    if (k === 'tinted') out[k] = [tinted(t.light.primary, 0.93), tinted(t.dark.primary, 0.3)]
    else if (m && m[1] !== 'primary-foreground') out[k] = [oklchToHex(t.light[m[1]], Number(m[2])), oklchToHex(t.dark[m[1]], Number(m[2]))]
    else out[k] = [oklchToHex(t.light[k]), oklchToHex(t.dark[k])]
  }
  return out
}
const NEW = themes.filter((t) => !['neutral', 'stone', 'zinc'].includes(t.name))

// A Look's `brand` is core's own colour (links, the focus outline), and core's checkLook refuses a Look whose brand has less than 4.5:1 against its background. shadcn's primary of 17 of the colour
// themes is below that (a dark blue on near-black, a pale lime on white), so a registered Look could not use it. The palette keeps shadcn's --primary (shadcn-primary); the Look's brand is the
// first of the theme's own colours that passes, in this fixed order: primary, sidebar-primary, then chart-3, chart-2, chart-4, chart-1, chart-5 (not the nearest to the primary: the first that passes).
// Only the Looks that need it are listed, with the variable each mode took (THEME_BRAND_FROM), which __tests__/themes.spec.ts pins.
const CANDIDATES = ['primary', 'sidebar-primary', 'chart-3', 'chart-2', 'chart-4', 'chart-1', 'chart-5']
const bg = (t) => [oklchToHex(t.light.background), oklchToHex(t.dark.background)]
const look = (t, brand, darkBrand) => ({ id: 'x', name: 'x', family: 'Minimal', headingFont: 'sys:sans', bodyFont: 'sys:sans', corners: 10, dark: 'auto', bg: bg(t)[0], ink: oklchToHex(t.light.foreground), brand, darkBg: bg(t)[1], darkInk: oklchToHex(t.dark.foreground), darkBrand })
const brandOf = (t, mode) => {
  const label = mode === 'light' ? 'In light, the brand' : 'In dark, the brand'
  for (const c of CANDIDATES) {
    const hex = oklchToHex(t[mode][c])
    const problems = checkLook(mode === 'light' ? look(t, hex, '#ffffff') : look(t, '#000000', hex)).filter((p) => p.startsWith(label))
    if (!problems.length) return { c, hex }
  }
  throw new Error(`${t.name} ${mode}: none of ${CANDIDATES} passes core's brand contrast`)
}
const brands = {}
const from = {}
for (const t of NEW) {
  const l = brandOf(t, 'light'), d = brandOf(t, 'dark')
  if (l.c !== 'primary' || d.c !== 'primary') { brands[t.name] = [l.hex, d.hex]; from[t.name] = [l.c, d.c] }
}
const entry = (o) => `    ${/^[a-z]+$/.test(o[0]) ? o[0] : `'${o[0]}'`}: ['${o[1][0]}', '${o[1][1]}'],`
const tables = NEW.map((t) => `  ${t.name}: {\n${Object.entries(values(t)).map(entry).join('\n')}\n  },`).join('\n')
fs.writeFileSync(path.join(KIT_ROOT, 'packages/shadcn/src/theme-values.ts'), `// GENERATED by scripts/parity/build-themes.mjs from shadcn's themes.ts at c666d3cf934de461faf5ebfb24717cf06ab3bbd5: do not edit by hand.
// The palette values (palette.ts: VALUES) of the 21 Looks palette.ts does not list: the base colours mauve, olive, mist and taupe, and the 17 colour themes, each on the neutral base.
// A colour theme is neutral's variables with the theme's primary, primary-foreground, secondary and secondary-foreground over them (create page: { ...neutral, ...theme }); every entry
// derived from one of those (the opacity entries, tinted) follows. Literal hex like palette.ts, oklch converted by packages/base/src/oklch.ts. [light, dark]. Checked against the
// committed reference/shadcn-themes/<name>.theme.css by __tests__/themes.spec.ts.
type Pair = readonly [\`#\${string}\`, \`#\${string}\`]

export const THEME_VALUES = {
${tables}
} as const satisfies Record<string, Record<string, Pair>>

/** The Look's \`brand\` where shadcn's primary is under core's 4.5:1 floor on the Look's background (checkLook): the theme's own first colour that passes, [light, dark], in the order of build-themes.mjs's CANDIDATES. */
export const THEME_BRANDS: Record<string, Pair> = {
${Object.entries(brands).map(([n, p]) => `  ${n}: ['${p[0]}', '${p[1]}'],`).join('\n')}
}

/** Which variable of the theme each mode of THEME_BRANDS is, [light, dark]: 'primary' where shadcn's own primary passes. */
export const THEME_BRAND_FROM: Record<string, readonly [string, string]> = {
${Object.entries(from).map(([n, p]) => `  ${n}: ['${p[0]}', '${p[1]}'],`).join('\n')}
}
`)

// ---------- Nova's and Rhea's extra colours, per Look
const mixFile = path.join(KIT_ROOT, 'scripts/parity/secondary-mix.json')
const mix = fs.existsSync(mixFile) ? JSON.parse(fs.readFileSync(mixFile, 'utf8')) : null
const alpha = (hex6, pct) => `${hex6}${Math.round((pct / 100) * 255).toString(16).padStart(2, '0')}`
const v = (t, n) => [oklchToHex(t.light[n]), oklchToHex(t.dark[n])]
const extra = { nova: { 'card-ring': {}, 'secondary-mix': {} }, rhea: { 'card-ring': {}, 'secondary-mix': {}, 'ring-30': {} } }
for (const t of all) {
  const [fl, fd] = v(t, 'foreground')
  const [rl, rd] = v(t, 'ring')
  extra.nova['card-ring'][t.name] = [alpha(fl, 10), alpha(fd, 10)]
  extra.rhea['card-ring'][t.name] = [alpha(fl, 5), alpha(fd, 10)]
  extra.rhea['ring-30'][t.name] = [alpha(rl, 30), alpha(rd, 30)]
  if (mix) for (const s of ['nova', 'rhea']) extra[s]['secondary-mix'][t.name] = mix[t.name]
}
if (!mix) console.log('scripts/parity/secondary-mix.json is missing: styles/theme-extra.ts is not written (run paint-secondary-mix.mts through the Chrome slot, then this again)')
else {
  const body = (s) => Object.entries(extra[s]).map(([k, per]) => `    '${k}': {\n${Object.entries(per).map(([b, p]) => `      ${b}: ['${p[0]}', '${p[1]}'],`).join('\n')}\n    },`).join('\n')
  fs.writeFileSync(path.join(KIT_ROOT, 'packages/shadcn/src/styles/theme-extra.ts'), `// GENERATED by scripts/parity/build-themes.mjs: do not edit by hand. The three extra colours of Nova and Rhea (styles/palette.ts says what each is), per Look, [light, dark], literal hex.
//   card-ring     the Look's --foreground at 10% (Nova) or 5% and 10% (Rhea)
//   ring-30       the Look's --ring at 30% (Rhea)
//   secondary-mix color-mix(in oklch, var(--secondary), var(--foreground) 5%) as Chrome paints it (scripts/parity/paint-secondary-mix.mts; __browser__/themes.spec.ts paints it again and compares)
// Checked against palette.ts's values by __tests__/themes.spec.ts.
type Pair = readonly [\`#\${string}\`, \`#\${string}\`]

export const EXTRA = {
  nova: {
${body('nova')}
  },
  rhea: {
${body('rhea')}
  },
} as const satisfies Record<string, Record<string, Record<string, Pair>>>
`)
}
console.log(Object.entries(from).map(([n, p]) => `${n}: light ${p[0]}, dark ${p[1]}`).join('\n'))
console.log(`${themes.length} theme.css files, ${NEW.length} palette tables${mix ? ', styles/theme-extra.ts' : ''}`)
