import type { Color, PluginStyles } from '@culmjs/core'
import { THEME_VALUES } from './theme-values.ts'

// Values from shadcn-ui/ui at c666d3cf934de461faf5ebfb24717cf06ab3bbd5, converted oklch to hex (see packages/base/gate/reference/SOURCE.md), generated into theme-values.ts by scripts/parity/build-themes.mjs. Literal hex only: nothing here is computed.

/**
 * The opacity modifiers shadcn writes (`bg-muted/50`, `ring-ring/30`, `text-primary/90`): they were 13 palette entries (`muted-50`, ...), each exactly its base colour at that alpha in all 26 Looks (676 of 676 value pairs). Core's `{ style, alpha }` compiles to the same `color-mix(in oklab, var(--c) N%, transparent)`, so they are refs now and the slots are chart-1..5 and the sidebar colours.
 * A name `<base>-<n>` of this list is that ref; `c('muted-50')` is `{ style: 'shadcn-muted', alpha: 0.5 }`.
 */
export const ALPHA_NAMES = ['accent-50', 'input-30', 'input-50', 'input-80', 'muted-50', 'primary-5', 'primary-10', 'primary-20', 'primary-80', 'primary-90', 'ring-30', 'ring-50', 'secondary-80', 'secondary-90'] as const

/** A block's reference to a palette colour: `c('primary')` is `shadcn-primary`; an opacity modifier (`c('ring-50')`) is that colour at an alpha. */
export const c = (name: string): Color => {
  const m = /^(.+)-(\d+)$/.exec(name)
  // the hover of a secondary button: color-mix(in oklch, var(--secondary), var(--foreground) 5%) in shadcn; core's mix is in oklab (the pixel differs by a level or two, __tests__/palette.spec.ts)
  if (name === 'secondary-mix') return { mix: [{ style: 'shadcn-secondary' }, { style: 'shadcn-foreground' }, 5] }
  if (name === 'sidebar-primary-foreground') return { style: 'shadcn-sidebar-primary-fg' } // the full name does not fit core's 32 characters of an id with the namespace
  return m && (ALPHA_NAMES as readonly string[]).includes(name) ? { style: `shadcn-${m[1]}`, alpha: Number(m[2]) / 100 } : { style: `shadcn-${name}` }
}
/**
 * The ring of a card, a popup and a dialog in Nova and Rhea: `ring-foreground/10` (Nova), `ring-foreground/5` and `dark:ring-foreground/10` (Rhea), the Look's --foreground at that alpha. `light` goes in the layer that applies; `dark` is set only where it differs (Rhea: the node's `dark` layer).
 */
export const ringOf = (ring: 'card-ring' | 'card-ring-rhea'): { light: Color; dark?: Color } =>
  ring === 'card-ring' ? { light: alpha('foreground', 0.1) } : { light: alpha('foreground', 0.05), dark: alpha('foreground', 0.1) }

/** A palette colour at an alpha (0 to 1), as shadcn's `/N` writes it. */
export const alpha = (name: string, a: number): Color => ({ style: `shadcn-${name}`, alpha: a })

/**
 * The focus layer of a control whose ring is an ancestor's (`focusWithin`): shadcn's `outline-none`. Core refuses `outline: 'none'` on a node with no mark of its own, so this one has a 1 px ring at 1/255 of black,
 * which nothing shows (and a short value: css bytes); the mark seen is the ancestor's, and the focus walk (__browser__/focus-walk.ts) reads it with this ring taken off. Forced colours still get core's outline.
 */
export const RING_ELSEWHERE = { outline: 'none' as const, shadow: [{ x: 0, y: 0, blur: 0, spread: 1, color: '#00000001' as const }] }

export type Hex = `#${string}`

/** Per Look (all 26, generated in theme-values.ts): the colours of NAMES, each as [light, dark]. */
export const VALUES = THEME_VALUES

export type LookName = keyof typeof VALUES

/** The palette's colour names, in order: `shadcn-<name>`. */
export const NAMES = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'tinted', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-fg', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring'] as const

/** `--destructive` is the same in all five bases, so its opacity modifiers are shared constants, not palette colours (core caps a plug-in at 32 colours). `light` goes in the layer that applies; `dark` in the node's `dark` style layer. */
export const DESTRUCTIVE_TINT: Record<10 | 20 | 30 | 40 | 60 | 80 | 90, { light: Hex; dark: Hex }> = {
  10: { light: '#e7000b1a', dark: '#ff64671a' },
  20: { light: '#e7000b33', dark: '#ff646733' },
  30: { light: '#e7000b4d', dark: '#ff64674d' },
  40: { light: '#e7000b66', dark: '#ff646766' },
  60: { light: '#e7000b99', dark: '#ff646799' },
  80: { light: '#e7000bcc', dark: '#ff6467cc' },
  90: { light: '#e7000be6', dark: '#ff6467e6' },
}

/** shadcn's `bg-transparent`: a literal like DESTRUCTIVE_TINT, not a palette slot (core accepts `#rrggbbaa` on a node). */
export const TRANSPARENT: Hex = '#00000000'

/** shadcn's `bg-black/50`, the overlay of a dialog, as a literal like TRANSPARENT and not a palette slot (the palette is at core's cap of 32). It is the dialog's `backdrop` (core beta.10 paints and fades the browser's `::backdrop` with it, over the whole screen), exactly `#00000080`: the browser's own `rgba(0,0,0,.1)` dim is replaced by it, not stacked under it (it was `#00000071` while the overlay was a node over that dim, task 10). */
export const OVERLAY: Hex = '#00000080'

/** shiki's github-light and github-dark, the colours of shadcn's highlighted code, as [light, dark]: keyword, plain, variable, function. Literals on a code text's runs (no Look sets them on shadcn's page either). */
export const SHIKI: Record<'keyword' | 'plain' | 'variable' | 'function' | 'string', [Hex, Hex]> = { keyword: ['#d73a49', '#f97583'], plain: ['#24292e', '#e1e4e8'], variable: ['#005cc5', '#79b8ff'], function: ['#6f42c1', '#b392f0'], string: ['#032f62', '#9ecbff'] }

export const NAME = (k: string) => {
  const s = k === 'sidebar-primary-fg' ? 'sidebar primary foreground' : k.replace(/-/g, ' ')
  return `${s[0].toUpperCase()}${s.slice(1)}`
}

/** The kit's colours (the neutral base) and Tailwind v4's shadows (xs, sm, md and lg). A Look sets every colour. */
export const palette: PluginStyles = {
  namespace: 'shadcn',
  colors: NAMES.map((k) => ({ id: `shadcn-${k}`, name: NAME(k), value: VALUES.neutral[k][0], darkValue: VALUES.neutral[k][1] })),
  shadows: [
    { id: 'shadcn-shadow-xs', name: 'Shadow xs', value: [{ x: 0, y: 1, blur: 2, spread: 0, color: '#0000000d' }] },
    { id: 'shadcn-shadow-sm', name: 'Shadow sm', value: [{ x: 0, y: 1, blur: 3, spread: 0, color: '#0000001a' }, { x: 0, y: 1, blur: 2, spread: -1, color: '#0000001a' }] },
    { id: 'shadcn-shadow-md', name: 'Shadow md', value: [{ x: 0, y: 4, blur: 6, spread: -1, color: '#0000001a' }, { x: 0, y: 2, blur: 4, spread: -2, color: '#0000001a' }] },
    { id: 'shadcn-shadow-lg', name: 'Shadow lg', value: [{ x: 0, y: 10, blur: 15, spread: -3, color: '#0000001a' }, { x: 0, y: 4, blur: 6, spread: -4, color: '#0000001a' }] },
  ],
}

/** sonner 2.0.7's own literals (shadcn's Toaster does not override them): the toast's `box-shadow: 0 4px 12px rgba(0,0,0,.1)` and its description, `#3f3f3f` in light and `#e8e8e8` in dark. Literals like OVERLAY, not palette slots (the palette is at core's cap of 32). */
export const SONNER_SHADOW: Hex = '#0000001a'
export const SONNER_DESCRIPTION: { light: Hex; dark: Hex } = { light: '#3f3f3f', dark: '#e8e8e8' }

/** The charts pilot's colours (task-w3-charts-pilot.md), literals like OVERLAY and not palette slots (the palette is at core's cap of 32): the site's chart-1..5 read live (a blue ramp, the same in light and dark: oklch(0.809 0.105 251.813), (0.623 0.214 259.815), (0.546 0.245 262.881), (0.488 0.243 264.376), (0.424 0.199 265.638)), the `#666` recharts leaves on an axis label (ui/chart.tsx's selector finds no text in recharts 3, so the site shows #666 in both schemes) and the `#808080` of a radar's labels. When the palette holds chart-1..5 (SOURCE.md gap theme-chart-sidebar) the first goes and blocks read `c('chart-1')`. */
export const CHART_AXIS: Hex = '#666666'
export const CHART_GREY: Hex = '#808080'

/** A plain link's focus: shadcn keeps the browser's outline there, in the ring at half strength (`* { outline-ring/50 }`); this recolours the same outline. */
export const LINK_OUTLINE = { color: c('ring-50') }
