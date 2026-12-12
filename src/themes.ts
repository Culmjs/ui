import type { Look } from '@culmjs/core'

const base = {
  family: 'Minimal',
  headingFont: 'sys:sans',
  bodyFont: 'sys:sans',
  corners: 10,
  dark: 'auto',
  ink: '#0a0a0a',
  bg: '#ffffff',
  darkBg: '#0a0a0a',
  darkInk: '#fafafa',
} as const

const theme = (id: string, name: string, brand: `#${string}`, darkBrand: `#${string}`): Look => ({ id, name, brand, darkBrand, ...base })

/** Five looks on system fonts, so taking one fetches no font. */
export const themes: readonly Look[] = [
  theme('ui-neutral', 'Neutral', '#171717', '#fafafa'),
  theme('ui-blue', 'Blue', '#2563eb', '#60a5fa'),
  theme('ui-green', 'Green', '#15803d', '#4ade80'),
  theme('ui-rose', 'Rose', '#e11d48', '#fb7185'),
  theme('ui-orange', 'Orange', '#c2410c', '#fb923c'),
]
