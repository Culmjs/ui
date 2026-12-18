import type { Look, PluginStyles } from '@culmjs/core'
import { NAME, NAMES, palette as newYorkPalette, VALUES, type Hex, type LookName } from '../palette.ts'
import { looks as newYorkLooks } from '../looks.ts'
import type { StyleName } from './index.ts'
import { EXTRA as GENERATED } from './theme-extra.ts'

// The colours of a style. core caps a plug-in at 32 colours and New York uses all 32, and the blocks not converted yet are New York's in every style,
// so a style cannot add a colour: it renames three that no block reads (primary-5, primary-10, input-80) and gives the new names its values.
// Literal hex, like palette.ts. Where each comes from:
//   card-ring     the card's ring: ring-foreground/10 (nova), ring-foreground/5 and dark:ring-foreground/10 (rhea): the base's --foreground at that alpha, per mode
//   secondary-mix the hover of a secondary button: color-mix(in oklch, var(--secondary), var(--foreground) 5%), painted in Chrome per base and mode
//   ring-30       rhea's focus ring: ring-ring/30, the base's --ring at 30%

type Pair = readonly [Hex, Hex]
type Extra = Record<string, Record<LookName, Pair>>

// Per Look, light and dark, literal hex, written by scripts/parity/build-themes.mjs into theme-extra.ts for all 26 Looks (secondary-mix is the pixel Chrome paints, scripts/parity/paint-secondary-mix.mts).
const EXTRA: Record<StyleName, Extra> = {
  'new-york': {},
  nova: GENERATED.nova,
  rhea: GENERATED.rhea,
}

/** The names a style's palette leaves out, for the names that replace them. */
const RENAMED: Record<StyleName, Record<string, string>> = {
  'new-york': {},
  nova: { 'primary-5': 'card-ring', 'primary-10': 'secondary-mix' },
  rhea: { 'primary-5': 'card-ring', 'primary-10': 'secondary-mix', 'input-80': 'ring-30' },
}

export function paletteOf(style: StyleName): { styles: PluginStyles; looks: Look[]; names: string[] } {
  if (style === 'new-york') return { styles: newYorkPalette, looks: newYorkLooks, names: [...NAMES] }
  const names = NAMES.map((k) => RENAMED[style][k] ?? k)
  const value = (base: LookName, name: string): Pair => EXTRA[style][name]?.[base] ?? VALUES[base][name as keyof (typeof VALUES)['neutral']]
  const look = (base: LookName, label: string): Look => ({
    ...newYorkLooks.find((l) => l.id === `shadcn-${base}`)!,
    name: label,
    styles: { colors: names.map((k) => ({ id: `shadcn-${k}`, value: value(base, k)[0], darkValue: value(base, k)[1] })) },
  })
  return {
    styles: { ...newYorkPalette, colors: names.map((k) => ({ id: `shadcn-${k}`, name: NAME(k), value: value('neutral', k)[0], darkValue: value('neutral', k)[1] })) },
    looks: newYorkLooks.map((l) => look(l.id.replace('shadcn-', '') as LookName, l.name)),
    names,
  }
}
