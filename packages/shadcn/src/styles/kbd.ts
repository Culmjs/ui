import type { StyleName } from "./index.ts";

// shadcn.kbd: the numbers of each style. new-york is new-york-v4 kbd.tsx at c666d3cf (h-5 and min-w-5 are 20, px-1 is 4, gap-1 is 4, rounded-sm is 6, text-xs is 12 over 16).
export type KbdValues = {
  /** h-5 and min-w-5 */
  h: number;
  /** px-1 */
  px: number;
  /** gap-1: between the keys of a group and inside a key */
  gap: number;
  radius: number;
  font: number;
  line: number;
  weight: number;
};

const newYork: KbdValues = {
  h: 20,
  px: 4,
  gap: 4,
  radius: 6,
  font: 12,
  line: 16,
  weight: 500,
};
// nova: registry/styles/style-nova.css .cn-kbd: the same classes as new-york (h-5 w-fit min-w-5 gap-1 rounded-sm px-1 text-xs font-medium).
const nova: KbdValues = { ...newYork };
// rhea: .cn-kbd differs by one class: rounded-lg (10 px) for rounded-sm.
const rhea: KbdValues = { ...newYork, radius: 10 };

export const kbdValues: Record<StyleName, KbdValues> = {
  "new-york": newYork,
  nova,
  rhea,
};
