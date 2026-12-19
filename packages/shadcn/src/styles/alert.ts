import type { StyleName } from "./index.ts";

// shadcn.alert: the numbers of each style. new-york is new-york-v4 alert.tsx at c666d3cf (px-4 py-3, gap-x-3, rounded-lg, a title with tracking-tight and line-clamp-1); nova and rhea are
// bases/base/ui/alert.tsx with registry/styles/style-<style>.css (.cn-alert, .cn-alert-title, .cn-alert-description).
export type AlertValues = {
  /** py-3 px-4 (new-york and rhea) or py-2 px-2.5 (nova): top and bottom, left and right */
  padY: number;
  padX: number;
  /** rounded-lg is 10, rounded-2xl is 18 */
  radius: number;
  /** the gap between the icon and the text: gap-x-3 (12), gap-x-2 (8), gap-x-2.5 (10) */
  iconGap: number;
  /** the title's `tracking-tight` (-0.025 em) and `line-clamp-1`: new-york's only */
  titleClamp: boolean;
  /** the description's `text-balance md:text-pretty`: nova's and rhea's (balanced below 768 px, `pretty` is close to the greedy wrap above) */
  balance: boolean;
  /** Base's AlertAction (`.cn-alert-action`: absolute top-2 right-2, or top-2.5 right-3) and the alert's `has-data-[slot=alert-action]:pr-18`: where the action sits, or null where the style has none (new-york-v4's alert has no AlertAction) */
  action: { top: number; right: number } | null;
};

export const alertValues: Record<StyleName, AlertValues> = {
  "new-york": { padY: 12, padX: 16, radius: 10, iconGap: 12, titleClamp: true, balance: false, action: null },
  // .cn-alert: gap-0.5 rounded-lg border px-2.5 py-2 text-sm has-[>svg]:gap-x-2
  nova: { padY: 8, padX: 10, radius: 10, iconGap: 8, titleClamp: false, balance: true, action: { top: 8, right: 8 } },
  // .cn-alert: gap-0.5 rounded-2xl border px-4 py-3 text-sm has-[>svg]:gap-x-2.5
  rhea: { padY: 12, padX: 16, radius: 18, iconGap: 10, titleClamp: false, balance: true, action: { top: 10, right: 12 } },
};
