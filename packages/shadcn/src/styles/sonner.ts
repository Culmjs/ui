import type { StyleName } from './index.ts'

// shadcn.sonner: the numbers of each style. shadcn's Toaster passes `--border-radius: var(--radius)` and, in Base, `toastOptions.classNames.toast: "cn-toast"`; sonner's own css (2.0.7, unlayered) sets `border-radius: var(--border-radius)`, so it beats a layered `rounded-2xl`: nova's `.cn-toast { rounded-2xl }` draws nothing and its toast keeps --radius (10), and only rhea's `rounded-2xl!` wins (18). Measured on the reference page, not assumed.

export type SonnerValues = {
  /** the toast's corner */
  radius: number
}

const newYork: SonnerValues = { radius: 10 }
const nova: SonnerValues = { radius: 10 }
const rhea: SonnerValues = { radius: 18 }

export const sonnerValues: Record<StyleName, SonnerValues> = { 'new-york': newYork, nova, rhea }
