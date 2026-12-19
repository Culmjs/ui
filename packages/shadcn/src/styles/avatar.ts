import type { StyleName } from "./index.ts";

// shadcn.avatar and shadcn.avatar-group: the numbers of each style. new-york is new-york-v4 avatar.tsx at c666d3cf (Radix); nova and rhea are bases/base/ui/avatar.tsx with registry/styles/style-<style>.css (.cn-avatar*):
// the two styles' rules are the same, and differ from new-york's in two things (the sizes, the badge, the fallback and the count are the same classes).
export type AvatarValues = {
  /** `after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten` on the avatar (Base's): a 1 px ring over the picture and the fill. New York's has none. */
  ring: boolean;
  /** `object-cover` on the picture (Base's AvatarImage); New York's has `aspect-square size-full` only, so a wide photo is stretched into the square */
  cover: boolean;
};

export const avatarValues: Record<StyleName, AvatarValues> = {
  "new-york": { ring: false, cover: false },
  nova: { ring: true, cover: true },
  rhea: { ring: true, cover: true },
};
