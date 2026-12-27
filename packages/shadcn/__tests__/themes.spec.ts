import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { checkLook } from '@culmjs/core'
import { oklchToHex } from '@culmjs/ui-base'
import { LOOK_ORDER, looks, THEME_PICKER } from '../src/looks.ts'
import { ALPHA_NAMES, c, NAMES, VALUES, ringOf, type LookName } from '../src/palette.ts'
import { makePlugin } from '../src/index.ts'
import { THEME_BRAND_FROM, THEME_BRANDS, THEME_VALUES } from '../src/theme-values.ts'
import { loadThemesTs, mergedThemes, parseVars, sourceMdVars } from '../../../scripts/parity/themes-lib.mts'

// The 24 themes (7 base colours, 17 colour themes on the neutral base) and the 2 legacy base colours as Looks.
// The values are shadcn's own, committed beside the reference pages (packages/base/gate/reference/shadcn-themes/<name>.theme.css, written by scripts/parity/build-themes.mjs from themes.ts at the pin).
// This spec recomputes every palette entry from those files, independently of the generator, so a wrong table fails here.
const REF = new URL('../../base/gate/reference/shadcn-themes/', import.meta.url)
const refVars = (name: string) => parseVars(readFileSync(new URL(`${name}.theme.css`, REF), 'utf8'))
const legacy = sourceMdVars()
const vars = (name: string) => (name === 'gray' || name === 'slate' ? legacy[name] : refVars(name))
const BASE_COLOURS = ['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe']
const COLOUR_THEMES = ['amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow']
const OVERRIDES = ['primary', 'primary-foreground', 'secondary', 'secondary-foreground']

const expected = (name: string) => {
  const { light, dark } = vars(name)
  const tinted = (primary: string, l: number) => {
    const [, , C, H] = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(primary)!
    return oklchToHex(`oklch(${l} ${Number(C) * 0.4} ${H})`)
  }
  return Object.fromEntries(
    NAMES.map((k) => {
      if (k === 'tinted') return [k, [tinted(light.primary, 0.93), tinted(dark.primary, 0.3)]]
      // shadcn-sidebar-primary-foreground is one character over core's id limit: the palette calls it sidebar-primary-fg
      const v = k === 'sidebar-primary-fg' ? 'sidebar-primary-foreground' : k
      return [k, [oklchToHex(light[v]), oklchToHex(dark[v])]]
    }),
  )
}

test('there is a reference theme.css for each of the 24 themes, and no other', () => {
  assert.deepEqual(readdirSync(REF).filter((f) => f.endsWith('.theme.css')).map((f) => f.replace('.theme.css', '')).sort(), [...BASE_COLOURS, ...COLOUR_THEMES].sort())
})

// The one chosen difference (the owner, 2026-12-27): neutral's charts are the blue ramp shadcn's website paints, not the registry's greys.
const RAMP = ['#8ec5ff', '#2b7fff', '#155dfc', '#1447e6', '#193cb8']
const chosen = (name: string) => ({ ...expected(name), ...(name === 'neutral' && Object.fromEntries(RAMP.map((hex, i) => [`chart-${i + 1}`, [hex, hex]]))) })

test('neutral\'s chart-1..5 are the website\'s blue ramp in light and dark, where its theme.css keeps the registry\'s greys', () => {
  RAMP.forEach((hex, i) => assert.deepEqual(VALUES.neutral[`chart-${i + 1}` as 'chart-1'], [hex, hex]))
  for (const mode of ['light', 'dark'] as const) assert.match(refVars('neutral')[mode]['chart-1'], /^oklch\([\d.]+ 0 0\)$/)
})

test('every palette entry of each of the 26 Looks is the oklch to hex of shadcn\'s value (the 24 themes from their theme.css, gray and slate from SOURCE.md), neutral\'s charts excepted', () => {
  assert.deepEqual([...LOOK_ORDER], [...BASE_COLOURS, ...COLOUR_THEMES, 'gray', 'slate'])
  for (const name of LOOK_ORDER) {
    assert.deepEqual(VALUES[name], chosen(name), name)
    const look = looks.find((l) => l.id === `shadcn-${name}`)!
    assert.deepEqual(look.styles!.colors!.map((c) => [c.id.slice(7), [c.value, c.darkValue]]), Object.entries(chosen(name)), `${name} look colours`)
  }
})

test('a colour theme is neutral with only primary, primary-foreground, secondary and secondary-foreground changed (and what is derived from them); a base colour is its own', () => {
  const neutral = refVars('neutral')
  for (const name of COLOUR_THEMES) {
    const v = vars(name)
    for (const mode of ['light', 'dark'] as const) {
      const changed = Object.keys(v[mode]).filter((k) => v[mode][k] !== neutral[mode][k])
      // themes.ts also sets chart-1..5, sidebar-primary and sidebar-primary-foreground (rose dark, sidebar): palette colours since the opacity entries became refs
      for (const k of changed) assert.ok([...OVERRIDES, 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'sidebar-primary', 'sidebar-primary-foreground', 'sidebar'].includes(k), `${name} ${mode} changes ${k}`)
    }
    // every palette entry not derived from an override equals neutral's
    const set = new Set([...Object.keys(v.light), ...Object.keys(v.dark)].filter((k) => v.light[k] !== neutral.light[k] || v.dark[k] !== neutral.dark[k]).map((k) => (k === 'sidebar-primary-foreground' ? 'sidebar-primary-fg' : k)))
    const own = Object.entries(VALUES[name as LookName]).filter(([k]) => !/^(primary|secondary)(-|$)/.test(k) && k !== 'tinted' && !set.has(k))
    for (const [k, pair] of own) assert.deepEqual(pair, (VALUES.neutral as Record<string, unknown>)[k], `${name} ${k}`)
    assert.notDeepEqual(VALUES[name as LookName].primary, VALUES.neutral.primary, `${name} primary`)
  }
})

// The variable each of the 17 colour themes takes for its Look's brand, [light, dark]: 'primary' where shadcn's own primary passes core's 4.5:1 floor, else the first that passes of
// primary, sidebar-primary, chart-3, chart-2, chart-4, chart-1, chart-5. In dark 15 themes fall to sidebar-primary and indigo and violet to chart-1; in light lime and yellow take chart-4.
const BRAND_FROM: Record<string, readonly [string, string]> = {
  amber: ['primary', 'sidebar-primary'], blue: ['primary', 'sidebar-primary'], cyan: ['primary', 'sidebar-primary'], emerald: ['primary', 'sidebar-primary'], fuchsia: ['primary', 'sidebar-primary'],
  green: ['primary', 'sidebar-primary'], indigo: ['primary', 'chart-1'], lime: ['chart-4', 'primary'], orange: ['primary', 'sidebar-primary'], pink: ['primary', 'sidebar-primary'], purple: ['primary', 'sidebar-primary'],
  red: ['primary', 'sidebar-primary'], rose: ['primary', 'sidebar-primary'], sky: ['primary', 'sidebar-primary'], teal: ['primary', 'sidebar-primary'], violet: ['primary', 'chart-1'], yellow: ['chart-4', 'primary'],
}
test('a Look\'s brand is shadcn\'s primary, unless that is under core\'s 4.5:1 floor on the Look\'s background: then it is the theme\'s own colour that passes (THEME_BRANDS)', () => {
  for (const l of looks) assert.deepEqual(checkLook(l), [], l.id)
  assert.deepEqual(Object.keys(THEME_BRANDS).sort(), [...COLOUR_THEMES].sort(), 'the 17 colour themes need one (shadcn\'s primary of each is under the floor in one mode)')
  for (const name of LOOK_ORDER) {
    const look = looks.find((l) => l.id === `shadcn-${name}`)!
    const want = THEME_BRANDS[name] ?? VALUES[name].primary
    assert.deepEqual([look.brand, look.darkBrand], [...want], name)
    if (!(name in THEME_BRANDS)) assert.deepEqual([look.brand, look.darkBrand], [...VALUES[name].primary], `${name}: no theme brand, so the primary`)
  }
  // which colour each brand is: a brand is the theme's own first colour that passes, and the colour each mode took is pinned here, not derived
  assert.deepEqual(THEME_BRAND_FROM, BRAND_FROM)
  for (const [name, [light, dark]] of Object.entries(THEME_BRANDS)) {
    const v = vars(name)
    assert.equal(light, oklchToHex(v.light[BRAND_FROM[name][0]]), `${name} light brand is ${BRAND_FROM[name][0]}`)
    assert.equal(dark, oklchToHex(v.dark[BRAND_FROM[name][1]]), `${name} dark brand is ${BRAND_FROM[name][1]}`)
  }
})

test('the theme picker lists the 26 Looks in shadcn\'s order with their names and groups', () => {
  assert.deepEqual(THEME_PICKER.map((p) => p.look), looks.map((l) => l.id))
  assert.deepEqual(THEME_PICKER.map((p) => p.name), looks.map((l) => l.name))
  assert.deepEqual(THEME_PICKER.filter((p) => p.group === 'base colour').map((p) => p.look), BASE_COLOURS.map((n) => `shadcn-${n}`))
  assert.deepEqual(THEME_PICKER.filter((p) => p.group === 'colour theme').map((p) => p.look), COLOUR_THEMES.map((n) => `shadcn-${n}`))
  assert.deepEqual(THEME_PICKER.filter((p) => p.group === 'legacy base colour').map((p) => p.look), ['shadcn-gray', 'shadcn-slate'])
  assert.equal(new Set(THEME_PICKER.map((p) => p.name)).size, 26, 'names are unique')
  assert.deepEqual(Object.keys(THEME_VALUES).sort(), [...LOOK_ORDER].sort())
})

test('every style carries all 26 Looks, each setting all 32 colours: the 18 variables, tinted, chart-1..5 and the 8 sidebar colours, and no opacity entry', () => {
  assert.equal(NAMES.length, 32)
  assert.ok(ALPHA_NAMES.every((n) => !(NAMES as readonly string[]).includes(n)), 'no `<var>-<n>` entry: an opacity modifier is a ref')
  for (const style of ['new-york', 'nova', 'rhea'] as const) {
    const p = makePlugin(style)
    assert.deepEqual(p.styles!.colors!.map((x) => x.id), NAMES.map((n) => `shadcn-${n}`), style)
    assert.equal(p.looks!.length, 26, style)
    for (const l of p.looks!) assert.deepEqual(l.styles!.colors!.map((x) => x.id), NAMES.map((n) => `shadcn-${n}`), `${style} ${l.id}`)
  }
})

test('an opacity modifier is a ref to the base colour at its alpha, and Nova\'s and Rhea\'s own colours are an alpha ref and a mix', () => {
  assert.deepEqual(c('muted-50'), { style: 'shadcn-muted', alpha: 0.5 })
  assert.deepEqual(c('ring-30'), { style: 'shadcn-ring', alpha: 0.3 })
  assert.deepEqual(c('primary-5'), { style: 'shadcn-primary', alpha: 0.05 })
  assert.deepEqual(c('muted'), { style: 'shadcn-muted' })
  assert.deepEqual(c('sidebar-primary-foreground'), { style: 'shadcn-sidebar-primary-fg' })
  // card-ring: the Look's foreground at 10% (Nova); 5% and, in dark, 10% (Rhea)
  assert.deepEqual(ringOf('card-ring'), { light: { style: 'shadcn-foreground', alpha: 0.1 } })
  assert.deepEqual(ringOf('card-ring-rhea'), { light: { style: 'shadcn-foreground', alpha: 0.05 }, dark: { style: 'shadcn-foreground', alpha: 0.1 } })
  // secondary-mix: color-mix(in oklch, secondary, foreground 5%) in shadcn; core's mix is in oklab
  assert.deepEqual(c('secondary-mix'), { mix: [{ style: 'shadcn-secondary' }, { style: 'shadcn-foreground' }, 5] })
})

// With the pinned checkout at hand, the committed theme.css files are themes.ts's values, merged the way the create page merges them.
const SRC = process.env.SHADCN_SRC
test('the committed theme.css of each of the 24 themes is themes.ts at the pin, merged as the create page merges (skipped without SHADCN_SRC)', { skip: !SRC && 'SHADCN_SRC is not set' }, async () => {
  const merged = mergedThemes(await loadThemesTs(SRC!))
  assert.equal(merged.length, 24)
  for (const t of merged) {
    const got = refVars(t.name)
    assert.deepEqual(got.light, t.light, `${t.name} light`)
    assert.deepEqual(got.dark, t.dark, `${t.name} dark`)
  }
})

test.todo('gap theme-brand-contrast: core paints a plain link and a button\'s 2 px focus outline in the Look\'s brand; shadcn paints a link in the foreground colour and a focused button has no outline (its ring only). That is so in all 26 Looks (under shadcn-blue the kit\'s link is #1447e6 and its focused button has a 2 px #1447e6 outline over the 3 px ring). The outline half is gap outline-none. Besides, core\'s checkLook refuses a brand under 4.5:1 against the Look\'s background, and shadcn\'s primary is under it in dark for 15 colour themes and in light for lime and yellow, so those 17 Looks set the brand to the first colour of the theme that passes (THEME_BRANDS, THEME_BRAND_FROM; not the nearest) while shadcn-primary stays shadcn\'s: a button, a badge, a checkbox and a switch are exact, a core link and the focus outline are not shadcn\'s. Closes when core lets a Look set the link colour and the focus outline apart from brand')
test.todo('gap theme-base-colour: shadcn\'s create page lets each of the 17 colour themes sit on any of the 7 base colours (getThemesForBaseColor and buildRegistryTheme in registry/config.ts: { ...base, ...theme }, 119 combinations). The kit has the 17 on neutral only, and the 7 base colours alone; a theme on another base is 102 Looks more in a plug-in, or a Look the site composes from a base and a theme, which core does not have. shadcn\'s menuAccent bold and chartColor options are not Looks either')
