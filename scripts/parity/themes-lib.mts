// The 24 shadcn themes and the two legacy base colours as oklch values, and what the kit derives from them. Shared by build-themes.mjs, the paint script and the unit tests.
// Sources: `apps/v4/registry/themes.ts` at the pin (SHADCN_SRC) for the 24 themes; SOURCE.md's copied `cssVarsV4` for gray and slate (they are not in themes.ts).
import fs from 'node:fs'
import path from 'node:path'

export const KIT_ROOT = path.resolve(import.meta.dirname, '../..')
export const REF_DIR = path.join(KIT_ROOT, 'packages/base/gate/reference/shadcn-themes')
export const SOURCE_MD = path.join(KIT_ROOT, 'packages/base/gate/reference/SOURCE.md')

/** The 7 base colours of `base-colors.ts` at the pin, in shadcn's order. */
export const BASE_COLOURS = ['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe']
/** The two base colours the pin's themes.ts no longer lists: Looks of their own (legacy), values from SOURCE.md. */
export const LEGACY = ['gray', 'slate']

/** `{ light: { var: css }, dark: { var: css } }` of each name in `names` out of a `.theme.css` file, and of SOURCE.md's `### <name>` blocks (the same shape: `:root`/`.dark` rules of `--var: value;`). */
export type Vars = Record<string, string>
export type Modes = { light: Vars; dark: Vars }
export function parseVars(css: string): Modes {
  const mode: Modes = { light: {}, dark: {} }
  let at = mode.light
  for (const line of css.split('\n')) {
    if (/^\.dark\b/.test(line)) at = mode.dark
    const m = /^\s+--([a-z0-9-]+): (.*);$/.exec(line)
    if (m && !m[1].startsWith('color-') && !m[1].startsWith('radius-')) at[m[1]] = m[2]
  }
  return mode
}

/** SOURCE.md's copied base colours: name -> mode -> variable -> css. */
export function sourceMdVars(): Record<string, Modes> {
  const out: Record<string, Modes> = {}
  for (const [, name, body] of fs.readFileSync(SOURCE_MD, 'utf8').matchAll(/^### (\w+)\n\n```css\n([\s\S]*?)```/gm)) out[name] = parseVars(body)
  return out
}

/** The pinned `themes.ts` as data: [{ name, title, cssVars }]. The file is plain data behind a type import, so its text is turned into a module and imported. */
export type ThemeSource = { name: string; title: string; cssVars: Modes }
export async function loadThemesTs(shadcnSrc: string): Promise<ThemeSource[]> {
  const text = fs.readFileSync(path.join(shadcnSrc, 'apps/v4/registry/themes.ts'), 'utf8')
    .replace(/^import .*$/m, '')
    .replace(/: RegistryItem\[\]/, '')
    .replace(/ as const satisfies RegistryItem\[\]/, '')
    .replace(/^export type .*$/m, '')
  return (await import(`data:text/javascript;base64,${Buffer.from(text).toString('base64')}`)).THEMES
}

/** Each of the 24 themes as shadcn's create page applies it: the base colour neutral with the theme's variables over it (`merge-theme.ts`: `{ ...baseColor.cssVars.light, ...theme.cssVars.light }`), or, for a base colour, its own. */
export type Merged = Modes & { name: string; title: string; kind: 'base-colour' | 'colour-theme'; sets: { light: string[]; dark: string[] } }
export function mergedThemes(THEMES: ThemeSource[]): Merged[] {
  const neutral = THEMES.find((t) => t.name === 'neutral')!
  return THEMES.map((t) => ({
    name: t.name,
    title: t.title,
    kind: BASE_COLOURS.includes(t.name) ? ('base-colour' as const) : ('colour-theme' as const),
    sets: { light: Object.keys(t.cssVars.light), dark: Object.keys(t.cssVars.dark) },
    light: BASE_COLOURS.includes(t.name) ? { ...t.cssVars.light } : { ...neutral.cssVars.light, ...t.cssVars.light },
    dark: BASE_COLOURS.includes(t.name) ? { ...t.cssVars.dark } : { ...neutral.cssVars.dark, ...t.cssVars.dark },
  }))
}

