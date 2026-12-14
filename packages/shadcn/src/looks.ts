import type { Look } from '@culmjs/core'
import { NAMES, VALUES, type LookName } from './palette.ts'

const look = (name: LookName, label: string): Look => {
  const v = VALUES[name]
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
    brand: v.primary[0],
    darkBg: v.background[1],
    darkInk: v.foreground[1],
    darkBrand: v.primary[1],
    styles: { colors: NAMES.map((k) => ({ id: `shadcn-${k}`, value: v[k][0], darkValue: v[k][1] })) },
  }
}

/** The five shadcn base colours, each a Look that sets every palette colour. */
export const looks: Look[] = [look('neutral', 'Neutral'), look('stone', 'Stone'), look('zinc', 'Zinc'), look('gray', 'Gray'), look('slate', 'Slate')]
