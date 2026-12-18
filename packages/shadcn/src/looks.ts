import type { Look } from '@culmjs/core'
import { NAMES, VALUES, type LookName } from './palette.ts'
import { THEME_BRANDS } from './theme-values.ts'

const look = (name: LookName, label: string): Look => {
  const v = VALUES[name]
  // core's checkLook wants 4.5:1 for the brand: shadcn's primary of 17 colour themes is under it, so those Looks take the first colour of the theme that passes (theme-values.ts, THEME_BRANDS, THEME_BRAND_FROM); the palette's shadcn-primary stays shadcn's
  const brand = THEME_BRANDS[name] ?? v.primary
  return {
    id: `shadcn-${name}`,
    name: label,
    family: 'Minimal',
    headingFont: 'sys:sans',
    bodyFont: 'sys:sans',
    corners: 10, // --radius: 0.625rem
    dark: 'auto',
    bg: v.background[0],
    ink: v.foreground[0],
    brand: brand[0],
    darkBg: v.background[1],
    darkInk: v.foreground[1],
    darkBrand: brand[1],
    styles: { colors: NAMES.map((k) => ({ id: `shadcn-${k}`, value: v[k][0], darkValue: v[k][1] })) },
  }
}

/** The Looks in the order shadcn's theme picker lists them: the 7 base colours of base-colors.ts, the 17 colour themes of themes.ts (each on the neutral base), then the 2 legacy base colours (gray, slate), which the pin's themes.ts no longer lists. */
export const LOOK_ORDER = ['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe', 'amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'orange', 'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow', 'gray', 'slate'] as const satisfies readonly LookName[]

const BASE_COLOURS = new Set<string>(['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe'])
const LEGACY = new Set<string>(['gray', 'slate'])
const title = (n: string) => `${n[0].toUpperCase()}${n.slice(1)}`

/** The 26 Looks, each setting every palette colour: the base colours, the colour themes on neutral, and the legacy gray and slate. Ids are `shadcn-<name>`, names shadcn's titles. */
export const looks: Look[] = LOOK_ORDER.map((n) => look(n, title(n)))

/** The theme picker's data: every Look with its name and its group, in shadcn's order. A site reads this (and `looks`, for the values) to list the themes; `look` is the id to set. */
export const THEME_PICKER: { look: string; name: string; group: 'base colour' | 'colour theme' | 'legacy base colour' }[] = LOOK_ORDER.map((n) => ({
  look: `shadcn-${n}`,
  name: title(n),
  group: BASE_COLOURS.has(n) ? 'base colour' : LEGACY.has(n) ? 'legacy base colour' : 'colour theme',
}))
