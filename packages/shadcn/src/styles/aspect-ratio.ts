import type { StyleName } from "./index.ts";

// shadcn.aspect-ratio: the numbers of each style. The component has no cn-* rule in any style (`relative aspect-(--ratio)`); the style shows in the docs example it is drawn in (new-york aspect-ratio-demo.tsx,
// bases/base/examples/aspect-ratio-example.tsx at c666d3cf): the box and the picture are `rounded-lg` (10 px) in all three; the picture is `dark:grayscale` in new-york and `grayscale` (always) in nova and rhea, dimmed by `dark:brightness-20` (new-york: dark:brightness-[0.2]).
export type AspectRatioValues = {
  /** rounded-lg */
  radius: number;
  /** dark:brightness-20 */
  dim: number;
  /** `dark` is `dark:grayscale` (new-york); `always` is `grayscale` (nova, rhea) */
  grey: "dark" | "always";
};

export const aspectRatioValues: Record<StyleName, AspectRatioValues> = {
  "new-york": { radius: 10, dim: 0.2, grey: "dark" },
  nova: { radius: 10, dim: 0.2, grey: "always" },
  rhea: { radius: 10, dim: 0.2, grey: "always" },
};
