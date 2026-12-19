import type { StyleName } from "./index.ts";

// shadcn.breadcrumb: the numbers of each style. new-york is new-york-v4 breadcrumb.tsx at c666d3cf (list gap-1.5 sm:gap-2.5, item gap-1.5, ellipsis size-9); nova and rhea are bases/base/ui/breadcrumb.tsx with registry/styles/style-<style>.css (.cn-breadcrumb-*).
export type BreadcrumbValues = {
  /** the list's gap from 640 px (`sm:gap-2.5`, or the one `gap-1.5` when the style has no sm class) */
  gap: number;
  /** the list's gap below 640 px (`gap-1.5`) */
  gapNarrow: number;
  /** where the narrow gap is written: `phone` is New York's (a layer up to 600 px: gap breadcrumb-sm-breakpoint, its tree is frozen); `sm` is the layer up to 639 px, which is Tailwind's `sm:` exactly */
  narrow: "phone" | "sm";
  /** the item's gap (new-york gap-1.5; nova gap-1) */
  itemGap: number;
  /** the ellipsis' square (new-york size-9; nova and rhea size-5) */
  ellipsis: number;
};

export const breadcrumbValues: Record<StyleName, BreadcrumbValues> = {
  "new-york": { gap: 10, gapNarrow: 6, narrow: "phone", itemGap: 6, ellipsis: 36 },
  // .cn-breadcrumb-list: gap-1.5 text-sm (no sm class); .cn-breadcrumb-item: gap-1; .cn-breadcrumb-ellipsis: size-5
  nova: { gap: 6, gapNarrow: 6, narrow: "sm", itemGap: 4, ellipsis: 20 },
  // .cn-breadcrumb-list: gap-1.5 text-sm sm:gap-2.5; .cn-breadcrumb-item: gap-1.5; .cn-breadcrumb-ellipsis: size-5
  rhea: { gap: 10, gapNarrow: 6, narrow: "sm", itemGap: 6, ellipsis: 20 },
};
