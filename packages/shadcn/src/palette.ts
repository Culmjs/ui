import type { Color, PluginStyles } from '@culmjs/core'
import { THEME_VALUES } from './theme-values.ts'

// Values from shadcn-ui/ui at c666d3cf934de461faf5ebfb24717cf06ab3bbd5, converted oklch to hex (see packages/base/gate/reference/SOURCE.md). Literal hex only: nothing here is computed.

/** A block's reference to a palette colour: `c('primary')` is `shadcn-primary`. */
export const c = (name: string): Color => ({ style: `shadcn-${name}` })

export type Hex = `#${string}`
/** [light, dark] */
type Pair = readonly [Hex, Hex]

/** Per Look (the 5 base colours here, the other 21 in theme-values.ts): the 18 variables, then the 13 opacity entries (`<var>-<n>`), each as [light, dark]. */
export const VALUES = {
  neutral: {
    background: ['#ffffff', '#0a0a0a'],
    foreground: ['#0a0a0a', '#fafafa'],
    card: ['#ffffff', '#171717'],
    'card-foreground': ['#0a0a0a', '#fafafa'],
    popover: ['#ffffff', '#171717'],
    'popover-foreground': ['#0a0a0a', '#fafafa'],
    primary: ['#171717', '#e5e5e5'],
    'primary-foreground': ['#fafafa', '#171717'],
    secondary: ['#f5f5f5', '#262626'],
    'secondary-foreground': ['#171717', '#fafafa'],
    muted: ['#f5f5f5', '#262626'],
    'muted-foreground': ['#737373', '#a1a1a1'],
    accent: ['#f5f5f5', '#262626'],
    'accent-foreground': ['#171717', '#fafafa'],
    destructive: ['#e7000b', '#ff6467'],
    border: ['#e5e5e5', '#ffffff1a'],
    input: ['#e5e5e5', '#ffffff26'],
    ring: ['#a1a1a1', '#737373'],
    'accent-50': ['#f5f5f580', '#26262680'],
    'input-30': ['#e5e5e54d', '#ffffff0b'],
    'input-50': ['#e5e5e580', '#ffffff13'],
    'input-80': ['#e5e5e5cc', '#ffffff1f'],
    'muted-50': ['#f5f5f580', '#26262680'],
    'primary-5': ['#1717170d', '#e5e5e50d'],
    'primary-10': ['#1717171a', '#e5e5e51a'],
    'primary-20': ['#17171733', '#e5e5e533'],
    'primary-80': ['#171717cc', '#e5e5e5cc'],
    'primary-90': ['#171717e6', '#e5e5e5e6'],
    'ring-50': ['#a1a1a180', '#73737380'],
    'secondary-80': ['#f5f5f5cc', '#262626cc'],
    'secondary-90': ['#f5f5f5e6', '#262626e6'],
    tinted: ['#e8e8e8', '#2e2e2e'],
  },
  stone: {
    background: ['#ffffff', '#0c0a09'],
    foreground: ['#0c0a09', '#fafaf9'],
    card: ['#ffffff', '#1c1917'],
    'card-foreground': ['#0c0a09', '#fafaf9'],
    popover: ['#ffffff', '#1c1917'],
    'popover-foreground': ['#0c0a09', '#fafaf9'],
    primary: ['#1c1917', '#e7e5e4'],
    'primary-foreground': ['#fafaf9', '#1c1917'],
    secondary: ['#f5f5f4', '#292524'],
    'secondary-foreground': ['#1c1917', '#fafaf9'],
    muted: ['#f5f5f4', '#292524'],
    'muted-foreground': ['#79716b', '#a6a09b'],
    accent: ['#f5f5f4', '#292524'],
    'accent-foreground': ['#1c1917', '#fafaf9'],
    destructive: ['#e7000b', '#ff6467'],
    border: ['#e7e5e4', '#ffffff1a'],
    input: ['#e7e5e4', '#ffffff26'],
    ring: ['#a6a09b', '#79716b'],
    'accent-50': ['#f5f5f480', '#29252480'],
    'input-30': ['#e7e5e44d', '#ffffff0b'],
    'input-50': ['#e7e5e480', '#ffffff13'],
    'input-80': ['#e7e5e4cc', '#ffffff1f'],
    'muted-50': ['#f5f5f480', '#29252480'],
    'primary-5': ['#1c19170d', '#e7e5e40d'],
    'primary-10': ['#1c19171a', '#e7e5e41a'],
    'primary-20': ['#1c191733', '#e7e5e433'],
    'primary-80': ['#1c1917cc', '#e7e5e4cc'],
    'primary-90': ['#1c1917e6', '#e7e5e4e6'],
    'ring-50': ['#a6a09b80', '#79716b80'],
    'secondary-80': ['#f5f5f4cc', '#292524cc'],
    'secondary-90': ['#f5f5f4e6', '#292524e6'],
    tinted: ['#e9e7e6', '#2e2e2d'],
  },
  zinc: {
    background: ['#ffffff', '#09090b'],
    foreground: ['#09090b', '#fafafa'],
    card: ['#ffffff', '#18181b'],
    'card-foreground': ['#09090b', '#fafafa'],
    popover: ['#ffffff', '#18181b'],
    'popover-foreground': ['#09090b', '#fafafa'],
    primary: ['#18181b', '#e4e4e7'],
    'primary-foreground': ['#fafafa', '#18181b'],
    secondary: ['#f4f4f5', '#27272a'],
    'secondary-foreground': ['#18181b', '#fafafa'],
    muted: ['#f4f4f5', '#27272a'],
    'muted-foreground': ['#71717b', '#9f9fa9'],
    accent: ['#f4f4f5', '#27272a'],
    'accent-foreground': ['#18181b', '#fafafa'],
    destructive: ['#e7000b', '#ff6467'],
    border: ['#e4e4e7', '#ffffff1a'],
    input: ['#e4e4e7', '#ffffff26'],
    ring: ['#9f9fa9', '#71717b'],
    'accent-50': ['#f4f4f580', '#27272a80'],
    'input-30': ['#e4e4e74d', '#ffffff0b'],
    'input-50': ['#e4e4e780', '#ffffff13'],
    'input-80': ['#e4e4e7cc', '#ffffff1f'],
    'muted-50': ['#f4f4f580', '#27272a80'],
    'primary-5': ['#18181b0d', '#e4e4e70d'],
    'primary-10': ['#18181b1a', '#e4e4e71a'],
    'primary-20': ['#18181b33', '#e4e4e733'],
    'primary-80': ['#18181bcc', '#e4e4e7cc'],
    'primary-90': ['#18181be6', '#e4e4e7e6'],
    'ring-50': ['#9f9fa980', '#71717b80'],
    'secondary-80': ['#f4f4f5cc', '#27272acc'],
    'secondary-90': ['#f4f4f5e6', '#27272ae6'],
    tinted: ['#e7e8e9', '#2e2e2f'],
  },
  gray: {
    background: ['#ffffff', '#030712'],
    foreground: ['#030712', '#f9fafb'],
    card: ['#ffffff', '#101828'],
    'card-foreground': ['#030712', '#f9fafb'],
    popover: ['#ffffff', '#101828'],
    'popover-foreground': ['#030712', '#f9fafb'],
    primary: ['#101828', '#e5e7eb'],
    'primary-foreground': ['#f9fafb', '#101828'],
    secondary: ['#f3f4f6', '#1e2939'],
    'secondary-foreground': ['#101828', '#f9fafb'],
    muted: ['#f3f4f6', '#1e2939'],
    'muted-foreground': ['#6a7282', '#99a1af'],
    accent: ['#f3f4f6', '#1e2939'],
    'accent-foreground': ['#101828', '#f9fafb'],
    destructive: ['#e7000b', '#ff6467'],
    border: ['#e5e7eb', '#ffffff1a'],
    input: ['#e5e7eb', '#ffffff26'],
    ring: ['#99a1af', '#6a7282'],
    'accent-50': ['#f3f4f680', '#1e293980'],
    'input-30': ['#e5e7eb4d', '#ffffff0b'],
    'input-50': ['#e5e7eb80', '#ffffff13'],
    'input-80': ['#e5e7ebcc', '#ffffff1f'],
    'muted-50': ['#f3f4f680', '#1e293980'],
    'primary-5': ['#1018280d', '#e5e7eb0d'],
    'primary-10': ['#1018281a', '#e5e7eb1a'],
    'primary-20': ['#10182833', '#e5e7eb33'],
    'primary-80': ['#101828cc', '#e5e7ebcc'],
    'primary-90': ['#101828e6', '#e5e7ebe6'],
    'ring-50': ['#99a1af80', '#6a728280'],
    'secondary-80': ['#f3f4f6cc', '#1e2939cc'],
    'secondary-90': ['#f3f4f6e6', '#1e2939e6'],
    tinted: ['#e3e8f1', '#2d2e2f'],
  },
  slate: {
    background: ['#ffffff', '#020618'],
    foreground: ['#020618', '#f8fafc'],
    card: ['#ffffff', '#0f172b'],
    'card-foreground': ['#020618', '#f8fafc'],
    popover: ['#ffffff', '#0f172b'],
    'popover-foreground': ['#020618', '#f8fafc'],
    primary: ['#0f172b', '#e2e8f0'],
    'primary-foreground': ['#f8fafc', '#0f172b'],
    secondary: ['#f1f5f9', '#1d293d'],
    'secondary-foreground': ['#0f172b', '#f8fafc'],
    muted: ['#f1f5f9', '#1d293d'],
    'muted-foreground': ['#62748e', '#90a1b9'],
    accent: ['#f1f5f9', '#1d293d'],
    'accent-foreground': ['#0f172b', '#f8fafc'],
    destructive: ['#e7000b', '#ff6467'],
    border: ['#e2e8f0', '#ffffff1a'],
    input: ['#e2e8f0', '#ffffff26'],
    ring: ['#90a1b9', '#6a7282'],
    'accent-50': ['#f1f5f980', '#1d293d80'],
    'input-30': ['#e2e8f04d', '#ffffff0b'],
    'input-50': ['#e2e8f080', '#ffffff13'],
    'input-80': ['#e2e8f0cc', '#ffffff1f'],
    'muted-50': ['#f1f5f980', '#1d293d80'],
    'primary-5': ['#0f172b0d', '#e2e8f00d'],
    'primary-10': ['#0f172b1a', '#e2e8f01a'],
    'primary-20': ['#0f172b33', '#e2e8f033'],
    'primary-80': ['#0f172bcc', '#e2e8f0cc'],
    'primary-90': ['#0f172be6', '#e2e8f0e6'],
    'ring-50': ['#90a1b980', '#6a728280'],
    'secondary-80': ['#f1f5f9cc', '#1d293dcc'],
    'secondary-90': ['#f1f5f9e6', '#1d293de6'],
    tinted: ['#e2e8f4', '#2c2e30'],
  },
  // the other 21 Looks: mauve, olive, mist, taupe and the 17 colour themes (generated, theme-values.ts)
  ...THEME_VALUES,
} as const satisfies Record<string, Record<string, Pair>>

export type LookName = keyof typeof VALUES

/** The palette's colour names, in order: `shadcn-<name>`. */
export const NAMES = ['background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring', 'accent-50', 'input-30', 'input-50', 'input-80', 'muted-50', 'primary-5', 'primary-10', 'primary-20', 'primary-80', 'primary-90', 'ring-50', 'secondary-80', 'secondary-90', 'tinted'] as const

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

export const NAME = (k: string) => {
  const m = /^(.*?)(?:-(\d+))?$/.exec(k)!
  const s = m[1].replace(/-/g, ' ')
  return `${s[0].toUpperCase()}${s.slice(1)}${m[2] ? ` ${m[2]}%` : ''}`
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
export const CHART_COLOURS: readonly Hex[] = ['#8ec5ff', '#2b7fff', '#155dfc', '#1447e6', '#193cb8']
export const CHART_AXIS: Hex = '#666666'
export const CHART_GREY: Hex = '#808080'
