import type { StyleName } from './index.ts'

// shadcn.toast: the numbers of each style. nova and rhea are bases/base/ui/toast.tsx at c666d3cf with `.cn-toast` of registry/styles/style-<style>.css (rounded-2xl; rhea `rounded-2xl!`).
// no new-york source: new-york-v4 has no toast.tsx (the Base UI Toast is new in 2026-07 and the pin's new-york-v4 has Sonner only), so the New York table is Nova's, the style cells.json shows the toast in. There is no New York exact spec.

export type ToastValues = {
  /** the corner: rounded-2xl is 18 at --radius 0.625rem */
  radius: number
}

const nova: ToastValues = { radius: 18 }
const newYork: ToastValues = nova // no new-york source
const rhea: ToastValues = { radius: 18 }

export const toastValues: Record<StyleName, ToastValues> = { 'new-york': newYork, nova, rhea }
