import type { Color, Node } from '@culmjs/core'

// The status icons of shadcn's toast and sonner, lucide's CircleCheck, Info, TriangleAlert, OctagonX and LoaderCircle (24-unit viewBox, stroke 2, round caps and joins) at `size-4`.
// Core's icon set has no circle-check, triangle-alert, octagon-x or loader, so each is a shape; the path data is lucide's, written from memory of its source (the pin has no lucide: its Base icons are a placeholder), so a stroke that differs by a hair from the real icon is not checked.
const D = {
  success: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M9 12l2 2 4-4',
  info: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 16v-4M12 8h.01',
  warning: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01',
  error: 'm15 9-6 6M9 9l6 6M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z',
  loading: 'M21 12a9 9 0 1 1-6.219-8.56',
} as const
export type StatusType = keyof typeof D
export const STATUS_TYPES = Object.keys(D) as StatusType[]
export const statusPath = (t: StatusType) => D[t]

/** A 16 px status icon, hidden until a setting shows it; `loading` spins (animate-spin). */
export const statusIcon = (id: string, type: StatusType, stroke: Color, margin?: Record<string, unknown>): Node => ({
  id,
  kind: 'shape',
  name: `${type[0].toUpperCase()}${type.slice(1)} icon`,
  slot: {},
  props: { geometry: { type: 'path', d: D[type], view: [24, 24] }, fill: 'none', stroke: { color: stroke, width: 2 } as never, label: type },
  style: { base: { width: { n: 16, unit: 'px' }, height: { n: 16, unit: 'px' }, minWidth: { n: 16, unit: 'px' }, hidden: true, ...(type === 'loading' ? { animate: 'spin' as const } : {}), ...margin } as never },
})
