# shadcn reference source

Repository: `shadcn-ui/ui`
Commit: `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`
Tailwind: `tailwindcss@4.3.5` (`apps/v4/package.json` at the commit has `^4.3.0`)

## Base colours

Source path: `apps/v4/public/r/colors/<name>.json`, key `cssVarsV4` (light and dark), for neutral, stone, zinc, gray and slate. `apps/v4/registry/base-colors.ts` at this commit holds no values and no longer lists gray or slate; for neutral, stone and zinc, `cssVarsV4` equals `apps/v4/registry/themes.ts` `THEMES` (0 differences). Each block below is the copied `cssVarsV4` as CSS, every key, values verbatim. `destructive-foreground` does not exist in `cssVarsV4`.

### neutral

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.556 0 0);
}
```

### stone

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.147 0.004 49.25);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.147 0.004 49.25);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.147 0.004 49.25);
  --primary: oklch(0.216 0.006 56.043);
  --primary-foreground: oklch(0.985 0.001 106.423);
  --secondary: oklch(0.97 0.001 106.424);
  --secondary-foreground: oklch(0.216 0.006 56.043);
  --muted: oklch(0.97 0.001 106.424);
  --muted-foreground: oklch(0.553 0.013 58.071);
  --accent: oklch(0.97 0.001 106.424);
  --accent-foreground: oklch(0.216 0.006 56.043);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.923 0.003 48.717);
  --input: oklch(0.923 0.003 48.717);
  --ring: oklch(0.709 0.01 56.259);
  --chart-1: oklch(0.869 0.005 56.366);
  --chart-2: oklch(0.553 0.013 58.071);
  --chart-3: oklch(0.444 0.011 73.639);
  --chart-4: oklch(0.374 0.01 67.558);
  --chart-5: oklch(0.268 0.007 34.298);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0.001 106.423);
  --sidebar-foreground: oklch(0.147 0.004 49.25);
  --sidebar-primary: oklch(0.216 0.006 56.043);
  --sidebar-primary-foreground: oklch(0.985 0.001 106.423);
  --sidebar-accent: oklch(0.97 0.001 106.424);
  --sidebar-accent-foreground: oklch(0.216 0.006 56.043);
  --sidebar-border: oklch(0.923 0.003 48.717);
  --sidebar-ring: oklch(0.709 0.01 56.259);
}

.dark {
  --background: oklch(0.147 0.004 49.25);
  --foreground: oklch(0.985 0.001 106.423);
  --card: oklch(0.216 0.006 56.043);
  --card-foreground: oklch(0.985 0.001 106.423);
  --popover: oklch(0.216 0.006 56.043);
  --popover-foreground: oklch(0.985 0.001 106.423);
  --primary: oklch(0.923 0.003 48.717);
  --primary-foreground: oklch(0.216 0.006 56.043);
  --secondary: oklch(0.268 0.007 34.298);
  --secondary-foreground: oklch(0.985 0.001 106.423);
  --muted: oklch(0.268 0.007 34.298);
  --muted-foreground: oklch(0.709 0.01 56.259);
  --accent: oklch(0.268 0.007 34.298);
  --accent-foreground: oklch(0.985 0.001 106.423);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.553 0.013 58.071);
  --chart-1: oklch(0.869 0.005 56.366);
  --chart-2: oklch(0.553 0.013 58.071);
  --chart-3: oklch(0.444 0.011 73.639);
  --chart-4: oklch(0.374 0.01 67.558);
  --chart-5: oklch(0.268 0.007 34.298);
  --sidebar: oklch(0.216 0.006 56.043);
  --sidebar-foreground: oklch(0.985 0.001 106.423);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0.001 106.423);
  --sidebar-accent: oklch(0.268 0.007 34.298);
  --sidebar-accent-foreground: oklch(0.985 0.001 106.423);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.553 0.013 58.071);
}
```

### zinc

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.141 0.005 285.823);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.141 0.005 285.823);
  --primary: oklch(0.21 0.006 285.885);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.967 0.001 286.375);
  --secondary-foreground: oklch(0.21 0.006 285.885);
  --muted: oklch(0.967 0.001 286.375);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --accent: oklch(0.967 0.001 286.375);
  --accent-foreground: oklch(0.21 0.006 285.885);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.92 0.004 286.32);
  --input: oklch(0.92 0.004 286.32);
  --ring: oklch(0.705 0.015 286.067);
  --chart-1: oklch(0.871 0.006 286.286);
  --chart-2: oklch(0.552 0.016 285.938);
  --chart-3: oklch(0.442 0.017 285.786);
  --chart-4: oklch(0.37 0.013 285.805);
  --chart-5: oklch(0.274 0.006 286.033);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.141 0.005 285.823);
  --sidebar-primary: oklch(0.21 0.006 285.885);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.967 0.001 286.375);
  --sidebar-accent-foreground: oklch(0.21 0.006 285.885);
  --sidebar-border: oklch(0.92 0.004 286.32);
  --sidebar-ring: oklch(0.705 0.015 286.067);
}

.dark {
  --background: oklch(0.141 0.005 285.823);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.21 0.006 285.885);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.21 0.006 285.885);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.92 0.004 286.32);
  --primary-foreground: oklch(0.21 0.006 285.885);
  --secondary: oklch(0.274 0.006 286.033);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.274 0.006 286.033);
  --muted-foreground: oklch(0.705 0.015 286.067);
  --accent: oklch(0.274 0.006 286.033);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.552 0.016 285.938);
  --chart-1: oklch(0.871 0.006 286.286);
  --chart-2: oklch(0.552 0.016 285.938);
  --chart-3: oklch(0.442 0.017 285.786);
  --chart-4: oklch(0.37 0.013 285.805);
  --chart-5: oklch(0.274 0.006 286.033);
  --sidebar: oklch(0.21 0.006 285.885);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.274 0.006 286.033);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.552 0.016 285.938);
}
```

### gray

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.13 0.028 261.692);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.13 0.028 261.692);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.13 0.028 261.692);
  --primary: oklch(0.21 0.034 264.665);
  --primary-foreground: oklch(0.985 0.002 247.839);
  --secondary: oklch(0.967 0.003 264.542);
  --secondary-foreground: oklch(0.21 0.034 264.665);
  --muted: oklch(0.967 0.003 264.542);
  --muted-foreground: oklch(0.551 0.027 264.364);
  --accent: oklch(0.967 0.003 264.542);
  --accent-foreground: oklch(0.21 0.034 264.665);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.928 0.006 264.531);
  --input: oklch(0.928 0.006 264.531);
  --ring: oklch(0.707 0.022 261.325);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0.002 247.839);
  --sidebar-foreground: oklch(0.13 0.028 261.692);
  --sidebar-primary: oklch(0.21 0.034 264.665);
  --sidebar-primary-foreground: oklch(0.985 0.002 247.839);
  --sidebar-accent: oklch(0.967 0.003 264.542);
  --sidebar-accent-foreground: oklch(0.21 0.034 264.665);
  --sidebar-border: oklch(0.928 0.006 264.531);
  --sidebar-ring: oklch(0.707 0.022 261.325);
}

.dark {
  --background: oklch(0.13 0.028 261.692);
  --foreground: oklch(0.985 0.002 247.839);
  --card: oklch(0.21 0.034 264.665);
  --card-foreground: oklch(0.985 0.002 247.839);
  --popover: oklch(0.21 0.034 264.665);
  --popover-foreground: oklch(0.985 0.002 247.839);
  --primary: oklch(0.928 0.006 264.531);
  --primary-foreground: oklch(0.21 0.034 264.665);
  --secondary: oklch(0.278 0.033 256.848);
  --secondary-foreground: oklch(0.985 0.002 247.839);
  --muted: oklch(0.278 0.033 256.848);
  --muted-foreground: oklch(0.707 0.022 261.325);
  --accent: oklch(0.278 0.033 256.848);
  --accent-foreground: oklch(0.985 0.002 247.839);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.551 0.027 264.364);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.21 0.034 264.665);
  --sidebar-foreground: oklch(0.985 0.002 247.839);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0.002 247.839);
  --sidebar-accent: oklch(0.278 0.033 256.848);
  --sidebar-accent-foreground: oklch(0.985 0.002 247.839);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.551 0.027 264.364);
}
```

### slate

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.129 0.042 264.695);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.129 0.042 264.695);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.129 0.042 264.695);
  --primary: oklch(0.208 0.042 265.755);
  --primary-foreground: oklch(0.984 0.003 247.858);
  --secondary: oklch(0.968 0.007 247.896);
  --secondary-foreground: oklch(0.208 0.042 265.755);
  --muted: oklch(0.968 0.007 247.896);
  --muted-foreground: oklch(0.554 0.046 257.417);
  --accent: oklch(0.968 0.007 247.896);
  --accent-foreground: oklch(0.208 0.042 265.755);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.929 0.013 255.508);
  --input: oklch(0.929 0.013 255.508);
  --ring: oklch(0.704 0.04 256.788);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --radius: 0.625rem;
  --sidebar: oklch(0.984 0.003 247.858);
  --sidebar-foreground: oklch(0.129 0.042 264.695);
  --sidebar-primary: oklch(0.208 0.042 265.755);
  --sidebar-primary-foreground: oklch(0.984 0.003 247.858);
  --sidebar-accent: oklch(0.968 0.007 247.896);
  --sidebar-accent-foreground: oklch(0.208 0.042 265.755);
  --sidebar-border: oklch(0.929 0.013 255.508);
  --sidebar-ring: oklch(0.704 0.04 256.788);
}

.dark {
  --background: oklch(0.129 0.042 264.695);
  --foreground: oklch(0.984 0.003 247.858);
  --card: oklch(0.208 0.042 265.755);
  --card-foreground: oklch(0.984 0.003 247.858);
  --popover: oklch(0.208 0.042 265.755);
  --popover-foreground: oklch(0.984 0.003 247.858);
  --primary: oklch(0.929 0.013 255.508);
  --primary-foreground: oklch(0.208 0.042 265.755);
  --secondary: oklch(0.279 0.041 260.031);
  --secondary-foreground: oklch(0.984 0.003 247.858);
  --muted: oklch(0.279 0.041 260.031);
  --muted-foreground: oklch(0.704 0.04 256.788);
  --accent: oklch(0.279 0.041 260.031);
  --accent-foreground: oklch(0.984 0.003 247.858);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.551 0.027 264.364);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.208 0.042 265.755);
  --sidebar-foreground: oklch(0.984 0.003 247.858);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.984 0.003 247.858);
  --sidebar-accent: oklch(0.279 0.041 260.031);
  --sidebar-accent-foreground: oklch(0.984 0.003 247.858);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.551 0.027 264.364);
}
```

## Shadows

Source: `tailwindcss@4.3.5`, `theme.css` lines 407-408 and 410 (npm tarball `https://registry.npmjs.org/tailwindcss/-/tailwindcss-4.3.5.tgz`, file `package/theme.css`), copied verbatim:

```css
--shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
```

As core layers: `shadcn-shadow-xs` is 1 layer, `shadcn-shadow-sm` and `shadcn-shadow-lg` (Task 10: the dialogs' `shadow-lg`, `theme.css` line 410) are 2 layers; `rgb(0 0 0 / 0.05)` is `#0000000d` and `/ 0.1` is `#0000001a` (round(alpha x 255)).

## Palette budget

Core's `checkSiteStyles` allows at most 32 plug-in colours (`style/siteStyles.js` `MAX_EACH`, beta.9). The palette holds **32**, the cap: the 18 base variables, `tinted`, `chart-1..5` and the 8 sidebar colours (the swap round: the 13 opacity entries were each exactly their base colour at that alpha in all 26 Looks, 676 of 676 value pairs, so they are `{ style, alpha }` refs now, and Nova's and Rhea's own `card-ring`, `ring-30` and `secondary-mix` are an alpha ref and a `mix`; `sidebar-primary-foreground` is `sidebar-primary-fg` because the id with its `shadcn-` is one character over core's limit). `tinted` (Task 8b, the bubble's `tinted` variant: `oklch(from var(--primary) 0.93 calc(c*0.4) h)`, 0.3 in dark, the primary's hue at 0.4 of its chroma and a fixed lightness, a colour computed from a variable; converted per base like the others, `looks.spec.ts` recomputes it from SOURCE.md's copied CSS; no token or literal matches it: stone, zinc, gray and slate differ from neutral's `#e8e8e8` and `#2e2e2e`; its hover is a veil, not a second slot). It is the last slot: Task 8b's message and attachment take none. Controller ruling 2026-12-14:

- The 7 `destructive-N` entries are not palette colours: `--destructive` is identical in all five bases (light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`), so they ship as the shared `DESTRUCTIVE_TINT` constants exported from `packages/shadcn/src/palette.ts`. A block puts `light` in the layer that applies and `dark` in the node's `dark` style layer.
- `background-10` and `background-20` apply only inside tooltip content (an island): **deferred to plan 4 (tooltip)**.
- The opacity modifier on a colour reference removed the 13 extra entries (the swap round). The `destructive-N` constants (`DESTRUCTIVE_TINT`) are still literals: they could be refs the same way (`destructive` at that alpha, its dark value follows), not done.

## Opacity modifiers on theme variables

Method: every `<utility>-<var>/<n>` token in the class strings of the 36 script-free files of `docs/shadcn-inventory.md` (`apps/v4/registry/new-york-v4/ui/<file>.tsx`) and the 14 `apps/v4/registry/new-york-v4/examples/typography-*.tsx`, at the commit. The only other modifier on a literal is `bg-black/50` (alert-dialog, dialog): not a palette entry, the literal `OVERLAY` (`#00000080`, `packages/shadcn/src/palette.ts`, beside TRANSPARENT and DESTRUCTIVE_TINT), exactly `#00000080` (128 / 255; Tailwind's 50% is 127.5): it is the dialog's `backdrop`, which core beta.10 paints on the browser's `::backdrop` and fades with the dialog (`compile/opening.ts:79-90`), replacing the browser's own 10% dim, so nothing stacks. Before version 4 it was `#00000071`, the fill of an overlay node over that dim, which core could not restyle then (the measurement is in the `dialog.html` bullet below).

(Historical: these were palette entries `shadcn-<var>-<n>`, now `c('<var>-<n>')`, a ref `{ style: 'shadcn-<var>', alpha: n/100 }`.) An entry was the variable's colour with alpha n% as 8-digit hex. Where the variable is already translucent (dark `--border`, `--input`), the alphas multiply (dark `--input` is 15%, so `input-30` is 4.5%), as Tailwind's `color-mix` against transparent does.

| entry | variable | n | where | used by |
|---|---|---|---|---|
| accent-50 | accent | 50 | palette | button, item |
| input-30 | input | 30 | palette | bubble, button, checkbox, input-group, input, native-select, radio-group, select, textarea |
| input-50 | input | 50 | palette | button, native-select, select |
| input-80 | input | 80 | palette | switch |
| muted-50 | muted | 50 | palette | attachment, item, table |
| primary-5 | primary | 5 | palette | field |
| primary-10 | primary | 10 | palette | field |
| primary-20 | primary | 20 | palette | progress |
| primary-80 | primary | 80 | palette | bubble |
| primary-90 | primary | 90 | palette | badge, button |
| ring-50 | ring | 50 | palette | accordion, attachment, badge, bubble, button, checkbox, input-group, input, item, native-select, radio-group, select, slider, switch, textarea |
| secondary-80 | secondary | 80 | palette | button, bubble (the hover fill of secondary, muted and tinted) |
| secondary-90 | secondary | 90 | palette | badge |
| destructive-10 | destructive | 10 | DESTRUCTIVE_TINT | attachment, bubble |
| destructive-20 | destructive | 20 | DESTRUCTIVE_TINT | badge, bubble, button, checkbox, input-group, input, native-select, radio-group, select, textarea |
| destructive-30 | destructive | 30 | DESTRUCTIVE_TINT | attachment (bubble: a veil, see the bubble hover note) |
| destructive-40 | destructive | 40 | DESTRUCTIVE_TINT | badge, button, checkbox, input-group, input, native-select, radio-group, select, textarea |
| destructive-60 | destructive | 60 | DESTRUCTIVE_TINT | badge, button |
| destructive-80 | destructive | 80 | DESTRUCTIVE_TINT | attachment |
| destructive-90 | destructive | 90 | DESTRUCTIVE_TINT | alert, badge, button |
| background-10 | background | 10 | deferred (plan 4, tooltip) | kbd (tooltip content only) |
| background-20 | background | 20 | deferred (plan 4, tooltip) | kbd (tooltip content only) |

## Conversion (R4)

`oklchToHex` in `packages/base/src/oklch.ts`: OKLCH to OKLab to linear sRGB (Ottosson matrices) to gamma-encoded sRGB, clamped per channel to [0, 1], rounded to 8 bits; an alpha other than 1 becomes the last two hex digits, round(alpha x 255). `packages/base/__browser__/oklch.spec.ts` paints every oklch value of this file in Chrome and compares the pixel (Delta <= 1).

Out-of-gamut values among the 18 base variables: 

- neutral light --destructive oklch(0.577 0.245 27.325) (by 24.47 of 255)
- neutral dark --destructive oklch(0.704 0.191 22.216) (by 1.42 of 255)
- stone light --destructive oklch(0.577 0.245 27.325) (by 24.47 of 255)
- stone dark --destructive oklch(0.704 0.191 22.216) (by 1.42 of 255)
- zinc light --destructive oklch(0.577 0.245 27.325) (by 24.47 of 255)
- zinc dark --destructive oklch(0.704 0.191 22.216) (by 1.42 of 255)
- gray light --destructive oklch(0.577 0.245 27.325) (by 24.47 of 255)
- gray dark --destructive oklch(0.704 0.191 22.216) (by 1.42 of 255)
- slate light --destructive oklch(0.577 0.245 27.325) (by 24.47 of 255)
- slate dark --destructive oklch(0.704 0.191 22.216) (by 1.42 of 255)

These are clamped per channel; Chrome's own rendering of each lands within Delta 1 of the clamped hex (the browser test).
Out-of-gamut values in other keys (chart, sidebar; not used): 16.

## Button reference page (the gate)

Files in `gate/reference/shadcn/`:

- `button.html`: the `cva` base, variant and size strings of `apps/v4/registry/new-york-v4/ui/button.tsx` at the commit, one `<button>` per variant at size `default` (children 1-6) and per size at variant `default` (children 7-14). `cn()` is `tailwind-merge`: where a later class replaces an earlier one of the same group and variant, the earlier one is dropped (`gap-2` under `gap-1`, `text-sm` under `text-xs`, the `size-4` svg rule under `size-3`, `focus-visible:ring-ring/50` under `focus-visible:ring-destructive/20`); every other class is verbatim. The icon sizes each hold one inline svg, the one Culm draws for the icon `star`, with no size of its own: `[&_svg:not([class*='size-'])]:size-4` makes it 16 px (12 px for `icon-xs`).
- `theme.css`: the neutral `cssVarsV4` above, verbatim, plus the `@theme inline` mappings and the base rules of `apps/v4/app/globals.css` at the commit that the button needs (`--radius-sm` to `--radius-xl`, the colour mappings, `* { @apply border-border outline-ring/50 }`) and a body font stack. Dark is shadcn's own: the `.dark` values and `@custom-variant dark (&:is(.dark *))`, so a `dark:` utility weighs what it weighs in shadcn. `buildReference`'s page script puts the `dark` class on `<html>` while `prefers-color-scheme` is dark (and follows its `change` event), so dark follows `prefers-color-scheme` emulation, the same as Culm's `dark: 'auto'`. (Tailwind's default media `dark:` variant was tried first and rejected: it weighs less than shadcn's, so `hover:bg-destructive/90` beat `dark:bg-destructive/60` and the reference showed a dark hover that shadcn does not have.)
- Font: the stack Culm writes for `sys:sans` (`--s-body`): `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Every text node states its size and line height (`text-sm` 14/20, `text-xs` 12/16).
- `rounded-md` is `calc(var(--radius) * 0.8)` at this commit: 8 px at `--radius: 0.625rem`.
- Not copied: `transition-all` is in the class strings, so the gate waits 400 ms before each shot; `a:active, button:active { opacity-60 md:opacity-100 }` (press, not a gate state); `text-rendering`, `::selection`.
- `card.html`: the class strings of `apps/v4/registry/new-york-v4/ui/card.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/card.tsx`), verbatim for `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent` and `CardFooter` (`cn()` drops nothing: no `className` is passed). Two cards in a `flex flex-col gap-4 p-6` column: child 1 has a title, description, content and a footer button; child 2 is the same with a `CardAction` in the header. The buttons are `button.tsx`'s class strings from `button.html`: the default variant in the footer and the link variant in the `CardAction` (as in shadcn's login-form block). The content is a plain `<p>`, so it keeps the 16 px / 1.5 it inherits (preflight), as does the title (`leading-none` over 16 px). `theme.css` is unchanged: `rounded-xl` (`--radius-xl`, 14 px), `shadow-sm` (Tailwind's own) and `bg-card` were already mapped. The gate runs the rest state only, at 1280, 834 and 390 px, light and dark: 0 px over in all 12 cells (2 cards x 6). Culm's card puts the `px-6` of the header, content and footer on the card itself (the same pixels, and three padding rules fewer under core's 16,000 byte css ceiling), and draws the footer as a column, not a row: its one child is where it is in a row, and a column needs no `row` kind in a surface.

- `alert.html`: the class strings of `apps/v4/registry/new-york-v4/ui/alert.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/alert.tsx`), verbatim for the `cva` base, both variants, `AlertTitle` and `AlertDescription` (`cn()` drops nothing: no `className` is passed; the duplicate `[&>svg]:text-current` of the destructive variant is one rule). Four alerts in a `flex flex-col gap-4 p-6` column: default and destructive, each without and with an icon. The icon is the svg Culm draws for the icon `alert-circle` (lucide circle-alert), with no size of its own: `[&>svg]:size-4` makes it 16 px. `theme.css` is unchanged (`rounded-lg` is `--radius-lg`, 10 px). The gate runs the rest state at 1280, 834 and 390 px, light and dark: 0 px over in all 24 cells (4 alerts x 6). Culm's alert is a column; with an icon it holds a row (icon, then a column of title and description) because an `aside` takes no row kind. The icon has a fixed width, since a long text would shrink it on a phone (every node has `min-width: 0`). The destructive description is `destructive/90`: light value in the base layer, dark value in the `dark` layer (`DESTRUCTIVE_TINT[90]`). Not copied: `role="alert"` (core has no role prop), `relative` (no absolutely placed child here), `has-[>svg]` (the with-icon look is the grid with two columns; the default look is the one with none).

- `badge.html`: the `cva` base and the six variant strings of `apps/v4/registry/new-york-v4/ui/badge.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/badge.tsx`), as `cn()` (tailwind-merge) leaves them: outline drops the base `border-transparent` (its `border-border` replaces it) and destructive drops the base `focus-visible:ring-ring/50` (its `focus-visible:ring-destructive/20` replaces it); every other class is verbatim. The source has six variants (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`), not the plan's four. Children 1-6 of a `flex flex-col items-start gap-4 p-6` column are the six variants as a `<span>`, 7-12 the same as an `<a href="#">` (the `asChild` form: every hover rule is `[a&]:hover:`, so only the `<a>` hovers). `theme.css` is unchanged. The gate runs rest on the spans, and rest, hover and focus-visible on the links, at 1280, 834 and 390 px, light and dark; the focus cells with no outline removed (gap outline-none). Culm's badge is an invisible row wrapper holding a `badge` row (a span text inside) in the `default` look or a `link` button (an `<a>`) in the `link` look, because a `text` or `row` node has no `focus` layer and a `choose` cannot skip a layer, only a node the look lacks: the variant writes the paths of both nodes. `border border-transparent` is 1 px more padding (the fill paints under a transparent border; the badge models it as padding and is exact in every cell, so it does not use the kit's `TRANSPARENT` literal, which a node does accept: Fix round 1 found the earlier "no transparent colour to name" wrong); on the `<a>`, `focus-visible:border-ring` draws the border and takes the 1 px back from the padding, so the badge stays 22 px. `text-white` is `#ffffff`, as in the button. An `<a>` takes the page brand colour unless told, so the link look's ghost sets `ink`. Not copied: `overflow-hidden`, `shrink-0`, `aria-invalid`. The icon (`[&>svg]:size-3`) is the `icon` setting, measured against `badge-icon.html` (below). Motion: shadcn's `transition-[color,box-shadow]` fades the text colour and the focus ring but not the hover fill; core has no box-shadow-only transition, so the `<a>` takes `colour` (colour, background and border over 150 ms smooth), which fades the hover fill too, and the focus ring changes at once.
- `badge-icon.html`: `badge.html` with shadcn's badge demo form `<Badge><BadgeCheckIcon /> Verified</Badge>`: an `<svg>` child before each label, which `[&>svg]:size-3` draws at 12 px, `gap-1` from the label. The glyph is lucide's `check` (the path of core's `check` icon), standing in for BadgeCheck, which core has no glyph for. Children 1-6 are the six variants as a `<span>`, 7-12 as an `<a href>`. The gate runs rest on the spans and rest and hover on the links, at 1280, 834 and 390 px, light and dark (`exact-badge.spec.ts`): at most 8 px over in any cell (antialiasing of the check stroke), the destructive `<a>` in dark hover excepted (gap dark-after-state). A row stacks its children on a phone, so the badge's row sets `phone: {direction: 'row'}`.

- `calendar.html` (New York, Nova, Rhea): hand-copied from ui/calendar.tsx by `gate/pages-calendar.ts`, which says what was left out and why.
- `kbd.html`: the class strings of `apps/v4/registry/new-york-v4/ui/kbd.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/kbd.tsx`), verbatim for `Kbd` and `KbdGroup` (`cn()` drops nothing: no `className` is passed). The `[[data-slot=tooltip-content]_&]:bg-background/20` classes of `Kbd` apply only inside tooltip content, so they have no effect on this page (the two `background-N` entries stay deferred to plan 4). Children of a `flex flex-col items-start gap-4 p-6` column: 1 is "K", 2 is "Ctrl", 3 is a `KbdGroup` of Ctrl, Shift and K. Rest only: a `<kbd>` is not a control. Core has no `<kbd>` tag and no `user-select`, so the Culm key is a row (`pointer-events-none select-none` has no effect on a pixel). `font-sans` is the same stack Culm writes for `sys:sans`, so nothing in theme.css maps it. `shadcn.kbd` is exact in all six cells of all three compositions (a mutation of the radius 6 to 5 gives 22 px over in light and 42 in dark).
- `marker.html`: the class strings of `apps/v4/registry/new-york-v4/ui/marker.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/marker.tsx`), verbatim for `Marker` (its `cva` base and the `default`, `separator` and `border` variants), `MarkerIcon` and `MarkerContent`. Tailwind v4 writes `[a]:underline` as `.\[a\]\:underline:is(a)`, so the underline and its hover colour apply only when the marker is an `<a>` (`asChild`); the page holds that form as child 5 (an `<a href>`). Children of the column: 1 default, 2 default with the icon `clock`, 3 separator, 4 border, 5 the `<a>` form. The icon is the svg Culm draws for `clock`. States: rest for 1-4; rest and hover for 5. `shadcn.marker` is exact in every cell (a mutation of the underline offset 3 to 6 gives 186 px over in the link cells). The `separator` variant's `before:` and `after:` lines are two boxes in a three-column grid (`1fr`, `fit`, `1fr`): a row has no flex-grow, and a grid and each line's row need their own `phone` layer (a grid folds to one column and a row to a column at 600 px).

- `separator.html`: the class string of `apps/v4/registry/new-york-v4/ui/separator.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/separator.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with the `data-orientation` Radix writes (`decorative` gives `role="none"`). Children of a `flex flex-col gap-4 p-6` column: 1 is a horizontal separator (`h-px w-full`); 2 is a `flex h-5 items-center gap-4 text-sm` row of "Blog", a vertical separator (`h-full w-px`) and "Docs". Rest only. The Culm separator is a `box` (a decorative `<div>`); `orientation` is a `choose` of `width` and `height`. All six cells of both orientations are 0 px over; the vertical clip is 1 x 20 px, so one pixel column is the whole signal (a mutation of its width 1 to 2 gives 480 px over: the clip is padded by 6 px, so the pixels over count the padded clip, not the line).

- `skeleton.html`: the class string of `apps/v4/registry/new-york-v4/ui/skeleton.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/skeleton.tsx`), `animate-pulse rounded-md bg-accent`, with the size classes shadcn's docs give it (`cn()` is tailwind-merge: `rounded-full` and `rounded-xl` replace `rounded-md`). Children of a `flex flex-col items-start gap-4 p-6` column: 1 line (`h-4 w-[250px]`), 2 circle (`size-12 rounded-full`), 3 card (`h-[125px] w-[250px] rounded-xl`). `rounded-full` is 9999 px in shadcn and 999 in Culm (core's `radius` stops at 999; both are a circle on 48 px). The Tailwind CLI writes `animate-pulse` as `animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite` with `@keyframes pulse { 50% { opacity: 0.5 } }`, so the reference animates. Built, not a gap: `shadcn.skeleton` is `animate: 'pulse'`, core's CSS loop (beta10 Task 1.10: `LOOPS.pulse`, `compile/stylesRules.ts:259-267`): `@keyframes s-lp-pulse{50%{opacity:.5}}` with `animation:s-lp-pulse 2s cubic-bezier(0.4,0,0.6,1) infinite`, written inside `@media (prefers-reduced-motion: no-preference)` (`compile/styles.ts:1557-1566`). That is Tailwind's `animate-pulse` to the letter: the same 2 s, the same curve (core's `sine` ease), the same half-way keyframe. No script (the motion runtime of 5,121 B and its 6 KB of HTML are gone: the page loads nothing) and a surface takes it (an `animate` is a style, not a `motion`: `validate/surface.ts:280` refuses only a `motion`). Measured with `pause` 125, 250, 375, 500, 1000 and 1500 (`exact-skeleton.spec.ts`; 125 and 375 ms are where the old linear halves were furthest from Tailwind's curve, 0.058 of opacity at 231 ms): 0 pixels over in every cell of the three looks, light and dark, at 1280, 834 and 390 px. Under `prefers-reduced-motion: reduce` core draws the skeleton still where shadcn's `animate-pulse` keeps running (gap loops-reduced-motion).
- Animations in the gate. `gate({ ..., pause })` is opt-in (`pauseAnimations(page, at)` in `packages/base/src/chrome.ts`): after each navigation it pauses every running animation on both pages and seeks it to `at` ms (`document.getAnimations()`, `pause()`, `currentTime = at`). Without `pause` nothing is frozen, so the other components' cells are unchanged (the button spec was re-run: 23 pass, 0 fail, 4 todo, as before). A cell at `pause: 0` is only the first frame, where a pulse is at opacity 1 and a spin at 0 degrees, so it cannot see an animation gap; a component that animates is also measured mid-cycle (`pause: 1000` for the pulse, `250` for a quarter turn of the spin) and its test asserts that the seek moved the reference (a cell within the gate there would mean the pause measures nothing).

- `spinner.html`: the class string of `apps/v4/registry/new-york-v4/ui/spinner.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/spinner.tsx`), `size-4 animate-spin`, on lucide-react's `Loader2Icon` (an alias of `loader-circle`): lucide's own svg attributes (24 x 24 viewBox, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, round caps and joins) and its path `M21 12a9 9 0 1 1-6.219-8.56`. Children of a `flex flex-col items-start gap-4 p-6` column: 1 in the text colour, 2 in `text-muted-foreground`. The Tailwind CLI writes `animate-spin` as `animation: spin 1s linear infinite` with `@keyframes spin { to { transform: rotate(360deg) } }`. Built, not a gap: `shadcn.spinner` is `animate: 'spin'`, core's CSS loop (beta10 Task 1.10: `LOOPS.spin`, `compile/stylesRules.ts:259-263`): `@keyframes s-lp-spin{to{rotate:360deg}}` with `animation:s-lp-spin 1s linear infinite`, on the `rotate` property (Tailwind's keyframe writes `transform: rotate(360deg)`; both turn the svg about its centre), written inside `@media (prefers-reduced-motion: no-preference)` (`compile/styles.ts:1557-1566`). No script (the motion runtime of 7,655 B and its 8 KB of HTML are gone) and a surface takes every look (an `animate` is a style, not a `motion`); the `still` and `still-muted` looks write no `animate`, the ring at 0 degrees. Measured with `pause` 0, 250, 500 and 750 (`exact-spinner.spec.ts`): 5 to 6 pixels over in every cell (the butt caps below), the same at every turn angle. Core has no loader icon, so the Culm spinner is a `shape` (a `path` geometry, the same d, a 24-unit view, `fill: none`, stroke width 2, in `ink` or the palette colour): a shape has no `stroke-linecap`, so its ends are butt where lucide's are round. That costs 5 to 6 pixels over at every width and scheme on the first frame, inside the gate (10) and not a gap. The default look strokes in `ink` where shadcn inherits `currentColor`.

- `label.html`: the one class string of `apps/v4/registry/new-york-v4/ui/label.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/label.tsx`), verbatim (`cn()` drops nothing: no `className` is passed); Radix Label renders a `<label>`. Children of a `flex flex-col gap-4 p-6` column: 1 a label, 2 a disabled `peer sr-only` input (no layout), 3 the label after it, which `peer-disabled:opacity-50` fades. Rest only: a label is not a control. The Culm label is a `text` node (14 over 14, weight 500, no colour of its own); `disabled` draws the opacity by hand, since nothing links it to a control. Exact in all 12 cells (2 labels x 6); a mutation of the size 14 to 15 gives 33,588 px over at 1280 px (the line box is a pixel taller, so the clips differ in size and every pixel counts).

- `input.html`: the three `cn()` strings of `apps/v4/registry/new-york-v4/ui/input.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/input.tsx`), joined and verbatim (no `className` is passed, so `tailwind-merge` drops nothing). Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 `disabled`, 3 `aria-invalid="true"`, 4 `type="number"`, 5 `placeholder="Email"`, 6 `type="date"` (every type is 36 px under the kit's minimum height: the control's 16 px line leaves the date's parts room; at the page's 1.6 line a date was 37.6 px, which is why it was moved last). Compositions 1 to 4 and 6 hold no text (compositions 4 and 6 draw the browser's own number and date parts); the Culm side sets a blank placeholder (`' '`) on them, as a test setup, so the control draws only its box. A shipped `shadcn.input` has a real placeholder, which is its name for a screen reader. Checked in Chrome on the reference: `aria-invalid` draws only the destructive border at rest and no ring; the ring is `focus-visible:ring-[3px]` and `aria-invalid:ring-destructive/20` (`/40` in dark) only recolours it. On focus the invalid border stays destructive (`aria-invalid:border-destructive` outweighs `focus-visible:border-ring`). The Culm input is a core `field` with its label text left out. Its minimum height and padding reach the `<input>` only under `centreMaxWidth` (every `culm init` site has it; the gate pages set it); core before 25052801 kept its 44 px control without it and put the size on the label; the size reaches the control either way now (`no-centre.spec.ts`). The fill is `TRANSPARENT` (`#00000000`, shadcn's `bg-transparent`); the control's line is 1 (16 px at its floor) so that the number spin buttons, which take the line's height, are the size shadcn's are. The gate runs rest, hover and focus-visible at 1280, 834 and 390 px, light and dark, on pages whose test stylesheet hides the caret on both and removes no outline (Gaps: outline-none). Exact in all 18 cells of the rest composition, 6 of disabled, 15 of 18 of aria-invalid (the dark focus ring is the gap), all 18 of number at 390 px in light and at rest everywhere, all 18 of the placeholder composition at 390 px in light, and the date composition at 390 px in light at rest and on hover; a mutation of the control's radius 8 to 7 gives 80 px over at rest and 140 on focus-visible in light at 1280 px. Transition (task M2): shadcn says `transition-[color,box-shadow]` (150 ms); the kit says `transition` `all`, 150 ms (`controlLayers`, `text-control.ts`), because core's `colour` is `color,background-color,border-color` (`style/decl.ts:278-284`) and has no `box-shadow`, so the ring would not fade. A recorded difference, not a gap: with `all` the border colour (on focus and on invalid) and the dark fill also ease, where shadcn's change at once, and so would any size change. Core (beta10 952ca886, Task 1.1) writes it on the control and on the label.
- `textarea.html`: the `cn()` string of `apps/v4/registry/new-york-v4/ui/textarea.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/textarea.tsx`), verbatim. Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 `disabled`, 3 `aria-invalid="true"`, 4 `placeholder="Message"`. The Culm side is a core `field` inside a `shadcn.form` with `centreMaxWidth` on; compositions 1 to 3 carry a blank placeholder so the control draws only its box. An empty `field-sizing-content` textarea is `min-h-16`, 64 px, and that is what the Culm control is (a minimum of 64 px; core's `rows=3` makes the Culm control 90 px tall at its 24 px line, so the test page pins it to 64 px: Gaps: textarea-rows). Same test setup as `input.html` (caret hidden) plus that height. Exact in all 18 cells of rest, 6 of disabled, and 15 of 18 of aria-invalid (the dark focus ring is the gap). As rendered (no height pin) the control is 90 px and every cell is over the gate (`exact-textarea.spec.ts`). Transition (task M2): shadcn says `transition-[color,box-shadow]` (150 ms); the kit says `transition` `all`, 150 ms (`controlLayers`, `text-control.ts`), because core's `colour` is `color,background-color,border-color` (`style/decl.ts:278-284`) and has no `box-shadow`, so the ring would not fade. A recorded difference, not a gap: with `all` the border colour (on focus and on invalid) and the dark fill also ease, where shadcn's change at once, and so would any size change. Core (beta10 952ca886, Task 1.1) writes it on the control and on the label.
- `native-select.html`: the wrapper, `<select>` and icon class strings of `apps/v4/registry/new-york-v4/ui/native-select.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/native-select.tsx`), verbatim (no `className` is passed); the icon is lucide's `chevron-down`. Children of a `flex flex-col gap-4 p-6` column, each wrapper with an inline `width:100%` (it is `w-fit`; a Culm field fills its form column): 1 rest, 2 `data-size="sm"`, 3 `disabled`, 4 `aria-invalid`, 5 rest with the first option reading "Choose one". Compositions 1 to 4 have a blank first option, as the first option of a Culm select is its placeholder (blank in the test setup). The chevron is drawn on both pages (the kit's is core's select icon; see Gaps: select-chevron-inset for Nova and Rhea), and the gate strips the outline as for the input (see Gaps: outline-none); the Culm compositions carry no label text (the select look has one, and its glyphs would fall in the gate's 6 px clip above the control). Exact in the cells of rest and `sm` but the dark hover fill (16 of 18 each), 6 of 6 of disabled, and 13 of 18 of aria-invalid (the dark hover and the dark focus ring are the gaps). The select has no `optgroup` (Gaps: select-optgroup). Transition (task M2): shadcn says `transition-[color,box-shadow]` (150 ms); the kit says `transition` `all`, 150 ms (`controlLayers`, `text-control.ts`), because core's `colour` is `color,background-color,border-color` (`style/decl.ts:278-284`) and has no `box-shadow`, so the ring would not fade. A recorded difference, not a gap: with `all` the border colour (on focus and on invalid) and the dark fill also ease, where shadcn's change at once, and so would any size change. Core (beta10 952ca886, Task 1.1) writes it on the control and on the label.
- `field.html`: Field (orientation vertical) and FieldLabel of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/field.tsx`), with the input of `input.html`. Field's string is the `cva` output for `vertical`, verbatim. FieldLabel's is `cn(label.tsx's string, its own)`, reduced by hand as `tailwind-merge` does: `flex` and `gap-2` appear in both and `leading-snug` replaces `leading-none`. Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 disabled (Field `data-disabled="true"`, the input `disabled`), 3 invalid (Field `data-invalid="true"`, the input `aria-invalid`). The Culm side is a `shadcn.field` look `text` in a `shadcn.form` with `centreMaxWidth` on (a blank placeholder, so the control draws only its box), its label "Name" in the core field's own `<label>`. The gate measures the control (the input; Tab reaches it) at rest, hover and focus-visible, and the whole Field (the label and the control) at rest; the whole-field cells are measured as rendered, the label gap being core's `gap`, the style's own (field-label-gap, closed), the control cells need no change (the clip is the control alone). Exact in all 18 control cells of rest, 6 whole-field cells of rest, 6 control and 6 whole cells of disabled, 6 whole cells of invalid and 15 of 18 control cells of invalid (the dark focus ring is the gap). The label's text in destructive for an invalid field is `data-[invalid=true]:text-destructive`, a `color` on the node; it matches. A mutation of the label size 14 to 15 gives 90812 px over at 1280 px, light, rest. The field's text control takes the same transition as the input's (see `input.html`: `all`, 150 ms, so the border colour and the dark fill ease where shadcn's change at once).
- `input-group.html`: InputGroup, InputGroupAddon (inline-start and inline-end), InputGroupText, InputGroupInput and InputGroupButton of `apps/v4/registry/new-york-v4/ui/input-group.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/input-group.tsx`). The group and addon strings are verbatim; the input is `input.html`'s string with InputGroupInput's overrides applied by hand as `tailwind-merge` does, and the button is the ghost, default-size string of `button.html` with InputGroupButton's overrides applied (`py-2` of the default size stays: Button is not given a size). Children of a `flex flex-col gap-4 p-6` column: 1 an addon at the start ("https://") and an input, 2 an input and a button in an addon at the end, 3 the first with a disabled input and `data-disabled` on the group, 4 the first with `aria-invalid` on the input; the inputs hold no text. The Culm side is `shadcn.input-group` looks `start` and `end` in a `shadcn.form` with `centreMaxWidth` on. The gate measures the whole group at rest and hover (the clip is the group; hover is over the input, which has no hover style), and the button at rest, hover and focus-visible; the test pages hide the caret and remove no outline. Every cell is exact in light and in dark: 12 of the start look, 12 of the end, 6 of disabled, 6 of invalid (9 px over in dark, inside the gate by one) and 18 of the button but the three dark hover cells (the dark-after-state gap) and the six focus-visible cells, where the group rings for the button too (gap input-group-focus-scope); the others are at most 10 px over. The group carries the dark fill (`dark:bg-input/30`) and the input and button are clear (`TRANSPARENT`). The input is not gated alone: shadcn's is 36 px inside a 34 px content box and Culm's overflows it the same way, so the clips of the two differ only by the group's. The focused-input test (`exact-input-group.spec.ts`) focuses the input and clips the group: the group's ring is exact. The input-group button is a `<button type="submit">` (core makes every link-less button in a form a submit, and shadcn's `InputGroupButton` is `type="button"`): clicking "Search" posts the form; the `controls` page has two submits for that reason. The button's tap-target allow entry names the part, `shadcn.input-group` `action` (24 px tall, the floor of an allow).
- `input-group-blocks.html`: the compositions `input-group.html` does not hold, from the same file at the commit: the group and the input verbatim, the addon's `cva` string with its align (`block-start`, `block-end`, `inline-start`), InputGroupTextarea (textarea.html's string with its overrides applied by hand), and a lucide `search` icon in an addon. As in the source the input comes first in the DOM and `order-first` or `order-last` puts the addon before or after it. Children of the column: 1 a `block-start` addon ("Full name") over an input, 2 an input over a `block-end` addon ("120 characters left"), 3 a group holding a textarea, 4 an `inline-start` addon holding the icon and an input. The Culm side is `shadcn.input-group` looks `block-start`, `block-end`, `textarea` and `icon` in a `shadcn.form` with `centreMaxWidth` on; the test pages hide the placeholders and pin the textarea to 64 px (Gaps: textarea-rows). The gate measures the whole group at rest and hover: the icon look is exact in all 12 cells, `block-start` and `block-end` at 390 px (12 of 12 there; from 768 px shadcn's input is 33 px tall at `md:text-sm` and Culm's 34 at its 16 px floor, so the group is a pixel shorter: field-font-floor), and the textarea group in light (10 px over, the browser's resize grip; Gaps: textarea-resize), exact in every cell with the grip removed.
- `form` (no reference file of its own): `apps/v4/registry/new-york-v4/ui/form.tsx` at the commit is react-hook-form's `FormProvider` with `FormField`, `FormItem` (`grid gap-2`), `FormLabel` (a `Label` with `data-[error=true]:text-destructive`), `FormControl`, `FormDescription` (`text-muted-foreground text-sm`) and `FormMessage` (`text-destructive text-sm`): it renders no `<form>` and has no class of its own. The Culm form is core's `form` kind, so the gate measures what shadcn's own components make up: its fields (`field.html`) and its submit, `shadcn.button` default against the first button of `button.html`. The submit is measured in a `contact` and a `signup` form on a `centreMaxWidth` page, rest, hover and focus-visible, 18 cells each, all exact; the fields above the submit are left out of the gated page because their 59.25 px height (a 19.25 px label, 4 px and a 36 px control) puts the submit on a fraction of a pixel, which makes its clip a pixel taller than the reference's (the fields are measured in `exact-field.spec.ts`). The submit keeps `minHeight` 0 and `borderWidth` 0, which cancel core's `form button[type=submit]` rule (a 44 px minimum and a currentColor border). A mutation of the submit's `minHeight` 0 to 44 gives 4984 px over at 1280 px, light, rest. Its tap-target allow entry names the part, `shadcn.form` `submit`.
- `checkbox.html`: the Checkbox class string of `apps/v4/registry/new-york-v4/ui/checkbox.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/checkbox.tsx`), verbatim, and the indicator's (`grid place-content-center text-current transition-none`) with lucide's `check` at `size-3.5` (`cn()` drops nothing: no `className` is passed). Radix renders a `<button type="button" role="checkbox" aria-checked data-state>`; checked it holds the indicator `<span data-state="checked" style="pointer-events:none">`. Radix's hidden form `<input>` is left out (it is `position:absolute` and draws nothing). Children of a `flex flex-col items-start gap-4 p-6` column: 1 unchecked, 2 checked, 3 disabled, 4 `aria-invalid`, 5 checked and `aria-invalid`, 6 checked and disabled. The gate measures the element Tab reaches: Radix's `<button>` on the reference, core's native `<input type="checkbox">` on the Culm side, at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, with no outline removed (shadcn has `outline-none`, and so has the kit; gap outline-none). The Culm side is a `shadcn.checkbox` with no label and a placeholder (a bare field: the placeholder is its name for a screen reader) in a `shadcn.form` with `centreMaxWidth` on, each box under its own posted name. Core's field has no `checked` prop, so the checked boxes are the compiled page with the `checked` attribute added: a test-only change on the Culm page (gap checked-attribute). **Every cell is over the gate**, in each composition: the browser paints the box (gap native-appearance). As rendered, unchecked 122 (light) and 256 (dark) px at rest and hover, 284 and 456 on focus-visible; checked 133 and 90 at rest, 298 and 255 on hover, 293 and 290 on focus-visible; disabled 80 and 254; `aria-invalid` the unchecked figures (dark focus-visible 460); checked and `aria-invalid` the checked ones (dark focus-visible 294); checked and disabled 99 and 88; the same at every width (the box is 16 px at 1280, 834 and 390). Probe (scratch, not committed): a bare row drawn as the box, with `radius: 4`, `shadow-xs` and a `focus` layer ring on the row and `input.radius: 4`, lowers the unchecked light cells to 76 (rest) and 80 (focus-visible) and leaves the dark ones at 256 and 252: the row's shadow and ring reach, the input's own edge and corners do not, and the check mark is the browser's. That shape is not shipped: with a label the row is the whole line, so the shadow and ring would surround the words. A mutation of the row font 12.8 to 14 makes the box 17.5 px, and every cell is 900 px over (the clips differ in size, so every pixel counts).
- `radio-group.html`: the RadioGroup class string (`grid gap-3`), RadioGroupItem's and the indicator's of `apps/v4/registry/new-york-v4/ui/radio-group.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/radio-group.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with lucide's `circle` at `size-2 fill-primary` as the checked indicator. Radix renders a `<div role="radiogroup" style="outline:none">` of `<button type="button" role="radio" aria-checked data-state>` items. Radix's roving focus is script, so the page writes its result as markup (the first item, or the checked one, has `tabindex="0"`, the rest `-1`): Tab reaches the same item. Radix's hidden form input is left out. Children of a `flex flex-col items-start gap-4 p-6` column, each a group of two items: 1 none checked, 2 the first checked, 3 disabled, 4 `aria-invalid`, 5 the first checked and `aria-invalid`. The gate measures the first item (Radix's `<button>`; core's native `<input type="radio">`) at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, no outline removed. The Culm side is a `shadcn.radio-group` of two options with blank labels and no legend (a placeholder names the group), in a `shadcn.form` with `centreMaxWidth` on, each group under its own posted name; the checked groups add the `checked` attribute to the first radio of the compiled page (gap checked-attribute). **Every cell is over the gate** (gap native-appearance). As rendered, light and dark px over: unchecked 107 and 217 at rest, 108 and 215 on hover, 274 and 404 on focus-visible; checked 170 and 189, 196 and 212, 342 and 384; disabled 89 and 212; `aria-invalid` 110 and 213, 110 and 213, 280 and 412; checked and `aria-invalid` 172 and 191, 198 and 215, 342 and 388; the same at every width. A group of two is 38 px tall on the Culm side and 44 on shadcn's (core's fixed 6 px between options, shadcn's `gap-3`), pinned by a test. A mutation of the group's font 12.8 to 14 makes each radio 17.5 px, every cell 900 px over, and the size test fails.
- `switch.html`: the Switch root and thumb class strings of `apps/v4/registry/new-york-v4/ui/switch.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/switch.tsx`), verbatim (`cn()` drops nothing: the thumb's has one argument and no `className` is passed), as Radix renders them: `<button type="button" role="switch" aria-checked data-state value>` holding `<span data-state>`; Radix's hidden form input is left out. Children of a `flex flex-col items-start gap-4 p-6` column: 1 unchecked, 2 checked, 3 disabled, 4 `aria-invalid` (shadcn's Switch has no class for it, so it draws as child 1), 5 size `sm`, 6 size `sm` checked. The gate measures the switch element (Radix's `<button>`, 32 x 18.4 px, 24 x 14 at `sm`; core's native `<input type="checkbox">`, 16 x 16 px) at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, no outline removed. The Culm side is a `shadcn.switch` with no words and a placeholder, in a `shadcn.form` with `centreMaxWidth` on, each under its own posted name; the checked ones add the `checked` attribute to the compiled page. **Every cell is over the gate** (gap native-appearance), by the same count in all of a composition's cells because the clips differ in size and so every pixel counts: 1,364 px for the unchecked, checked and `aria-invalid` switches, 1,408 for the disabled one, 972 for both `sm` ones; a test pins the two sizes. `shadcn.switch` is core's native checkbox in the checkbox's type, the closest core can draw: core has no switch input type and no appearance decl.
- `slider.html`: the Slider root, track, range and thumb class strings of `apps/v4/registry/new-york-v4/ui/slider.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/slider.tsx`), verbatim (horizontal only), with the inline styles and attributes of `@radix-ui/react-slider` 1.3.6 (the version `radix-ui ^1.4.3` in `apps/v4/package.json` resolves to), read from its `dist/index.mjs`: `--radix-slider-thumb-transform: translateX(-50%)` on the root, `left: 0%; right: (100 - value)%` on the range, and on each thumb's wrapper `transform: var(--radix-slider-thumb-transform); position: absolute; left: calc(value% + offset px)` with offset = 8 - value * 8 / 50 for the 16 px thumb. Radix's hidden form input is left out. Children of a column: values 50, 25, 100 and a disabled one at 50. Rendered at 1280 px the root, track and range are 6 px tall, the thumb 16 x 16 px and centred on the track (at 100% it ends at the track's right edge). It has no Culm side: nothing is gated, because the kit has no slider (gap range-input).
- `field-parts.html`: FieldSet, FieldLegend, FieldGroup, FieldContent, FieldTitle, FieldDescription, FieldSeparator (with its Separator) and FieldError of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/field.tsx`), class strings verbatim as `cn()` leaves them (no `className` is passed; the Separator's string is `separator.html`'s plus FieldSeparator's `absolute inset-0 top-1/2`). Children of a `flex flex-col gap-6 p-6` column (gap-6 so the page fits the 900 px the gate shoots in; below it a cell shoots a blank canvas and can read 0 whatever is drawn, which the gate itself now refuses: `shoot()` in `gate/compare.ts` throws when a clip, with its 6 px of padding, ends outside the viewport): 1 a FieldSet (legend variant, a description, a group of two titles), 2 a FieldSet (label variant), 3 a FieldGroup of three titles, 4 a FieldContent, 5 a group with a FieldSeparator, 6 the same with content, 7 a FieldError, 8 a FieldError with the two-message `errors` list. The Culm side is a column with the same padding and gap of `shadcn.field-layout`, `shadcn.field-text` and `shadcn.field-separator` looks (child 2 is the set look with a 14 px legend and no description, the only edit), each node under its own id, gated at rest (they have no hover or focus), 1280, 834 and 390 px, light and dark. **Every cell of all eight is 0 px over.** Per-instance css: set 562 B, group 115, content 414, errors 683, legend 93, legend-label 108, title 75, description 293 (above-control and after-legend 313 each), error 288, separator line 317 and with-content 732 (a second of the same look adds 0).
- `field-text.html` and `field-separator.html` (W2 s3): the cells of the Nova and Rhea pages of those names, for New York. Their class strings are `field-parts.html`'s (copied by a one-off script that picked each part's string out of that page: the legend, FieldTitle (the first `field-label` there), the description, the error, the group, the separator and its Separator), assembled as flex-col wrappers whose margins read their siblings: `field-text.html` 1 a legend and a title, 2 a legend (label variant) and a title, 3 a title, 4 a description, 5 a legend and a description, 6 a description and a title, 7 a FieldError; `field-separator.html` 1 a group with a plain separator, 2 a group with a separator holding "Or continue with". `exact-field-text.spec.ts` and `exact-field-separator.spec.ts` run them against the kit in New York: every cell exact. They exist because `style-motion.spec.ts` wants a motion sheet in every style for every converted block.
- `field-orientations.html`: Field with the cva output of its three orientations (vertical, horizontal, responsive), with a FieldContent (title, description) and, in the last two, the button of `button.html` (default variant, default size), of `field.tsx` at the commit, as above. Children of a `flex flex-col gap-8 p-6` column: 1 a Field vertical, 2 a Field horizontal, 3 a Field responsive in a FieldGroup (the `@container/field-group`, 1232 px wide at 1280), 4 the same in a FieldGroup capped at 400 px, under the 448 px of `@md`. The Culm side is the `vertical`, `horizontal` and `responsive` looks of `shadcn.field-layout` in the same column, the fourth in a group with `maxWidth` 400 px. **Children 1 to 3 are 0 px over in every cell**, the responsive Field at 390 px because its `phone` layer is a column with the button the Field's width (`[&>*]:w-full`), at 834 and 1280 because both are rows. **Child 4 is 0 px over in every cell too**: the look carries its own FieldGroup (core's `queryWidth`, and `atWidth` 448 px on its children).
- `form-error.html`: an invalid Field of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit with its FieldError: the `data-invalid="true"` Field, FieldLabel and the `aria-invalid` input are `field.html`'s third child (changed to read "Email", `type="email"`) and the FieldError is `field-parts.html`'s (`<div role="alert" data-slot="field-error" class="text-sm font-normal text-destructive">`), with the message "Please enter a valid email address." The `form.tsx` of the same commit has its own message, `FormMessage` (`text-destructive text-sm`, the same two classes, with the label's `data-[error=true]:text-destructive`); the brief asks for FieldError, so FieldError is the reference. The Culm side is the form look `with-error` (the contact form with its email as the field block's `invalid` setting leaves it, and the error in a column with it, 12 px apart), cut to that column on a `centreMaxWidth` page, a blank placeholder, the outline and caret removed from both pages and, the reference as rendered (the label gap is core's `gap`, the style's own: field-label-gap, closed), which leaves the 12 px between the control and the error (a test measures 12 on both pages, and a mutation of the column's gap 12 to 8 is 129,376 px over at 1280 px). Measured: **the column** (the field and its error) 0 px over in light, 9 px over in dark at every width (inside the gate, the dark rest ring); **the error alone** 0 px at every cell; **as rendered** (the reference's gap-3 kept, the column 8 px shorter) the column is over the gate in every cell, 139,328 px at 1280, 89,376 at 834 and 39,648 at 390 (light and dark), which pins the 4 px transform (field-label-gap); **the control** 0 px at rest, hover and focus-visible in light, 9 px over in dark rest and hover, and 7,653, 4,977 and 2,313 px over in dark focus-visible at 1280, 834 and 390 px (gap dark-after-state, as the field's). Per-instance css: the look is 4,280 B beside 3,506 for the contact form (774 more; a contact form on the same page adds 0).
- `progress.html`: the Root and Indicator class strings of `apps/v4/registry/new-york-v4/ui/progress.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/progress.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with `role="progressbar"` as Radix writes it and the indicator's `style="transform: translateX(-N%)"` as `progress.tsx` writes it for N = 100 - value. Children of a `flex flex-col gap-4 p-6` column: 1 value 0, 2 value 33, 3 value 100. The Culm side is `shadcn.progress` look `default`. Not copied: Radix's `data-state`, `data-value` and `data-max` attributes, `aria-valuemax` and friends (core has no `aria-*` prop). Measured 0 px over in every cell at values 0 and 100, and 8 px at 33 (one partial pixel column at the fill's fractional edge, 8 px tall: a layout width snaps to a pixel and a transform does not), inside the gate's 10. The fill carries an identity `move` because a transformed child is painted through the rounded clip as shadcn's translated indicator is: without it value 100 is 16 (light) to 24 (dark) px over at the pill's two ends. The labelled `static` look and the site-only `reading` look have no shadcn counterpart. **Motion (task M1 of the motion round).** shadcn's docs demo (`apps/v4/registry/new-york-v4/examples/progress-demo.tsx` at the commit: `useState(13)`, then `setTimeout(() => setProgress(66), 500)`) draws the bar at 13 and, 500 ms later, at 66, and the indicator's `transition-all` (150 ms, `cubic-bezier(0.4, 0, 0.2, 1)`) grows it. The `default` look does that on load: a `load` motion on the fill (`xPercent` from -(1 - 13/66) x 100 = -80.30% to 0, `delayMs` 500, `durationMs` 150), so 13/66 of the fill shows whatever `value` is (the shift is a share of the fill's own width); `fill: both` shows that first frame during the wait (measured from the first animation frame: 0.197 of the fill, never the whole bar), and the fill is whole at 650 ms. Core writes it as a CSS animation (a finite motion on one box is tier 1: `compile/motion.ts:46-62`), so the page gains a keyframe rule (+213 B of css) and no script. The curve is the one difference: core's eases are linear, `ease-out` and `expo-out` (`document/motion.ts:42`), and `ease-out` is `cubic-bezier(.333,.667,.667,1)` (`scripts/motionEase.ts:12-18`), the quadratic out, where Tailwind's is `cubic-bezier(0.4, 0, 0.2, 1)` (a slow start, a long tail): computed over the 150 ms, the two differ by at most 0.23 of the slide's distance, 29 ms in (Tailwind's is the slower start), and meet at both ends. The fill's identity `move` compiles to `transform: translate(0%,0px)` and the motion animates the separate CSS `translate` property, so the two compose: the identity transform keeps the fill painted through the clip in every state, the animated `translate` adds the shift, and `fill: both` holds `translate: 0% 0px` after the end, so the final frame, which the gate compares, is the 0 and 8 px of above (the gate seeks the animation to 650 ms with `pause`). The fill also carries `transition: all 150 ms smooth` (shadcn's `transition-all`; `smooth` is `cubic-bezier(0.4,0,0.2,1)`, `style/decl.ts`), which moves it when `value` changes. The `still` look is the same tree with no motion (surface-safe), shot as it is.
- `aspect-ratio.html`: `apps/v4/registry/new-york-v4/ui/aspect-ratio.tsx` at the commit (a Radix `AspectRatio.Root`, no class of its own) with the docs demo `apps/v4/registry/new-york-v4/examples/aspect-ratio-demo.tsx` (`className="rounded-lg bg-muted"` on the root, `h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale` on a `next/image` with `fill`). The markup is what `@radix-ui/react-aspect-ratio` 1.1.7 renders (the version `radix-ui` 1.4.3, `apps/v4/package.json` at the commit, depends on): a wrapper of `position: relative; width: 100%; padding-bottom: 100 / ratio %` around the root at `position: absolute; inset: 0`; `fill` is `position: absolute; height: 100%; width: 100%; inset: 0; color: transparent`. The photo is a 400 x 200 SVG data URI (`packages/shadcn/__browser__/photo.ts`; the demo's unsplash photo needs the network, and core takes no `data:` address, so the Culm side writes a placeholder https address and `exact-aspect-ratio.spec.ts` swaps it for the same URI in the compiled page; a test shows the photo is in the pixels). Each box is in a 320 px (`w-80`) wrapper, so the 1/1 box fits the 900 px viewport. Children of a `flex flex-col gap-4 p-6` column: 1 ratio 16/9, 2 ratio 1/1. Measured 0 px over in all 12 cells.
- `avatar.html`: `apps/v4/registry/new-york-v4/ui/avatar.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/avatar.tsx`): the class strings of `Avatar` (with `data-size`), `AvatarImage`, `AvatarFallback`, `AvatarBadge` (its four `cn()` strings joined), `AvatarGroup` and `AvatarGroupCount`, verbatim (`cn()` drops nothing: no `className` is passed). Radix Avatar (`@radix-ui/react-avatar` 1.1.10, the version `radix-ui` 1.4.3 depends on) renders a `span`, the image once it has loaded or the fallback until then and when it fails: the markup is the settled state of each, an image avatar holding the `img` and no fallback. The photo is `aspect-ratio.html`'s 400 x 200 SVG data URI (`AvatarImage` has no `object-fit`, so it is stretched to the square; the Culm side writes a placeholder address and the spec swaps it). Children of a `flex flex-col items-start gap-4 p-6` column: 1 to 3 an image avatar at default, sm and lg; 4 to 6 a fallback ("CN"); 7 to 9 a fallback with an `AvatarBadge`; 10 to 12 an image with an `AvatarBadge`; 13 to 15 an `AvatarGroup` of three fallbacks and an `AvatarGroupCount` "+3" at default, lg and sm. The `[&>svg]` rules of the badge and the count (an icon inside) are not drawn: the inventory row lists a badge and a group. The block is `shadcn.avatar` (looks `image`, `fallback`; settings `size`, `badge`, `initials`, `src`, `alt`) and `shadcn.avatar-group`; measured 0 px over in all 90 cells (15 compositions x 6). The initials sit in their own `AvatarFallback` node inside the clipped circle: straight on a clipped, rounded fill they are 17 to 102 px over (antialiasing of text on a clipped fill), so the node keeps shadcn's structure. Avatars 1 to 12 are edited from shadcn's markup (the badge whole: see "avatar badge" under the notes): an inner `flex size-full overflow-hidden rounded-full` span holds the picture or fallback, the badge is a sibling of it.
- `table.html`: `apps/v4/registry/new-york-v4/ui/table.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/table.tsx`): the class strings of `Table` (its container and the table), `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell` and `TableCaption`, verbatim (`cn()` drops nothing: no `className` is passed except the demo's `w-[100px]` on the first head, `text-right` on the last head and cell of a row and `font-medium` on the first cell of a row), with the first three invoices of `apps/v4/registry/new-york-v4/examples/table-demo.tsx`. Children of a `flex flex-col items-start gap-4 p-6` column: 1 a header and three rows; 2 the same with a caption and a footer (Total, `colSpan` 3, and $750.00); 3 the first with its second row `data-state="selected"`. The gate hovers the middle of each table, which is its second row (the first body row). The block is `shadcn.table` (looks `simple`, `full`; settings `header`, `scroll`, `selected`): 0 px over in all 36 cells (3 compositions x 3 widths x 2 schemes x rest and hover). Core's table is one tbody with no thead, tfoot or caption, so the footer is a last row (`bg-muted/50`, `font-medium`, a top line, a cell of `span` 3) and the caption a text under the table in the same column (`mt-4`, centred as a `caption` is); both are 0 px over. A table cell takes its 40 px from `height` (min-height does nothing on a cell). The last body row has no bottom line (`[&_tr:last-child]:border-0`): core cannot select a last row, so a row added later needs its own line, and the guide does not promise one.
- `empty.html`: `apps/v4/registry/new-york-v4/ui/empty.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/empty.tsx`): the class strings of `Empty`, `EmptyHeader`, `EmptyMedia` (its `cva` base and both variants, as `cn()` leaves them), `EmptyTitle`, `EmptyDescription` and `EmptyContent`, verbatim (no `className` is passed, so `border-dashed` sets a style and no width and nothing is drawn). The icon is the svg Culm draws for the icon `mail` (24 x 24 viewBox, width and height `1em`): in the default media at `size-6` (that variant sets no size of its own), in the icon media sized by `[&_svg:not([class*='size-'])]:size-6`. The action is `button.html`'s default variant as a `<button>`. Children of a `flex flex-col gap-4 p-6` column: 1 the default media with the action; 2 the icon media with the action; 3 the icon media without it. The block is `shadcn.empty` (looks `default`, `icon`; settings `title`, `description`, `icon`, `actionLabel`, `actionLink`, `showAction`): 0 px over in all 18 cells (3 compositions x 3 widths x 2 schemes). The action is a clone of `shadcn.button`'s default (R6). One gap, `empty-md-breakpoint`.
- `item.html`: `apps/v4/registry/new-york-v4/ui/item.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/item.tsx`): the class strings of `Item` (the `cva` base, the three variants and the two sizes), `ItemMedia` (base and three variants), `ItemContent`, `ItemTitle`, `ItemDescription` and `ItemActions`, as `cn()` (tailwind-merge) leaves them: the outline variant's `border-border` replaces the base `border-transparent` (left in, the two rules tie and the outline is not drawn: 2,600 px over at 1280 px). No `className` is passed. The icon is the svg Culm draws for the icon `mail` (width and height `1em`): `size-5` in the default media (that variant sets no size), `[&_svg:not([class*='size-'])]:size-4` in the icon media. The picture is `aspect-ratio.html`'s 400 x 200 data URI, `object-cover` in a 40 px square. The action is `button.html`'s default as a `<button>` (R6). The media's `group-has-[[data-slot=item-description]]/item:translate-y-0.5 ...:self-start` is drawn always (every Culm item has a description). Children of a `flex flex-col gap-4 p-6` column: 1 default variant; 2 outline; 3 muted (size default, icon media); 4 outline at size sm; 5 outline with the default media; 6 outline with the image media; 7 the link form (`asChild` on an `a`, outline, no action). The block is `shadcn.item` (looks `default`, `icon`, `image`; settings `variant`, `size`, `title`, `description`, `icon`, `src`, `alt`, `actionLabel`, `actionLink`, `showAction`, `linked`, `linkTo`, `linkLabel`): children 1 to 6 are 0 px over in all 36 cells (6 compositions x 3 widths x 2 schemes), the link form is 0 px over at rest and hovered (12 cells) and has a gap on focus-visible (`item-link-focus`). Round 0 added the rest of item.tsx's script-free exports, all 0 px over in 6 cells each: `ItemHeader` and `ItemFooter` (`flex basis-full items-center justify-between gap-2`: hidden rows, `slot.basis` 100% inside the wrapping item; settings `showHeader`, `showFooter`, `headerStart`, `headerEnd`, `footerStart`, `footerEnd`) and an item without a description (setting `descriptionShown` hide: the media loses its 2 px move and its `self-start`, which `group-has-[[data-slot=item-description]]` gives only with a description), both in `item-parts.html` (children: 1 outline with header and footer, 2 outline without a description and without an action; with the 48 px button the media's 2 px and self-start cancel out and nothing would show, so the sensitivity test uses no action), and `ItemGroup` (`flex flex-col`) with `ItemSeparator` (the `Separator` with `my-0`) as the companion block `shadcn.item-group` (looks `default`, `separated`; settings `variant`, `size` for the three items; ids i1, i2, i3, sep1, sep2), in `item-group.html` (children: 1 three items, 2 the same with a separator between each two). An Item's own `ItemSeparator`/`ItemGroup` have no script, so none is left out; the avatar's load-error swap stays as the inventory's design draws it (the image or the fallback, from settings).
- `typography.html`, `typography-body.html`, `typography-text.html`, `typography-run.html`: the class strings of the 14 `apps/v4/registry/new-york-v4/examples/typography-*.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/examples/typography-<name>.tsx`; the docs page `typography.mdx` holds only previews), verbatim, each as the child of a plain `div` (the element an example sits in, so a paragraph is the first child, as in the docs preview): h1, h2, h3, h4 (`typography.html`), p, blockquote, list, inline code (`typography-body.html`), lead, large, small, muted, table and a second paragraph after a first (`typography-text.html`), and the inline code inside the words of a paragraph (`typography-run.html`). Split in four files because the gate refuses a clip outside the 900 px viewport and the pages are tall at 390 px. `typography-demo.tsx` is the same parts in one article (with `mt-10` on h2, `mt-8` on h3 and the margin collapsing of block flow): not a part, not built. The block is `shadcn.typography` (looks h1, h2, h3, h4, p, blockquote, list, code, p-with-code, lead, large, small, muted, table; settings `text`, `spaced`): every look, `p-with-code` included, is 0 px over in all 6 cells (3 widths x 2 schemes). Each look is a box (the `div` of the example) with the element in it. Core has no `blockquote` or `small` element (`document/kinds.ts`: a text's `level` is h1 to h6, p, span or code, and `code` is a block `pre`): the blockquote is a `p` and small a `span` carrying shadcn's classes; the screen reader hears a paragraph, not a quotation (not a pixel gap, as FieldSet and FieldLegend). The list: core's `marker: 'disc'` draws a `::before` glyph (U+2022 scaled 1.45, `compile/stylesRules.ts` `markerRules`) and `list-style: none` on the list (`stylesRules.ts`), a node has no `list-style` decl; measured with it the list is 96 px over at every width (the glyph sits 1 px right and 1.5 px lower than the browser's disc). Closest exact form, shipped: no `marker` and a 5 px circle box per item, absolutely placed 17 px left of the text (0 px over). `[&>li]:mt-2` on the first item collapses into the list's `my-6` in block flow and core's list is a flex column that does not collapse (194,064 px over at 1280 px with the 8 px on every item, 0 with it on the last two). Inline code in a paragraph (`p-with-code`): a text run's style has no `padding` (`document/types.ts` `Run.style`), and as a run the code is 3,956 and 3,940 px over (light, dark) at 1280 and 834 px and 3,825 and 3,811 at 390 px (the words after it sit 9.6 px early); a row of three spans with the padding on the middle one is 0 over at 1280 and 834 px and 32,214 over at 390 px (flex items wrap apart); three `span` texts in a box (inline, the padding on the middle one, the paragraph's 28 px line on the box) is 0 over in every cell and is shipped, so there is no gap. `scroll-m-20`, `transition-colors` (h2, demo only) and `first:mt-0` (h2 has no margin to take off) draw nothing; `[&:not(:first-child)]:mt-6` (p) is the `spaced` setting (a margin on the box).
- `bubble.html`, `bubble-link.html`, `bubble-reactions.html`, `bubble-group.html`: `apps/v4/registry/new-york-v4/ui/bubble.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/bubble.tsx`) and the compositions of `apps/v4/examples/radix/bubble-{variants,link-button,reactions,group-demo}.tsx` (the example files are not part of the class strings: they give the arrangements), the class strings of BubbleGroup, Bubble (the `cva` base and each variant string), BubbleContent and BubbleReactions (base, side and align) verbatim, `cn()` dropping nothing. `bubble.html`: the seven variants at align start, then default, outline and ghost at align end, each a BubbleGroup holding a Bubble holding a content `div`; `bubble-link.html`: the same variants with the content as an `a` (`asChild`), align start and one default at align end; `bubble-reactions.html`: reactions at top start, top end, bottom start, bottom end and bottom end on an end bubble, each in a `py-6` div so the overhang is inside the clip (the reactions are `translate-y-3/4`); `bubble-group.html`: a BubbleGroup of three end-aligned bubbles, the last with one reaction at the start, and a destructive bubble whose reactions hold shadcn's ghost xs `Button` (the button's class strings are `button.tsx`'s base, ghost and xs). The block is `shadcn.bubble` (looks default, link, group, confirm; settings text, linkLabel, link, variant, align, reactions, reaction, reaction2, moreReactions, side, reactionAlign, actionLabel, actionLink). Every cell is 0 px over (3 widths x 2 schemes, rest, hover and focus-visible on the link) except the destructive link's dark hover (gap dark-after-state below). The three markdown, collapsible, popover and tooltip demos are not built: they need a markdown renderer, a disclosure, a popover and a tooltip around the bubble, none of which is the bubble.
- `message.html`, `message-more.html`: `apps/v4/registry/new-york-v4/ui/message.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/message.tsx`), the class strings of MessageGroup, Message, MessageAvatar, MessageContent, MessageHeader and MessageFooter verbatim, with `avatar.tsx`'s Avatar and settled AvatarFallback, `bubble.tsx`'s bubbles (muted, default, ghost) and `button.tsx`'s ghost variant at `size-9` (the `actions` look's footer buttons hold core's copy icon and lucide's thumbs-up and thumbs-down as shapes, below). Arrangements from the docs examples message-avatar, message-header-footer, message-group, message-demo and message-actions (the examples hold images, so the avatar is the fallback; the footer of three icons is the example's Copy, Like and Dislike: Copy is core's icon, the thumbs lucide's thumbs-up and thumbs-down as shapes since core's icon table lacks them). `message.html` (5): start with an avatar, end with an avatar, an avatar with a BubbleGroup of two, start with a header, end with a footer; `message-more.html` (5): avatar and footer (the avatar lifted by `-translate-y-8`), end with an avatar and a footer, a MessageGroup of two, a header, a ghost bubble and a footer (the edges lose their `px-3`), a footer of three icon buttons (copy, thumbs-up, thumbs-down). Two pages because the gate throws for a clip outside the 900 px viewport and at 390 px ten messages are taller. The block is `shadcn.message` (looks default, bubbles, header-footer, actions, group). Every cell is 0 px over (3 widths x 2 schemes, rest) except the footer of three icons (`message-more.html` child 5), which is 18 px over (gap message-icon-shape).
- `attachment.html`, `attachment-sizes.html`, `attachment-vertical.html`, `attachment-group.html`, `attachment-trigger.html`, `attachment-utilities.css`: `apps/v4/registry/new-york-v4/ui/attachment.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/attachment.tsx`), the class strings of Attachment (the `cva` base, the three sizes and two orientations), AttachmentMedia (base and the two variants), AttachmentContent, AttachmentTitle, AttachmentDescription, AttachmentActions, AttachmentTrigger and AttachmentGroup verbatim, with `button.tsx`'s ghost variant at `size-6` for each AttachmentAction and `spinner.tsx`'s. `cn()` (tailwind-merge) drops the base's `w-fit` where an example passes `w-full` or `w-64` and the base's `rounded-xl` at size xs, which `rounded-lg` replaces; the generator does the same. `attachment-utilities.css` is `packages/shadcn/src/tailwind.css` of the shadcn repo at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/packages/shadcn/src/tailwind.css`) from the scroll-fade block to the end: the `scroll-fade-x` and `shimmer` utilities, verbatim; `scrollbar-none` is built into Tailwind 4.3.5. The icons are the svgs Culm draws (lucide shapes: clock, file, alert-circle, check, x, copy), because core's icon table lacks the docs examples' file-text, file-warning, file-code, file-search and refresh-cw. `attachment.html` (5): idle, uploading, processing, error (with a copy and a remove action), done, each `w-full`; `attachment-sizes.html` (9): default, sm, xs without a description, xs with an action, default `w-fit` with an action, image media done, image media uploading (opacity 0.6), sm uploading, xs uploading; `attachment-vertical.html` (8, in a wrapping row): image, image with an action, file icon, error, uploading (the spinner at `size-6`), sm image, xs icon, processing; `attachment-group.html` (2): a group of three `w-64` cards and a group of five vertical pictures; `attachment-trigger.html` (6): a horizontal card, a vertical picture, sm, xs, idle and error, each with a trigger, shot at rest, hover and focus-visible on the trigger. The gate shoots with `pause: 0` (the shimmer and the spinner at t=0), the group page without `pause` (pausing sets `currentTime` on the scroll-timeline mask animation, which throws). The blocks are `shadcn.attachment` (looks default, image; the card stands in a column of its own, so a box and a grid take it) and `shadcn.attachment-group` (looks group, gallery; one setting, `src`: a setting of a single card would write the row, so the group is its own block, as `shadcn.item-group` is beside `shadcn.item`). Over the gate: only what the Gaps list names (attachment-group-scroll, attachment-focus-ring); every other cell is 0 to 2 px over, and the gallery 9 (at 1280 and 834 px).
- `button-group.html`: `apps/v4/registry/new-york-v4/ui/button-group.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/button-group.tsx`): the class strings of `ButtonGroup` (the `cva` base and the two orientation strings), `ButtonGroupSeparator` (the Separator's string and its own, as `cn()` leaves them: `bg-input` replaces `bg-border`, `data-[orientation=vertical]:h-auto` replaces `h-full`) and `ButtonGroupText`, verbatim, with `button.html`'s outline, secondary and default buttons (no `className` is passed). The group has `role="group"` and the separator `role="none"` (Radix `decorative`). Children of the usual `flex flex-col items-start gap-4 p-6` column: 1 horizontal, three outline buttons; 2 vertical, the same; 3 horizontal, two secondary buttons with a separator; 4 vertical, the same; 5 horizontal, a `ButtonGroupText` then an outline button; 6 vertical, the same; 7 horizontal, three default buttons. Hover and focus-visible are gated on each button (first, middle, last) with no outline removed (`outline-none` on the button); the whole group is gated at rest. Every rest cell and every hover and focus-visible cell is exact (0 px over) except the dark hover of an outline button (dark-after-state, below).
- `breadcrumb.html`: `apps/v4/registry/new-york-v4/ui/breadcrumb.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/breadcrumb.tsx`): the class strings of `Breadcrumb` (nav), `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator` and `BreadcrumbEllipsis`, verbatim (`cn()` drops nothing: no `className` is passed). The chevron is the svg Culm draws for the icon `chevron-right` (lucide, `width` and `height` 1em) and the dots the svg of lucide's more-horizontal, both sized by the classes (`[&>svg]:size-3.5`, `size-4`). Children of a `flex flex-col gap-4 p-6` column: 1 Home / Components / the page; 2 Home / an ellipsis / Components / the page; 3 the first with long labels, which wrap on a phone. The gate runs rest on each trail and hover and focus-visible on each link, at 1280, 834 and 390 px, light and dark, with the focus cells under one colour scheme (link-focus-dark): 0 px over in every rest cell (3 trails x 6) and every hover and focus cell (4 links x 12). Culm's trail is a `nav` row holding a `list` (core's `ul`, marker none) of `row` items (core writes a row in a list as `li`); a link is a `button` (an `<a>`) in `muted-foreground` that turns `foreground` on hover; the page is a `text` with `current` (aria-current, and `underline: false` since core underlines `[aria-current=page]`) at weight 400; the separator is a 14 px `chevron-right` icon in its own item; the ellipsis a 36 px square row holding a `shape` of three circles of radius 1, stroke 2, 16 px. Not drawn: `aria-label="breadcrumb"` on the nav (core has no `aria-label`; its `as: breadcrumb` names the nav "Breadcrumb" in the page's language but draws a "/" between items, not shadcn's chevron: tried, the slashes and 8 px of gap differ), `role="link" aria-disabled` on the page, `role="presentation" aria-hidden` on a separator item (an icon with no link is a decorative span, and the item is an `li` core cannot mark presentational), the `sr-only` "More" of the ellipsis (a shape's `label` is its name), and an `ol`: core's list is a `ul`.
- `pagination.html`: `apps/v4/registry/new-york-v4/ui/pagination.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/pagination.tsx`): the class strings of `Pagination` (nav), `PaginationContent` (ul), `PaginationItem` (li), `PaginationLink`, `PaginationPrevious`, `PaginationNext` and `PaginationEllipsis`. A link is `buttonVariants({ variant: isActive ? 'outline' : 'ghost', size: 'icon' })`: `button.html`'s ghost and outline strings with the size string `size-9`. Previous and Next are size `default` with `className` `gap-1 px-2.5 sm:pl-2.5` (`sm:pr-2.5`): as `cn()` (tailwind-merge) leaves them `gap-2` and `px-4` are dropped and `h-9 py-2 has-[>svg]:px-3` stay; the `has-[>svg]:px-3` (specificity of `:has`) outranks `px-2.5` and `sm:pl-2.5`, so the padding is 12 px each side (measured: Previous 101 px wide at 1280, 40 px at 390; Next 74.7 px). The chevrons and the dots are the svgs Culm draws for the icons `chevron-left`, `chevron-right` and the three-dot ellipsis (`width` and `height` 1em; `size-4` makes them 16 px). Children of a `flex flex-col gap-4 p-6` column: 1 Previous, 1, 2 (active), 3, an ellipsis, Next; 2 the numbers 1, 2 (active), 3. The gate runs rest on each nav and rest-hover-focus on each link (Previous, a ghost number, the active number, Next, and the first number of the numbers look) at 1280, 834 and 390 px, light and dark, with no outline removed (outline-none): every rest cell of the navs is within the gate (2 x 6; the default look's nav is 4 px over at 1280 and 834 px, its two Previous and Next chevrons 2 px each) and every rest, hover and focus-visible cell of the five links (5 links x 18) is within it except the dark hover (dark-after-state, below) and, on Previous and Next only, the light hover at 1280 and 834 px (pagination-chevron-hover, below). Previous and Next are shot with the button that is `display: none` removed from the page (`visibleOnly` in the spec, which also drops the page's script policy so its one line runs).
- `accordion.html`: `apps/v4/registry/new-york-v4/ui/accordion.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/accordion.tsx`): the class strings of `AccordionItem` (`border-b last:border-b-0`), `AccordionTrigger` (the `button` string verbatim and the lucide `ChevronDown` it holds: `pointer-events-none size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-200`, rotated by `[&[data-state=open]>svg]:rotate-180`) and `AccordionContent` (`overflow-hidden text-sm` over `pt-0 pb-4`), in the markup Radix renders (R7, ruling accepted by the owner: the open look is set entirely by these class strings, so an open item is this static markup with `data-state="open"` and no `hidden`; a closed item's content has `hidden`). The `animate-accordion-up`, `animate-accordion-down` and `animate-in` classes come from `tw-animate-css` and the accordion keyframes, none of which `theme.css` defines: they draw nothing here, which is the end state ("Not copied" above). Children of a `flex flex-col gap-4 p-6` column: 1 three closed items; 2 the second item open (single mode); 3 the first and third open (multiple mode). The block is `shadcn.accordion` (look `faq`; settings `question1..3`, `answer1..3`, `group`). Single mode is the shared `name` of native `<details>`; multiple mode is an empty group. On the Culm page an open item is a real click on its summary (`gate`'s `click` option); the gate's `focus` option tabs to the trigger (the button on the reference page, the summary on the Culm page: both 52 px tall). Every cell of the three compositions and of the six items is 0 px over (rest, hover and focus-visible, light and dark, 1280, 834 and 390 px; the second composition's open item is the block's `open` setting, 2, not a click) for one-line questions; the gate waits 400 ms, so it sees the end states only, not the ring's fade or the chevron's curve (gap accordion-trigger-motion), and a question of two or more lines is over it (gaps accordion-chevron-align, accordion-trigger-gap). The answer slides open and closed (M2, core beta10 952ca886, `compile/opening.ts:68-72`): the item's transition says `opening: true`, 200 ms, ease `out`, as `animate-accordion-down` and `animate-accordion-up` are 200 ms ease-out. The reference never plays them (`theme.css` has no keyframes), so the gate cannot see the slide: `opening.spec.ts` measures the item's box part-way through opening and closing, and at once under reduced motion. The slide takes the transition's one `ms`, so the item's own `transition-all` is 200 ms where shadcn's trigger says `transition-all` at Tailwind's 150 ms; the item's transition no longer reaches anything the trigger shows (the summary takes no `transition` of its own, gap accordion-trigger-motion), and the chevron's is `markerMs`, 200 ms, as shadcn's is. Core now writes `display: flow-root` on the details' content, and `overflow: clip` on it only while it is closed or sliding (952ca886: an open item at rest is `overflow: visible`): no gate cell moved. The gate waits 400 ms after its clicks, because the clip's box is read right after them and an item that slides is still moving.
- `collapsible.html`: `apps/v4/registry/new-york-v4/ui/collapsible.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/collapsible.tsx`): `Collapsible`, `CollapsibleTrigger` and `CollapsibleContent` are Radix's with a `data-slot` and no class string, so the classes are the docs demo's (`apps/v4/registry/new-york-v4/examples/collapsible-demo.tsx` at the commit, fetched the same way): the root `flex w-[350px] flex-col gap-2` (`w-full max-w-[350px]` here so a phone does not scroll sideways), the header `flex items-center justify-between gap-4 px-4` with the h4 `text-sm font-semibold` and the trigger, a ghost icon `Button` with className `size-8` (button.html's strings as cn() leaves them: `size-9` is replaced by `size-8`) around lucide `ChevronsUpDown` and an sr-only "Toggle", an item that is always shown, the content `flex flex-col gap-2`, and each item `rounded-md border px-4 py-2 font-mono text-sm`. R7: an open collapsible is the markup with `data-state="open"` and no `hidden`. Children of a `flex flex-col gap-4 p-6` column: 1 closed; 2 open. The block is `shadcn.collapsible` (version 2; looks `default` and `still`; settings `title`, `first`, `item1`, `item2`). The gate runs rest on the whole of both (`click` opens the second on the Culm page with a real click on its button) and rest, hover and focus-visible on the trigger button of both (`exact-collapsible.spec.ts`) at 1280, 834 and 390 px, light and dark: every cell is 3 px over (the chevrons' anti-aliasing) except the hover cells, which are the gaps `collapsible-chevron-hover` (40 px light) and `dark-after-state` (972 px dark); no outline is removed for the focus-visible cells (gap `outline-none`).
- `dialog.html`, `dialog-open.html`: `apps/v4/registry/new-york-v4/ui/dialog.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/dialog.tsx`): the class strings of `DialogOverlay`, `DialogContent` (with its close button and the lucide `XIcon`), `DialogHeader`, `DialogTitle`, `DialogDescription` and `DialogFooter` verbatim, as Radix renders them in a portal after the page, and the footer's Cancel (the outline string of `button.html`) and Save changes (the default one) from the docs demo (`apps/v4/registry/new-york-v4/examples/dialog-demo.tsx`: "Edit profile"). The close button has no `data-state` in Radix, so the `data-[state=open]:bg-accent` classes of its string never apply. R7 (owner-accepted): the open reference is static markup with `data-state="open"`, the overlay and the content after the page; `animate-in`, `fade-in-0` and `zoom-in-95` come from `tw-animate-css`, which `theme.css` does not define, so they draw nothing here (the end state); on the Culm side open is a real click on the trigger. Children of a `flex flex-col items-start gap-4 p-6` column (the trigger is an inline button, as in the demo): `dialog.html` the closed trigger, `dialog-open.html` the trigger, the overlay and the content. The block is `shadcn.dialog` (look `default`; settings `label`, `title`, `description`, `cancelLabel`, `saveLabel`, `showClose`, `footerClose`, `footerCloseLabel`). `DialogContent`'s `showCloseButton` (the X, true at first) is `showClose`, shown at first; `DialogFooter`'s (false at first: `<DialogPrimitive.Close asChild><Button variant="outline">Close</Button>` after the footer's children) is `footerClose`, hidden at first, the outline button with its own tap-target allow (part `dismiss`) and, on a phone, the first of three (`flex-col-reverse`: Close, Save changes, Cancel). Two more pages: `dialog-footer-close-open.html` (the footer's Close button) and `dialog-no-x-open.html` (no X): the content, the footer, Cancel and Save changes at rest on the first, the content, header and footer on the second (0 px over everywhere), and the Close button on the first (dark hover 2,362, 2,362 and 10,884: dark-after-state; the focus outline that put the focus-visible cells over went with the focus-outline change of 2026-12-27). The gate shoots the content, the header, the title, the description, the footer, Cancel and Save changes at rest (open), the close X at rest, hover and focus-visible (open), and the trigger at rest, hover and focus-visible (closed), at 1280, 834 and 390 px, light and dark. Every rest cell is exact (0 px over); the gaps are dark-after-state (the trigger) and dialog-sm-breakpoint. The dialog IS the content (task M3, core beta10 952ca886): the block's `<dialog>` is the panel, not a full-screen layer holding an overlay node and a content node. shadcn's overlay is a `div` with `bg-black/50` that fades; the kit's is the browser's own `::backdrop`, which core's `backdrop: '#00000080'` paints (shadcn's `bg-black/50`, exactly, over the whole screen) and fades with the dialog's timing (`compile/opening.ts:79-90`, `backdropRules` at 952ca886); `getComputedStyle(dialog, '::backdrop').backgroundColor` reads `rgba(0, 0, 0, 0.5)` (`exact-dialog.spec.ts`; `OVERLAY` is `#00000080`). The 18 px bands, the `#00000071` compensation (`0.9 x (1 - 113/255) = 0.501` under the browser's 10% dim) and the "other design" figures of task 10 (828 px over with the layer's own fill, 8,171 and 7,089 with `#00000080` over the browser's dim) are gone with the overlay node: the corner probe is 0 px over in every cell. The panel is centred by the browser (`inset: 0; margin: auto`), which draws shadcn's fixed 50% and half-size lift to the pixel at 1280, 834 and 390 px, and in a viewport shorter than the dialog (390 x 300, 1280 x 300) too; a `top: 50%` with the browser's own `bottom: 0` pushed a dialog taller than half the screen up (62 px at 390 x 300, the over-constrained box is end-aligned), so the panel has no `inset`, `move` or `margin`. `maxHeight: 2000px` replaces the browser's `max-height: calc(100% - 6px - 2em)` (shadcn's content has no max height and core has no `none`: `style/decl.ts` sizes are fit, fill or a number; without it the demo's body is 12 px short in a viewport 20 px taller than shadcn's content, `exact-dialog.spec.ts`; content taller than 2,000 px is squeezed, where shadcn's has no limit), and `overflow: visible` replaces the browser's `auto` on a modal dialog, which put the alert dialog's media square 11 px off in light (the media cells without it: 11 px over at 1280, 834 and 390 px, measured). The width is the browser's own `max-width: calc(100% - 6px - 2em)` at the panel's 13 px font size, shadcn's `calc(100% - 2rem)` (gap dialog-width-font-size).
- `alert-dialog.html`, `alert-dialog-open.html`: `apps/v4/registry/new-york-v4/ui/alert-dialog.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/alert-dialog.tsx`): the class strings of `AlertDialogOverlay`, `AlertDialogContent` (size `default`, with its `group/alert-dialog-content`), `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription` and `AlertDialogFooter` verbatim, as Radix renders them in a portal after the page, with `role="alertdialog"`; `AlertDialogAction` and `AlertDialogCancel` are `Button asChild` (`button.html`'s default and outline strings, the `className` empty). The docs demo's content (`apps/v4/registry/new-york-v4/examples/alert-dialog-demo.tsx`): trigger "Show Dialog" (outline), "Are you absolutely sure?", the description, Cancel and Continue. An alert dialog has no Close button. R7 (owner-accepted): the open reference is static markup with `data-state="open"`; the tw-animate-css classes draw nothing (the end state); on the Culm side open is a real click on the trigger. Children of a `flex flex-col items-start gap-4 p-6` column: `alert-dialog.html` the closed trigger, `alert-dialog-open.html` the trigger, the overlay and the content. The block is `shadcn.alert-dialog` (look `default`; settings `label`, `title`, `description`, `cancelLabel`, `actionLabel`, `actionLink`, `size`, `media`, `icon`): the dialog's panel (`blocks/dialog.ts`, `layer`: the dialog is the content, core's backdrop, no `closedBy`) with the alert dialog's header (`gap-1.5`, a 28 px title line) and footer. Cancel is the exact outline button and Continue the exact default button (R6: `styleOf`, cloned; unit tests compare them with `shadcn.button`), each with a tap-target allow by part name. The gate shoots the content, the header, the description and the footer at rest, Cancel and Continue at rest, hover and focus-visible (open), and the trigger at rest, hover and focus-visible (closed), at 1280, 834 and 390 px, light and dark: every rest and hover cell is exact except the gaps dark-after-state (the outline buttons' dark hover) and alert-dialog-sm-breakpoint. The title alone is not shot: shadcn's header is a grid with `place-items-start` from 640 px, so its title is as wide as its text and Culm's is a block, and the clips differ; the header holds it and is exact. Size `sm`, the media and the footer's close button (Task 10 fix round 1): `AlertDialogContent`'s `size` prop is the setting `size` (default or sm: `data-[size=sm]:max-w-xs`, the header `place-items-center text-center` at every width, the footer `group-data-[size=sm]/alert-dialog-content:grid grid-cols-2`) and `AlertDialogMedia` (`mb-2 inline-flex size-16 items-center justify-center rounded-md bg-muted`, its svg `size-8`; beside the title from 640 px in size default, `row-span-2`, `gap-x-6`, the title `col-start-2`) is the settings `media` (hidden at first) and `icon` (the lucide bell at first). Three more pages: `alert-dialog-sm-open.html` (size sm), `alert-dialog-media-open.html` (size default with the media) and `alert-dialog-sm-media-open.html` (both), each the open page with the markup of the prop's class strings; the gate shoots the content, header, description and footer at rest on each, the media on the two that have it, and Cancel and Continue of size sm (rest, hover, focus-visible), at 1280, 834 and 390 px, light and dark: every rest cell is 0 px over, and Cancel's dark hover is the dark-after-state gap (4,473 px at each width) as the default size's is. The footer of size sm is a row of two buttons that `grow` (`flex: 1 1 0%`, one column each, as `grid-cols-2`'s `1fr` are), and the default button takes 1 px more padding a side there: `flex: 1 1 0%` shares the width left after each item's padding and border, the outline button has a 1 px border on each side that the default button has not, and without the pixel the two columns are 132 and 130 px wide for 131 and 131 (845 px over in light, 808 in dark, at every width, `exact-alert-dialog.spec.ts`); its text, centred, does not move. shadcn's `AlertDialog` has no `showCloseButton` at this commit (it is `DialogFooter`'s, in `dialog.tsx`: the setting `footerClose` of `shadcn.dialog`, below); an alert dialog's Cancel is its footer close button. Radix's AlertDialog closes on Escape and not on a click outside it (its content prevents the outside pointer-down; the Radix docs list only `onEscapeKeyDown` for `AlertDialog.Content`), so the alert dialog sets no `closedBy` and the dialog `'any'`: a modal dialog with no `closedBy` is `closerequest` (HTML standard; measured in Chrome 159 against an explicit `closerequest`, `alert-dialog.spec.ts`: Escape closes, a trusted click on the backdrop does not), no attribute is written, and a browser without `closedBy` behaves the same. A browser without `closedBy` does not close the dialog (`any`) on a click outside; Escape and the buttons still do. Size `sm` is `width: 320px` with `maxWidth: fill`, which lifts the browser's clamp so it is the screen wide below 320 px.
- `alert-dialog-destructive-open.html`: `alert-dialog-open.html` with Continue's class string replaced by `button.html`'s destructive string, verbatim (`bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40`, after `tailwind-merge` as `buttonVariants({ variant: "destructive" })` gives it): the docs' destructive alert dialog. The Culm side is the setting `actionVariant` `destructive`. Exact in the six rest cells of the content, header, footer, Cancel and Continue; Continue in hover and focus-visible is exact but the dark focus ring (dark-after-state, below: 817 px over at 1280 and 834 px, 2,113 at 390 px).
- `alert-dialog-sm-destructive-open.html`, `alert-dialog-sm-outline-open.html`: `alert-dialog-sm-open.html` with Continue's class string replaced by `button.html`'s destructive string, or by Cancel's outline string, verbatim (the settings `size` sm with `actionVariant` destructive or outline). Destructive: the footer, Cancel and Continue are exact in the six rest cells. Outline: over the gate, pinned (gap alert-dialog-sm-variant-padding).
- `dialog-form-open.html`: `dialog-open.html` with the dialog-demo's body between the header and the footer: `<div class="grid gap-4">` of two `<div class="grid gap-3">` rows of a Label (`label.html`'s string) and an Input (`input.html`'s string), "Name" and "Username", the demo's `defaultValue`s "Pedro Duarte" and "@peduarte" as the inputs' `value` (a core field's `value`). The Culm side is `shadcn.dialog` with the setting `fields` `show`, on a `centreMaxWidth` page. A core field's `gap` is the style's own (12 px here, `gap-3`; field-label-gap, closed): the body is measured as rendered. Exact in the six rest cells of the content, header, body, each row and the footer, and in the 18 cells of each control (rest, hover and focus-visible, with the caret removed on both pages).
- `sheet.html`, `sheet-open.html`, `sheet-left-open.html`, `sheet-top-open.html`, `sheet-bottom-open.html`, `sheet-form-open.html`, `sheet-no-x-open.html` (all three styles; made by `gate/build-style-reference.ts`): New York from `apps/v4/registry/new-york-v4/ui/sheet.tsx` at the commit (the class strings of `SheetOverlay`, `SheetContent` for each side, its close button, `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetFooter`) with `examples/sheet-demo.tsx` and `sheet-side.tsx`; Nova and Rhea from `registry/bases/base/ui/sheet.tsx` with `registry/styles/style-<style>.css` (`.cn-sheet-*`) and `registry/bases/base/examples/sheet-example.tsx`. R7: static markup with the open attributes, the end state of the slide; the demo's Name and Username fields are in `sheet-form-open.html`, and `sheet-no-x-open.html` is `showCloseButton={false}`.

## Reference pages of the themes

`reference/shadcn-themes/`: `cells.html` and `<name>.theme.css` x 24, written by `scripts/parity/build-themes.mjs` from shadcn's `registry/themes.ts` and `base-colors.ts` at the pin.

## Reference pages of nova and rhea (the style gate)

Files in `gate/reference/shadcn-nova/` and `gate/reference/shadcn-rhea/` (and `shadcn/` for New York): `sidebar.html`, `sidebar-collapsed.html`, `sidebar-01.html`, `sidebar-01-collapsed.html`, `sidebar-03.html`, `sidebar-03-collapsed.html`, `sidebar-07.html`, `sidebar-07-collapsed.html`, `message-scroller.html` (recipes in `gate/pages-sidebar.ts`; `data-table.html` and `message-scroller.html` are written by `gate/build-style-reference.ts`; New York's theme.css gained the eight `--color-sidebar*` mappings, and `shadcn/sidebar-utilities.css` the `no-scrollbar` utility the pages carry), `button.html`, `card.html`, `kbd.html`, `input.html`, `textarea.html`, `label.html`, `native-select.html`, `field.html`, `accordion.html`, `alert.html`, `aspect-ratio.html`, `avatar.html`, `avatar-group.html`, `badge.html`, `badge-icon.html`, `breadcrumb.html`, `progress.html`, `separator.html`, `skeleton.html`, `spinner.html`, `marker.html`, `table.html`, `field-text.html`, `field-separator.html`, `typography.html`, `typography-body.html`, `typography-text.html`, `typography-run.html` (the typography pages are New York's, copied: no style rewrites the examples), `theme.css` (the text controls' pages have the cells of the New York pages: input 6, textarea 4, native-select 5, field 3; accordion 3 compositions; alert the New York page's 4 cells and a 5th, default with an icon and an AlertAction (Base's `alert-example.tsx`: an absolute div holding a size-xs Button; New York has no AlertAction); progress the New York page's 3 bars and a 4th, Base's labelled form; separator 2, skeleton 3, spinner 2, marker 5 as the New York pages. The separator, spinner and marker class strings carry no style rule, so their pages equal New York's pixels; `cn-progress-root` and `cn-marker-variant-default` have no rule in either style and are generator hooks). They are written, not hand-made: `gate/build-style-reference.ts` (run `SHADCN_SRC=<checkout at c666d3cf> TAILWIND_MERGE_DIR=<dir whose node_modules holds tailwind-merge 3.7.3 and typescript 5.x (5.9.3 was used; the reader refuses any other major)> node --import tsx gate/build-style-reference.ts <nova|rhea> <component>...`). `__tests__/style-reference.spec.ts` regenerates each page and compares it with the committed file when `SHADCN_SRC` is set.

- **Source.** Every class string comes from `apps/v4/registry/bases/base/ui/<component>.tsx` (the site's default flavour is Base). Each `cn-*` name is replaced by the `@apply` list of `registry/styles/style-<style>.css`, and the pieces (cva base, variant, size) are merged by `tailwind-merge` as shadcn's `cn()` merges them. A `cn-*` name with no rule stops the generator unless it is a known hook (`cn-font-heading`, `cn-card-action`, `cn-rtl-flip`, `cn-menu-target`: classes of no style). The generator also builds each page with the Tailwind CLI and stops when a class has no rule.
- **Cells.** The new-york page's cells in its order: `button.html` holds children 1-6 (the variants at size default) and 7-14 (the sizes at variant default); `card.html` holds the card with a footer button and the same with a CardAction. So one spec shape serves every style. The pages carry `data-slot` and `data-size` (nova's `pb-0` hangs on `has-data-[slot=card-footer]`).
- **Not installed.** `tailwind-merge` and a TypeScript with a compiler API are not dependencies of this repo (nothing is installed here, and the TypeScript installed here, 7, has no JavaScript API). The generator takes both from `TAILWIND_MERGE_DIR`, a directory whose `node_modules` (or a parent's) holds `tailwind-merge` and `typescript` 5.x: the spike used `core/packages-private/render-compare` (tailwind-merge **3.7.3**, typescript 5.9.3). The generator checks the version (`TWM_VERSION`) and refuses another: a different release may merge differently. The ui files are read with the compiler API (`readSource`): a part is a JSX element with a `data-slot` (or a `useRender` call with a `state.slot`), its classes are the strings of its `className`. What the reader cannot read it does not guess: a condition inside `cn()`, a cva with no name or with `compoundVariants`, a `data-slot` that is not a string, a part drawn through a `render` prop (Base UI's way to put a Button inside a Close), and two parts with one `data-slot` that differ are problems of that slot, and asking for it throws with the file and the slot. `packages/base/__tests__/reader.spec.ts` reads the 30 Base files the kit draws; three parts are recorded there as unreadable (`dialog-close`, `alert-dialog-cancel`, `pagination-link`, all drawn through `render`). The tests need `SHADCN_SRC` and `TAILWIND_MERGE_DIR`, and skip without them.
- **theme.css** is the new-york theme, verbatim, with the radius scale above `xl` added: `--radius-2xl` = radius x 1.8, `--radius-3xl` x 2.2, `--radius-4xl` x 2.6 (18, 22 and 26 px). The pin holds no `globals.css`. The live site's `rounded-2xl` computes to 18 px and its `rounded-4xl` to 26 px (read on https://ui.shadcn.com/docs/components/base/card, 2026-12-17); `3xl` is the formula only. Colours are the neutral base: the presets `radix-nova` and `radix-rhea` are baseColor neutral, radius default.
- **Font.** Nova names Geist and Rhea Inter. The gate draws both sides in the system stack (core's font list has Inter and no Geist, and a reference page that names a font draws differently on a machine that has it). So text widths are not the live site's. Recorded as gap `style-font` (Gaps).
- **Live check, nova** (computed styles on the live Base pages, 2026-12-17; asserted on the generated pages by `packages/base/__browser__/style-reference.spec.ts`). Button: default 32 px tall, 10 px side padding, 10 px radius, 14 px type, gap 6, border 1; xs 24 / 8 / 8 / 12 / 4; sm 28 / 10 / 8 / 12.8 / 4; lg 36 / 10 / 10 / 14. Card (default size, with a footer): padding-top 16, padding-bottom 0, gap 16, radius 14, no border, ring `0 0 0 1px` foreground/10, 14/20 type; header padding 16 sides, gap 4; title 16 px, weight 500, line 22 px; description 14/20; content padding 16 sides; footer padding 16, border-top 1, fill muted/50, bottom radius 14. Rhea's numbers are the style css's; no live Rhea page was read.
- **Base against Radix.** `build-style-reference.ts --diff button card` builds both flavours: the class strings of every cell are identical for button and card in both styles. The files differ in markup only: Radix's button takes `asChild` and writes `data-variant` and `data-size` on the element (no class of nova or rhea keys on them); the card files are identical.

- **Deliberate differences in Nova and Rhea (not gaps).** Their accordions turn the chevron on open and close where Base swaps a down and an up icon (the turn is on CSS `ease`, as `accordion-trigger-motion` records). Rhea's trigger keeps the browser focus outline where shadcn has `outline-none` and no ring. The Rhea input's invalid focus-visible dark cell is pinned at 13 px: the reference page's own raster of the five-layer box-shadow at the 18 px corner differs from itself in 3 of 24 loads (the Culm page is identical in 24 of 24), with the caret and transitions removed.

- **`.cn-field-title`: the site's reading, not cn()'s (not a gap).** shadcn's site applies the style css as CSS, so `leading-snug` beats `text-sm` and the title line is 1.375 (19.25 px) in Nova and Rhea; a cn() merge (a CLI install) keeps `text-sm`'s 20 px. The generator keeps the site's reading (`siteOrder()` in `build-style-reference.ts`, asserted in `style-reference.spec.ts`).

- **bg-clip-padding: closed (2026-12-19, W3 g1, core 1.36).** The Nova and Rhea button draws shadcn's `border border-transparent bg-clip-padding` with core's `border` and `bgClip: 'padding'`; `exact-button.nova` and `.rhea` are exact in every cell with no pin. The old workaround (an inset fill, a shadow-ring border, the radius less 1) is gone, and with it the 22 px `xs` button and the 2 px narrower full-width button.
- **Reference pages of carousel, toast and sonner** are in `gate/reference/{shadcn,shadcn-nova,shadcn-rhea}/` (W2 n4); the vendored `vendor/sonner-2.0.7.css` is unmodified, with its provenance in its head. shadcn has no New York toast (New York's notice is sonner), so the New York toast is drawn with Nova's numbers on purpose and has no exact spec.

- **Reference pages of attachment, bubble and message in Nova and Rhea** (W3 e3): `attachment`, `attachment-sizes`, `attachment-vertical`, `attachment-trigger`, `attachment-group`, `bubble`, `bubble-link`, `bubble-reactions`, `bubble-group`, `message`, `message-more`: the New York page's markup with the style's classes (gate/restyle.ts, chat-pages.ts), from attachment.tsx, bubble.tsx and message.tsx of the Base source and style-nova.css and style-rhea.css; the 4 extra tokens are `w-full` and `w-64` (restyle.spec.ts). The attachment pages carry `attachment-utilities.css` (the entry's `css`). The attachment's trigger ring is the card's `focusWithin`.

- **Reference pages of the ten screens** (screens lane: login-01 to login-05, signup-01 to signup-05) are in `gate/reference/{shadcn,shadcn-nova,shadcn-rhea}/<name>.html`, written by `gate/pages-screens.ts` (`SCREEN_PAGES`, merged into `PAGES`): the markup of `blocks/<name>/page.tsx` and its component (new-york-v4; `bases/base/blocks/<name>` for Nova and Rhea is the same files but for their imports, the logo's icon placeholder and, in signup-02 only, `className="bg-background"` on its four inputs, which the recipe applies in Nova and Rhea and not in New York), each part's classes from the style's ui component (card, field, label, input, button, separator) and the screen's own classes as the source writes them. The one cell is the whole screen, shot flush with the 1280, 834, 700 and 390 px viewports (`edge`), at rest, then its email, name and password inputs, buttons and links in their states (`exact-<name>*.spec.ts`: `screenSuite` in `exact-style.ts`; a provider with a mark is a link here and a button there, so the spec names the reference's selector: `referenceSelector` in `gate/compare.ts`). The picture is the aspect-ratio specs' stripes (`photo.ts`). `CULM_DUMP=<dir>` keeps each cell's two shots. New York's `field.tsx` has array-valued cva strings: the reader joins them (`reader.spec.ts`).

- **Reference pages of tabs, toggle and toggle-group** (W2 n1) are in `gate/reference/{shadcn,shadcn-nova,shadcn-rhea}/`: New York's from new-york-v4, the others from the Base source. The filled bookmark uses `group-aria-pressed/toggle`, because Base UI's toggle does not set the `data-state` the docs' class reads. New York's toggle-group has no orientation, so its `vertical` look has no reference cell.

- **Reference pages of drawer, menubar and navigation-menu** (W2 n3, reviewed): `drawer`, `drawer-open`, `menubar`, `menubar-open`, `navigation-menu`, `navigation-menu-open` in `gate/reference/{shadcn,shadcn-nova,shadcn-rhea}/`, generated by `build-style-reference.ts`. New York's come from new-york-v4 (Radix; vaul for the drawer). The drawer's Nova page is Radix's (vaul) and Rhea's Base UI's, as the site shows them; the menubar's and navigation menu's Nova and Rhea pages are both Base UI's (the docs show Nova on `base-nova`). The `-open` pages are static markup with the open attributes of the flavour (Radix `data-state="open"`, Base UI `data-popup-open` on a trigger and `data-open` on a popup), the popper wrapper's `translate(x, y)` written by hand. The CLI's default `menuColor` strips `cn-menu-translucent` (`transform-menu.ts` at the pin), so the generator drops that marker (`REMOVED`): Nova's and Rhea's menu content is opaque (`bg-popover`), animated (`animate-in fade-in-0 zoom-in-95 slide-in-from-top-2`, `duration-100`) and highlights its rows with `accent` and its separator with `border` (`border/50` in Rhea). The drawer's chart is the docs demo's recharts BarChart worked out by hand (the pin does not hold recharts). Recorded differences, not gaps: New York's navigation trigger eases its whole fill where shadcn eases colour and shadow only (`transition-[color,box-shadow]`; core's `colour` has no shadow), and New York's menubar fades out on closing where shadcn's closes at once (kept: every other style fades out).

- **Reference pages of button-group, pagination, collapsible, empty, item and item-group in Nova and Rhea** (W3 e2) are generated from `bases/base/ui/<name>.tsx` by `PAGES` (the style's classes through `build-style-reference.ts`); the collapsible's trigger is a ghost icon Button with `size-8`; the item page also draws the image media at size sm, a 92-character title and size xs (cells 8 to 11), and the item-group page a long first title and an xs group (cells 4 and 5). Item size `xs` exists in Nova and Rhea only (`cn-item-size-xs`).
- **Reference pages of form, input-group, field-layout, dialog and alert-dialog in Nova and Rhea** (W3 e1) are generated from `bases/base/ui/<name>.tsx`; the `-open` pages are static open markup (R7). The alert dialog's destructive and outline variants have no page.

- **Tick controls drawn (Wave 2 t1, core 1.5).** `native-appearance` and `checked-attribute` are closed: core draws a tick field's control from its style (`appearance: none`, the `input` edge, a `mark` for the check, dot or thumb, and `checked`, `invalid` and `disabled` layers), and its `props.checked`, `props.disabled` and a radio group's `props.value` start a control checked or disabled. `shadcn.checkbox`, `shadcn.radio-group` and `shadcn.switch` draw shadcn's 16 px box, 16 px circle with its dot, and 32 x 18.4 track with a sliding thumb, in New York, Nova and Rhea; `shadcn.slider` is built on core's range input.

## AI elements (shadcn.ai.*)

shadcn's 21 AI elements have no component file: each docs page (`apps/v4/content/docs/ai-elements/<base>/<name>.mdx` at c666d3cf) names the components it is built from ("built with ...", `npx shadcn add ...`) and a usage snippet, and its previews are demos (`<name>-demo`, `tool-states`, ...) that the pin does not hold (`registry/bases/radix/examples` has `trace-example.tsx` among them, no AI Element demo). All 159 previews of the 21 pages (53 in each of the three bases) name the style `<base>-rhea`: **Rhea is the only style shadcn draws them in.**
The pilot of six (checkpoint, confirmation, suggestion, reasoning, tool, sources) is `shadcn.ai.<name>`, each a composition of kit blocks through their kits (marker, item, button, trace, code-block), so the three styles come from those kits. Reference pages (`shadcn-rhea/ai-<name>.html`) are the live markup of the docs previews, read in a browser (plain Chromium, nothing sent) on 2026-12-19 and 20 from `https://ui.shadcn.com/docs/ai-elements/radix/<name>`: each preview's `innerHTML` from its `[data-slot="preview"]` element, unedited except where the page's head comment says so. A demo that is a script (confirmation, reasoning, tool: a "Send message" or "Replay" button streams a chat) was driven to the state a cell shows (Approve pressed for the settled one; Replay 500 ms in for the thinking row, whose text the capture held cut mid-word, so the finished text stays and the page says so). The utilities the pin has no css for (shimmer, scroll-fade, scrollbar-none) are in `reference/shadcn/attachment-utilities.css`, read the same way from the site's css on 2026-12-19. Specs: `packages/shadcn/__browser__/exact-ai.rhea.spec.ts` (every cell, 1280/834/390, light and dark, rest, hover, focus-visible), `ai-behaviour.spec.ts` (mouse, keyboard, motion part-way); sheets: `.superpowers/sdd/.../ai-sheets/`.
- `ai-checkpoint.html`: the Marker (separator) of `checkpoint-demo`, holding its label and the outline xs Restore button.
- `ai-confirmation.html`: the outline sm Item of `confirmation-demo` after Send message (the asking state).
- `ai-suggestion.html`: the `scroll-fade-x` row of six outline sm buttons of `suggestion-demo`.
- `ai-reasoning.html`: the Trace of `reasoning-demo` (open, "Thought for 5s", no icon), of `reasoning-duration` (closed, a check icon, "Thought", "12s"), and a third cell derived from the first for the running row (`data-status="running"`, "Thinking"); each in a `text-sm` wrapper, as the demo's own container is.
- `ai-tool.html`: five rows, each one child of a Trace of `tool-demo` or `tool-states` wrapped in that Trace's opening tag: ran (closed), failed (closed), running, denied and failed (open, over a small code block).
- `ai-sources.html`: the Trace of `sources-demo`, open, three links.
- `ai-plan.html`, `ai-task.html`, `ai-queue.html`, `ai-chain-of-thought.html`, `ai-terminal.html`, `ai-stack-trace.html` (2026-12-20, the same way): the Trace of each preview (the message around it left out), at the state the demo loads in and, where rows are closed, with every row open (a second pass of clicks opened the rows inside rows). `plan-demo`, `plan-description`, `task-demo`, `queue-demo`, `queue-descriptions`, `chain-of-thought-demo`, `terminal-demo`, `terminal-error`, `stack-trace-demo`, `stack-trace-frames`. The raw captures (the whole preview `innerHTML`, as read) are in the SDD folder `ai-captures/`.
- `ai-file-tree.html` (2026-12-20, the same way, from `ai-captures/ai2o-file-tree.json`): cell 1 is the docs preview's tree as it loads (app and components open, ui open inside it, `button.tsx` marked `bg-accent text-accent-foreground`), unedited except that the demo's `max-w-xs py-6` wrapper is replaced by a `w-full text-sm` one and the radix ids and the inline transition style are dropped; cell 2 is made from it by closing the two top folders (not a capture: a closed Radix folder is its trigger alone). Every row is shadcn's ghost sm Button (`w-full justify-start font-normal`).
- `ai-context.html`, `ai-context-merged.html`, `ai-inline-citation.html` (2026-12-20, `ai-captures`-style capture in one browser session: `[data-slot="preview"]` of each docs page, then the pointer moved onto the trigger and `[data-slot="hover-card-content"]` read): the trigger (context: an outline sm Button "8% context"; inline-citation: a secondary xs Button "nextjs.org", the first of the demo's chips) and the card its hover opens, `outerHTML` unedited except that Radix's popper wrapper is an absolute box `mt-1` under the trigger as `hover-card.html` has it and the inline custom properties are dropped; the wrapper of each cell is `relative w-fit` (`relative flex w-fit` on the citation page: the 24 px chip would otherwise add the line box's 2 px). The context card also holds the demo's breakdown (Input 8.4k, Output 1.3k, Reasoning 980). `ai-context-merged.html` is the proof page: every `<!-- -->` removed (React splits `{percent}% context` into two text nodes). Specs: `exact-ai-context.rhea.spec.ts`, `exact-ai-inline-citation.rhea.spec.ts` (the card is reached by a click on the trigger).
- `ai-test-results.html` (2026-12-20, the same way, from `ai-captures/round3/test-results.json`): the Trace of the demo's thread (a run, `payment.test.ts` open over its failing test) and of the second preview (8 tests), as they load, each in a `text-sm` wrapper; the thread around the first and the demo's Replay button are left out. The opened state (every row, read by clicking every closed row) is in `ai-captures/round3/` of the SDD (`test-results-open.json`). `ai-test-results-merged.html`: a proof fixture (`<!-- -->` removed).
- `ai-stack-trace-merged.html`: `ai-stack-trace.html` with every `<!-- -->` removed, so a title is one text node as the kit's is (proof fixture of `exact-ai-proofs.rhea.spec.ts`).
- `ai-subagent.html` (2026-12-20, the same way): the Trace of the three previews (the demo's thread, with its three tool calls closed as loaded and again with every call open; `subagent-running`; `subagent-details`), each in a `text-sm` wrapper; `max-w-sm` is taken off the Trace of the last two (the cell is the column's width). `ai-subagent-merged.html`: a proof fixture (`<!-- -->` removed).
- `ai-model-selector.html`, `ai-prompt-input.html` (2026-12-20, the same way, from `ai-captures/round3/model-selector.json` and `prompt-input.json`; the menus read by clicking each trigger: `model-selector-menus.json`, `prompt-input-menus.json`): the form of each docs preview closed, with the model menu open and with the effort menu open (the cell is the form with the demo's wrapper replaced by `text-sm`; the open menu is Radix's `[data-slot=dropdown-menu-content]` in an absolute box in a `relative flex` wrapper around its trigger, `font-normal` because the real menu is a portal under the body, with 160 px of margin under the cell).
- `context-menu.html` (2026-12-28, `pages-small.ts`, from the registry's context-menu.tsx; the content is the base docs' previews): the trigger area, then each look's menu open, one `[data-cell]` each.
- `resizable.html` (2026-12-28, `pages-small.ts`, from the registry's resizable.tsx without react-resizable-panels: a panel is a flex item grown by its default size; sizes and the 15 px bold text as ui.shadcn.com/docs/components/base/resizable showed them): one group per look.
- `input-otp.html` (2026-12-28, `pages-small.ts`, from the registry's input-otp.tsx without the input-otp library: the slots carry their characters, the input over them is left out; one `[data-cell]` per look; nova's and rhea's `gap-2` of `cn-input-otp` is left out: ui.shadcn.com does not apply it, its dash touches the slots, measured 2026-12-28).
- `ai-chat.html` (2026-12-20, the same way, from `ai-captures/round3/chat.json`, and the frame after Send message read once the reply had streamed: `chat-geom.json`; the open add-context menu and tooltip of the demo were not captured: the kit's tooltip says `Reset`, as the live site did on 2026-12-23, and the opened Thought row has the words of the docs' `createChat` script at the pin): cell 1 the `flex h-200 w-full flex-col gap-4` frame as it loads (header, Empty, form), cell 2 the same after Send message (a Message Scroller of the user's message and the reply), each in a `text-sm` wrapper. Both cells are compared by pixels (exact-ai2.rhea.spec.ts).
- `ai-demo-<name>.html` (tool-states, checkpoint, plan, task, queue, chain-of-thought, terminal, stack-trace, test-results, subagent): the whole docs preview of each thread demo as captured (the same live reads as above), unedited. The docs page draws these from an arrangement of blocks (`scripts/parity-have.mts`); `parity-arranged.spec.ts` compares each built frame with its capture, light and dark at 1280, 834 and 390 px.
- `ai-chat-exchange.html` (2026-12-24, from the capture of 2026-12-20, `ai-captures/round3/message.json`): the pattern preview of the message docs page (the question with Copy and Edit, the unbubbled reply, its code block, Copy, Good, Bad and Retry), compared with `shadcn.ai.chat`'s `exchange` look (`exact-ai-exchange.rhea.spec.ts`). The preview's centred `max-w-md gap-8 py-6` wrapper is replaced by a full-width `gap-8` column.
- `ai-tool-merged.html`: a proof fixture (not a reference): `ai-tool.html` with every `<!-- -->` removed (`exact-ai-proofs.rhea.spec.ts`).
- `gate/missing-rules.ts` and `__tests__/reference-rules.spec.ts` (W3 ai): builds every page of every folder as a spec does (`buildReference` over the page and its folder's theme.css; a page with a class lacking a rule is built again with every `shadcn/*-utilities.css`, which names the file that supplies it) and lists each class Tailwind builds no rule for. A class with no rule is a marker (`group/…`, `peer/…`, `cn-…`, `dark`), a class with no effect (lucide's and recharts' own names, tw-animate-css's classes the pin has no css for, Base UI's navigation-menu variants Tailwind cannot parse; each judged once in `JUDGED` with its reason), or a rule that is missing; the test fails for a class that is none of these. `REFERENCE_DIR=<another checkout's gate/reference> node --import tsx gate/missing-rules.ts` reads another lane's pages (read only). Found on 2026-12-20: the captured `ai-*.html` pages write a class attribute as `innerHTML` does, `[&amp;&gt;svg]:size-3`, and the Tailwind CLI scans the file's bytes, so it built no rule for 27 classes of those pages (the `-ml-1` after the trace title, the focus ring and layout of the rows `*:has-[>[data-slot=trace-line]]:…`, `[&_svg]:pointer-events-none`, the confirmation's `[&>a]:underline`, the code block's `has-[>[data-slot=code-block-content]:focus-visible]:ring-3` …). `buildReference` now reads a class attribute's entities as a browser does (`decodeClassEntities`) and scans only the page (`source(none)`; without it the CLI also scans the working directory, so a class got its rule from any file of the folder a spec ran in that spells it raw: the generated `trace.html` spells `-ml-1` raw). `ai-utilities.css` (one of the 27, written by hand) is removed. Every shimmer, scroll-fade and scrollbar class is shadcn's own `@utility` and is supplied by `attachment-utilities.css`, which the specs of trace, code-block, attachment and the AI elements already pass.

## Check exceptions

What `culm check` finds on shadcn's own blocks as inserted, and which findings the plug-in's `allow` covers (`packages/shadcn/src/index.ts`). Pinned by `packages/shadcn/__browser__/check.spec.ts`, `check.nova.spec.ts` and `check.rhea.spec.ts` (one module, `check-shared.ts`), whose last test reads these tables: a style's allow list is its `allowed` rows, one entry per (rule, block, part), and the rows are what check reads on that style's pages. The table below is New York's; "Nova" and "Rhea" after it hold only the rows that differ.

**Method.** `compositionPages()` in `packages/shadcn/__tests__/fixture.ts` places every `shadcn.*` block in every composition with the short form `{block}` (so each root has its `origin`), on six pages of at most 1,900 elements (core's ceiling is 2,000, `compile/budgets.ts`), each with the css ceiling lifted by the site's own `limits.css: false` (only the css ceiling is a site's to move, `compile/budgets.ts`: the pages' css is 13,358 to 76,341 bytes (re-measured 2026-12-17 on the built pages' style, 6 pages of 82, 235, 315, 109, 96 and 124 compositions) against the 16,000 B ceiling, so no folder site could hold them as they are). A composition is a look with its settings: every look at its defaults; each option of each select and each switch on, alone; the link settings set together; every shown part and link on together; and in that arrangement each other option of each select. Number and text settings keep their defaults. 961 compositions (787 at Task 11; the fixture grew with each later task's settings and looks, and Task 8 of plan 3 added `cancelVariant`, `actionVariant` and `fields`; re-counted with `compositionPages()` on 2026-12-17), 6 cells each (1280, 834, 390 px, light and dark). `culm check` ran with every class (the CLI's default 1 and 2; class 3 is advice and fails nothing). Run with no `allow`, then with the entries below. Every finding is class 2: there is no class 1 finding on any page.

**Rules.** An allow matches the finding's block and part exactly, and only while the block's root is as inserted (`measure/checks.ts:1386-1391`; `isAsInserted`, `registry/block.ts:340`). A finding that names two nodes (an overlap) needs an entry for each. Two floors no entry lowers (`measure/checks.ts`, `meetsFloor`): a contrast under 3:1 and a tap target whose smaller side is under 16 px. An entry keeps a tap target at 24 px unless it carries `floor` (16 to 24); the kit gives `floor` only to shadcn's own smaller targets, at the exact size read, so a smaller one is still reported (`check.spec.ts`'s last test holds each floor to the size). Findings under a floor are the `gap` rows: no entry, and `culm check` reports each; they are listed under Gaps below with all four parts. `tap-target` is read on a phone only (`measure/checks.ts:667`), and only for an `<a>` or `<button>` (`measure/probe.ts:98-99`): a checkbox, a radio and a switch are `<input>`s, so check reads no tap target for them and there is no gap for their 16 px and 32 x 18 px sizes. `contrast` skips a `:disabled` control (tools `measure/contrast.ts:171-172`); the 3.3:1 of a disabled field, label, checkbox, radio group, select and switch is shadcn's `opacity-50` on an element that is not `:disabled`, over the floor, so allowed.

Why each non-tap rule is allowed (Task 9 dropped pagination's overlap entries because its cover link was ours and a kit design without it existed; the item's cover below has none, see item-link-focus):

- `contrast` over 3:1: `text-muted-foreground` on its fills (the attachment's description, the item's and the item group's description on a muted item, the kbd's keys, the avatar and message initials on `muted`: 4.1 to 4.4:1), `text-destructive` on a destructive tint (the bubble and message contents, 3.8:1), and the 50% opacity of a disabled control (3.3:1). Each colour is the pinned shadcn value; a darker one fails the gate.
- `overflow` and `off-screen` on the carousel's Previous and Next (W2 n4): shadcn places them outside the carousel (`-left-12`, `-right-12`), so their wrappers reach 48 px past it and, on a phone, Next's 32 px past the screen, as shadcn's own do (parts `nxw`, `pvoff`).
- The hover card's and the tooltip's panels no longer have `overflow`, `off-screen` or `overlap` entries: they are anchored popover layers closed as inserted, so check does not read them (beta.10 swap of hover card and tooltip; before it, their open state panels reached past the block and, on a phone, past the screen). Their triggers' `tap-target` entries stay (shadcn's own 36 px outline button).
- `overflow` on the vertical tabs' indicators (parts `ul1` to `ul3`): shadcn's `after:-right-1` puts the 2 px bar 3 px past its tab.
- `contrast` and `raw-colour` on the toggle: a pressed toggle's muted text on its pill is 3.6:1, shadcn's own; New York's docs fill the pressed bookmark with Tailwind's blue-500 (`#2b7fff`, part `icf`), which no palette slot holds.
- `emoji-icon` on the bubble's reactions: shadcn's reaction is an emoji character in a ghost button (`shadcn.bubble`, parts `r1`, `r2`).
- `overflow` on the typography list's bullet: `list-disc` in a `ul` with `ml-6`, the bullet is a 5 px dot placed 17 px left of its item, in the list's own padding (`typography.ts`, parts `i1d` to `i3d`).
- `overlap`, each by design in shadcn: the attachment's `AttachmentTrigger` is `absolute inset-0 z-10` over the card (parts `trigger`, `hbox`, `content`, `actions`, `vbox`); the item's cover link is the kit's own device for gap item-link-focus, not shadcn's structure (shadcn's Item is itself the `a`, so nothing overlaps; core's containers take no link, and three designs were tried), laid over its media, header, content and footer; the avatar group is `-space-x-2` (8 px) and the avatar's badge is `absolute right-0 bottom-0`; the bubble's reactions are `absolute bottom-0 ... translate-y-3/4` under the bubble (6 px of the content); the typography's inline code sits in a paragraph's line.
- `stretched-button`: the attachment's trigger and the marker's link are links as wide as their parent (`absolute inset-0` and a block `a`, shadcn's own); the item's cover is the kit's device for gap item-link-focus again (core's containers take no link), as wide as its item.

**Table.** Sizes and ratios are the extremes read over all compositions (a phone's `W x H` for a tap target, at the smallest of the six cells; an overlap's size is the two nodes' common area). The one `not read` row is the dialog's 16 px close X: the dialog is closed on the page (`culm check` measures what is drawn, and a modal opens on a click, which the profile does not do: tools `measure/run.ts:92`, `skippedStates`), so check never reads it. The closed dialogs' other buttons (Cancel, Save changes, Close, Continue: 36 px, R6) are never read either and have no entry: the allow list is what check measured.

| rule | block | part | status | measured |
| --- | --- | --- | --- | --- |
| tap-target | shadcn.calendar | m0prev | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0next | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1next | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w0d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w1d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w2d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w3d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w4d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m0w5d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w0d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w1d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w2d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d0 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d1 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d2 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d3 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d4 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d5 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | m1w3d6 | allowed | 32 to 38 px square |
| tap-target | shadcn.calendar | pre0 | allowed | 66 to 164 x 32 px |
| tap-target | shadcn.calendar | pre1 | allowed | 66 to 164 x 32 px |
| tap-target | shadcn.calendar | pre2 | allowed | 66 to 164 x 32 px |
| tap-target | shadcn.calendar | pre3 | allowed | 66 to 164 x 32 px |
| tap-target | shadcn.calendar | pre4 | allowed | 66 to 164 x 32 px |
| overlap | shadcn.calendar | m0w0d1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0d2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0d3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0d4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0d5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0d6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w0p6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1d6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w1p6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2d6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w2p6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p4 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p5 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3d6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w3p6 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4d0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4p0 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4d1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4p1 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4d2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4p2 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4d3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | m0w4p3 | allowed | 48 x 12 px, a price over its day (custom days) |
| overlap | shadcn.calendar | date | allowed, not read | the date field behind the calendar (posts) |
| overlap | shadcn.calendar | isl | allowed, not read | the date field behind the calendar (posts) |
| overlap | shadcn.calendar | m0nav | allowed | 32 x 32 px, a month button over the heading |
| overlap | shadcn.calendar | m0prevb | allowed | 32 x 32 px, a month button over the heading |
| overlap | shadcn.calendar | m0nextb | allowed | 32 x 32 px, a month button over the heading |
| overlap | shadcn.calendar | m1nextb | allowed | 32 x 32 px, a month button over the heading |
| overlap | shadcn.calendar | m1nav | allowed | 32 x 32 px, a month button over the second month's heading (two months) |
| off-screen | shadcn.carousel | nxw | allowed | 32 px past the screen (phone) |
| overflow | shadcn.carousel | nxw | allowed | 48 px past the carousel |
| overflow | shadcn.carousel | pvoff | allowed | 48 px past the carousel |
| overflow | shadcn.resizable | h1g | allowed | the grip, 12 px on the 1 px handle |
| overlap | shadcn.input-otp | code | allowed | the field over the slots (layers drawn in one box on purpose) |
| overlap | shadcn.input-otp | row | allowed | the slots under the field, unseen until the script fills them |
| tap-target | shadcn.input-otp | resend | allowed | 111 x 24 (shadcn's xs button) |
| tap-target | shadcn.input-otp | verify | allowed | 308 x 36 |
| overflow | shadcn.sidebar-09 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-10 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-11 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-11 | t9r1 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t10r1 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t10r2 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t11r1 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t11r2 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t12r1 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overflow | shadcn.sidebar-11 | t13r1 | allowed | a tree guide line, drawn past its row to the end of its branch (11 to 37 px) |
| overlap | shadcn.sidebar-16 | search | allowed | the search icon inside its field (shadcn's `absolute left-2`) |
| overlap | shadcn.sidebar-16 | sicon | allowed | the search icon inside its field (shadcn's `absolute left-2`) |
| overflow | shadcn.sidebar | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-01 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-02 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-08 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-04 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-14 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-06 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-05 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-03 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| overflow | shadcn.sidebar-07 | rail | allowed | 8 px past the sidebar's edge (a 16 px strip centred on it) |
| tap-target | shadcn.select | btn | allowed | 144 x 28 px (the smallest trigger; 180 x 36 in New York) |
| tap-target | shadcn.shimmer | replay | allowed | 70 x 32 px (shadcn's sm Button under the once look) |
| overlap | shadcn.select | btn | allowed | the trigger's button over the value |
| overlap | shadcn.select | val | allowed | 82 x 20 px |
| overlap | shadcn.select | chevron | allowed | 16 x 16 px, the Right to left look's chevron under the button |
| tap-target | shadcn.ai.chain-of-thought | k7 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.chain-of-thought | k8 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.chain-of-thought | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.chain-of-thought | r3trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.chain-of-thought | r5trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.chain-of-thought | r9trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.checkpoint | restore | allowed | 63 x 24 px |
| tap-target | shadcn.ai.confirmation | approve | allowed | 74 x 32 px |
| tap-target | shadcn.ai.confirmation | deny | allowed | 52 x 32 px |
| tap-target | shadcn.ai.plan | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.queue | r10trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.queue | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.queue | r3trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.queue | r6trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.queue | r8trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.reasoning | trigger | allowed | as shadcn.trace trigger: the row, 20 px tall; floor 20 |
| tap-target | shadcn.ai.sources | trigger | allowed | as shadcn.trace trigger: the row, 20 px tall; floor 20 |
| tap-target | shadcn.ai.stack-trace | k4 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | k5 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | k6 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | k7 | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | r3trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | r6trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.stack-trace | r8trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.suggestion | s1 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.suggestion | s2 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.suggestion | s3 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.suggestion | s4 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.suggestion | s5 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.suggestion | s6 | allowed | 150 x 32 px |
| tap-target | shadcn.ai.task | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.task | r6trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.terminal | r1trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.terminal | r2trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.terminal | r3trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.terminal | r5trigger | allowed | a row or link, 20 px tall (as shadcn.trace); floor 20 |
| tap-target | shadcn.ai.tool | trigger | allowed | as shadcn.trace trigger: the row, 20 px tall; floor 20 |
| tap-target | shadcn.carousel | nx | allowed | 32 x 32 |
| tap-target | shadcn.context-menu | more | allowed | 84 x 36 |
| tap-target | shadcn.message-scroller | reload | allowed | 32 x 32 |
| tap-target | shadcn.message-scroller | plus | allowed | 32 x 32 |
| tap-target | shadcn.message-scroller | send | allowed | 32 x 32 |
| tap-target | shadcn.message-scroller | act | allowed | 271 x 36 |
| tap-target | shadcn.message-scroller | jump | allowed | 100 x 32 |
| tap-target | shadcn.message-scroller | pos1 | allowed | 55 x 32 |
| tap-target | shadcn.message-scroller | pos2 | allowed | 49 x 32 |
| tap-target | shadcn.message-scroller | role2 | allowed | 32 px pill or button, as shadcn |
| tap-target | shadcn.message-scroller | preset | allowed | 32 px pill or button, as shadcn |
| tap-target | shadcn.message-scroller | rail | allowed | 32 px pill or button, as shadcn |
| tap-target | shadcn.message-scroller | role1on | allowed | the same pill, chosen |
| tap-target | shadcn.message-scroller | pos3on | allowed | the same pill, chosen |
| contrast | shadcn.message-scroller | pos1 | allowed | 4.3:1 (light, a tab not chosen, muted on muted, as shadcn) |
| contrast | shadcn.message-scroller | pos2 | allowed | 4.3:1 (light, a tab not chosen, muted on muted, as shadcn) |
| stretched-button | shadcn.message-scroller | act | allowed | 334 px for a 9-character label (w-full, as shadcn) |
| overlap | shadcn.message-scroller | rail | allowed | previous-context's slider: under the thumb |
| overlap | shadcn.message-scroller | thumb | allowed | previous-context's slider: on the rail |
| tap-target | shadcn.data-table | colsbtn | allowed | 102 x 36 |
| tap-target | shadcn.data-table | sort | allowed | 80 x 36 |
| tap-target | shadcn.data-table | more1 | allowed | 32 x 32 |
| tap-target | shadcn.data-table | more2 | allowed | 32 x 32 |
| tap-target | shadcn.data-table | more3 | allowed | 32 x 32 |
| tap-target | shadcn.data-table | more4 | allowed | 32 x 32 |
| tap-target | shadcn.data-table | more5 | allowed | 32 x 32 |
| tap-target | shadcn.data-table | prev | allowed | 83 x 32 |
| tap-target | shadcn.data-table | next | allowed | 57 x 32 |
| tap-target | shadcn.data-table | boxall | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.data-table | box1 | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.data-table | box2 | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.data-table | box3 | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.data-table | box4 | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.data-table | box5 | allowed | 16 x 16; floor 16 |
| tap-target | shadcn.dropdown-menu | trigger | allowed | 70 x 36 |
| tap-target | shadcn.hover-card | trigger | allowed | 84 x 36 |
| tap-target | shadcn.login-01 | forgot | allowed | 148 x 20 px; floor 20 |
| tap-target | shadcn.login-01 | provider | allowed | 334 x 36 px |
| tap-target | shadcn.login-01 | submit | allowed | 334 x 36 px |
| tap-target | shadcn.login-02 | forgot | allowed | 148 x 20 px; floor 20 |
| tap-target | shadcn.login-02 | github | allowed | 320 x 36 px |
| tap-target | shadcn.login-02 | logo | allowed | 98 x 24 px |
| tap-target | shadcn.login-02 | submit | allowed | 320 x 36 px |
| tap-target | shadcn.login-03 | apple | allowed | 334 x 36 px |
| tap-target | shadcn.login-03 | forgot | allowed | 148 x 20 px; floor 20 |
| tap-target | shadcn.login-03 | google | allowed | 334 x 36 px |
| tap-target | shadcn.login-03 | logo | allowed | 98 x 24 px |
| tap-target | shadcn.login-03 | submit | allowed | 334 x 36 px |
| tap-target | shadcn.login-04 | apple | allowed | 117 x 36 px |
| tap-target | shadcn.login-04 | forgot | allowed | 148 x 20 px; floor 20 |
| tap-target | shadcn.login-04 | google | allowed | 117 x 36 px |
| tap-target | shadcn.login-04 | meta | allowed | 117 x 36 px |
| tap-target | shadcn.login-04 | submit | allowed | 384 x 36 px |
| tap-target | shadcn.login-05 | apple | allowed | 184 x 36 px |
| tap-target | shadcn.login-05 | google | allowed | 184 x 36 px |
| tap-target | shadcn.login-05 | logo | allowed | 32 x 32 px |
| tap-target | shadcn.login-05 | submit | allowed | 384 x 36 px |
| tap-target | shadcn.popover | trigger | allowed | 128 x 36 |
| tap-target | shadcn.sidebar | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-13 | open | allowed | 105 x 32 px on a phone (shadcn's `size="sm"` button) |
| tap-target | shadcn.sidebar-09 | mtrig | allowed | 28 x 28 px on a phone (shadcn's trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-10 | mtrig | allowed | 28 x 28 px on a phone (shadcn's trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-11 | mtrig | allowed | 28 x 28 px on a phone (shadcn's trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-16 | mtrig | allowed | 32 x 32 px on a phone (shadcn's trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-10 | astar | allowed | 28 x 28 px on a phone (shadcn's `size-7` header action) |
| tap-target | shadcn.sidebar-10 | amore | allowed | 28 x 28 px on a phone (shadcn's `size-7` header action) |
| tap-target | shadcn.sidebar-01 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-02 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-08 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-04 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-14 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-06 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-05 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-03 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar-07 | mtrig | allowed | 28 x 28 px on a phone (shadcn's `size-7` trigger; it opens the sheet) |
| tap-target | shadcn.sidebar | g0i0b | allowed | 239 x 32 px on a phone (the look sidebar-none stays on a phone; shadcn's `h-8` row) |
| tap-target | shadcn.sidebar | g0i1b | allowed | 239 x 32 px, as g0i0b |
| tap-target | shadcn.sidebar | g0i2b | allowed | 239 x 32 px, as g0i0b |
| tap-target | shadcn.sidebar | g0i3b | allowed | 239 x 32 px, as g0i0b |
| tap-target | shadcn.sidebar | g0i4b | allowed | 239 x 32 px, as g0i0b |
| tap-target | shadcn.sheet | trigger | allowed | 69.5 x 36 px (New York; Nova 57.5 x 32, Rhea 61.5 x 32) |
| tap-target | shadcn.signup-01 | provider | allowed | 334 x 36 px |
| tap-target | shadcn.signup-01 | submit | allowed | 334 x 36 px |
| tap-target | shadcn.signup-02 | github | allowed | 320 x 36 px |
| tap-target | shadcn.signup-02 | logo | allowed | 98 x 24 px |
| tap-target | shadcn.signup-02 | submit | allowed | 320 x 36 px |
| tap-target | shadcn.signup-03 | logo | allowed | 98 x 24 px |
| tap-target | shadcn.signup-03 | submit | allowed | 334 x 36 px |
| tap-target | shadcn.signup-04 | apple | allowed | 117 x 36 px |
| tap-target | shadcn.signup-04 | google | allowed | 117 x 36 px |
| tap-target | shadcn.signup-04 | meta | allowed | 117 x 36 px |
| tap-target | shadcn.signup-04 | submit | allowed | 384 x 36 px |
| tap-target | shadcn.signup-05 | apple | allowed | 184 x 36 px |
| tap-target | shadcn.signup-05 | google | allowed | 184 x 36 px |
| tap-target | shadcn.signup-05 | logo | allowed | 32 x 32 px |
| tap-target | shadcn.signup-05 | submit | allowed | 384 x 36 px |
| tap-target | shadcn.tooltip | trigger | allowed | 73 x 36 |
| tap-target | shadcn.sonner | action | allowed | 47 x 24 |
| tap-target | shadcn.sonner | trigger | allowed | 110 x 36 |
| tap-target | shadcn.toast | close | allowed | 32 x 32 |
| tap-target | shadcn.toast | trigger | allowed | 110 x 36 |
| contrast | shadcn.ai.plan | l5t | gap contrast-pending-step | pending step or duration: 1.7 to 4:1 (as shadcn.trace) |
| contrast | shadcn.ai.plan | l6t | gap contrast-pending-step | pending step or duration: 1.7 to 4:1 (as shadcn.trace) |
| contrast | shadcn.ai.plan | l7t | gap contrast-pending-step | pending step or duration: 1.7 to 4:1 (as shadcn.trace) |
| contrast | shadcn.ai.plan | r1description | gap contrast-pending-step | pending step or duration: 1.7 to 4:1 (as shadcn.trace) |
| contrast | shadcn.ai.reasoning | description | gap contrast-pending-step | as shadcn.trace description: 1.7 to 4:1 |
| contrast | shadcn.ai.stack-trace | f70 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f71 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f72 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f73 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f90 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f91 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f92 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.ai.stack-trace | f93 | allowed | mono text on muted: above 3:1 |
| contrast | shadcn.code-block | code | allowed | 4.1:1 |
| contrast | shadcn.code-block | label | allowed | 4.1:1 |
| contrast | shadcn.code-block | mark2 | allowed | 3.6:1 |
| contrast | shadcn.code-block | mark3 | allowed | 3.9:1 |
| contrast | shadcn.code-block | num1 | allowed | 4.3:1 |
| contrast | shadcn.code-block | num2 | allowed | 3.6 to 4.3:1 |
| contrast | shadcn.code-block | num3 | allowed | 3.9 to 4.3:1 |
| contrast | shadcn.code-block | num4 | allowed | 4.3:1 |
| contrast | shadcn.code-block | num5 | allowed | 4.3:1 |
| contrast | shadcn.code-block | num6 | allowed | 3.9 to 4.3:1 |
| contrast | shadcn.code-block | num7 | allowed | 3.9 to 4.3:1 |
| contrast | shadcn.code-block | num8 | allowed | 3.9 to 4.3:1 |
| contrast | shadcn.code-block | num9 | allowed | 3.9 to 4.3:1 |
| contrast | shadcn.code-block | num10 | allowed | 4.3:1 |
| contrast | shadcn.code-block | num11 | allowed | 4.3:1 |
| contrast | shadcn.code-block | num12 | allowed | 4.3:1 |
| contrast | shadcn.login-03 | terms | allowed | 4.3:1 (muted-foreground on bg-muted) |
| contrast | shadcn.login-04 | terms | allowed | 4.3:1 (muted-foreground on bg-muted) |
| contrast | shadcn.sidebar-07 | userbx | allowed | 4.3:1 (muted-foreground on muted: the avatar's initials) |
| contrast | shadcn.sidebar-08 | userbx | allowed | 4.3:1 (muted-foreground on muted: the avatar's initials) |
| contrast | shadcn.sidebar-09 | userbx | allowed | 4.3:1 (muted-foreground on muted: the avatar's initials) |
| contrast | shadcn.questionnaire | c11d2 | allowed | a checked choice's description, shadcn's muted text on its checked fill: 4.3:1 (3.8:1 in Rhea) |
| contrast | shadcn.questionnaire | c12d2 | allowed | a checked choice's description, shadcn's muted text on its checked fill: 4.3:1 (3.8:1 in Rhea) |
| contrast | shadcn.questionnaire | c13d2 | allowed | a checked choice's description, shadcn's muted text on its checked fill: 4.3:1 (3.8:1 in Rhea) |
| contrast | shadcn.signup-03 | terms | allowed | 4.3:1 (muted-foreground on bg-muted) |
| contrast | shadcn.signup-04 | terms | allowed | 4.3:1 (muted-foreground on bg-muted) |
| contrast | shadcn.trace | title | gap contrast-pending-step | 2.2 to 3.3:1 |
| contrast | shadcn.trace | title2 | gap contrast-pending-step | 2.2 to 3.3:1 |
| contrast | shadcn.trace | title3 | gap contrast-pending-step | 2.2 to 3.3:1 |
| contrast | shadcn.trace | description | gap contrast-pending-step | 1.7 to 4:1 |
| overlap | shadcn.ai.chain-of-thought | k7 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | k8 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l7a | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l7i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l7t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l8a | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l8i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | l8t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r3chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r3line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r3trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r5chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r5line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r5trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r9chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r9line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.chain-of-thought | r9trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.plan | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.plan | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.plan | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r10chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r10line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r10trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r3chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r3line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r3trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r6chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r6line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r6trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r8chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r8line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.queue | r8trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.reasoning | chevron | allowed | 16 x 16 px |
| overlap | shadcn.ai.reasoning | line | allowed | 148 x 20 px |
| overlap | shadcn.ai.reasoning | trigger | allowed | 16 x 16 to 148 x 20 px |
| overlap | shadcn.ai.sources | chevron | allowed | 16 x 16 px |
| overlap | shadcn.ai.sources | line | allowed | 148 x 20 px |
| overlap | shadcn.ai.sources | trigger | allowed | 16 x 16 to 148 x 20 px |
| overlap | shadcn.ai.stack-trace | k4 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | k5 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | k6 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | k7 | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l4i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l4t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l5i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l5t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l6i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l6t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l7i | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | l7t | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r3chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r3line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r3trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r6chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r6line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r6trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r8chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r8line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.stack-trace | r8trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r6chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r6line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.task | r6trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r1chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r1line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r1trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r2chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r2line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r2trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r3chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r3line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r3trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r5chevron | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r5line | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.terminal | r5trigger | allowed | a row's trigger over its line: 16 x 16 to 261 x 20 px |
| overlap | shadcn.ai.tool | chevron | allowed | 16 x 16 px |
| overlap | shadcn.ai.tool | line | allowed | 148 x 20 px |
| overlap | shadcn.ai.tool | trigger | allowed | 16 x 16 to 148 x 20 px |
| overlap | shadcn.code-block | actions | allowed | with content: 24 x 24 px |
| overlap | shadcn.code-block | content | allowed | with actions: 24 x 24 px |
| overlap | shadcn.trace | chevron | allowed | with trigger: 16 x 16 px |
| overlap | shadcn.trace | icon | allowed | with trigger, link: 16 x 16 px |
| overlap | shadcn.trace | line | allowed | with trigger: 148 x 20 px |
| overlap | shadcn.trace | link | allowed | with chevron, icon, title: 16 x 16 to 76 x 20 px |
| overlap | shadcn.trace | title | allowed | with link, trigger: 76 x 20 px |
| overlap | shadcn.trace | trigger | allowed | with chevron, icon, line: 16 x 16 to 148 x 20 px |
| overlap | shadcn.questionnaire | c11b | allowed | with the choice's dot and label: 16 x 16 to 460 x 60 px |
| overlap | shadcn.questionnaire | c11i | allowed | with the choice button: 16 x 16 px |
| overlap | shadcn.questionnaire | c11l | allowed | with the choice button: 306 x 60 to 460 x 60 px |
| overlap | shadcn.questionnaire | c11o | allowed | the checked layer over the choice's indicator: 16 x 16 px |
| overlap | shadcn.questionnaire | c12b | allowed | with the choice's dot and label: 16 x 16 to 460 x 41 px |
| overlap | shadcn.questionnaire | c12i | allowed | with the choice button: 16 x 16 px |
| overlap | shadcn.questionnaire | c12l | allowed | with the choice button: 306 x 41 to 460 x 41 px |
| overlap | shadcn.questionnaire | c12o | allowed | the checked layer over the choice's indicator: 16 x 16 px |
| overlap | shadcn.questionnaire | c13b | allowed | with the choice's dot and label: 16 x 16 to 460 x 41 px |
| overlap | shadcn.questionnaire | c13i | allowed | with the choice button: 16 x 16 px |
| overlap | shadcn.questionnaire | c13l | allowed | with the choice button: 306 x 41 to 460 x 41 px |
| overlap | shadcn.sidebar-01 | search | allowed | with the search icon laid over its left padding: 16 x 16 px |
| overlap | shadcn.sidebar-02 | search | allowed | with the search icon laid over its left padding: 16 x 16 px |
| overlap | shadcn.sidebar-05 | search | allowed | with the search icon laid over its left padding: 16 x 16 px |
| overlap | shadcn.sidebar-01 | sicon | allowed | with the search input it sits on: 16 x 16 px |
| overlap | shadcn.sidebar-02 | sicon | allowed | with the search input it sits on: 16 x 16 px |
| overlap | shadcn.sidebar-05 | sicon | allowed | with the search input it sits on: 16 x 16 px |
| overlap | shadcn.sidebar-01 | verb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-01 | verbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-01 | vercv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-01 | verlg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-01 | vert1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-01 | vert2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-02 | verb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-02 | verbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-02 | vercv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-02 | verlg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-02 | vert1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-02 | vert2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-07 | teamb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-07 | teambx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-07 | teamcv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-07 | teamlg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-07 | teamt1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-07 | teamt2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-03 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-03 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-03 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-03 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-03 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-04 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-04 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-04 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-04 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-04 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-05 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-05 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-05 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-05 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-05 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-06 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-06 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-06 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-06 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-06 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-08 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-08 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-08 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-08 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-08 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-16 | docb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-16 | docbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-16 | doclg | allowed | under the clear button of its two-line row: the icon, 16 x 16 px (also over its box) |
| overlap | shadcn.sidebar-16 | doct1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-16 | doct2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-07 | userb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-07 | userbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-07 | usercv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-07 | usert1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-07 | usert2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-08 | userb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-08 | userbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-08 | usercv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-08 | usert1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-08 | usert2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overlap | shadcn.sidebar-16 | userb | allowed | the clear button over the whole two-line row |
| overlap | shadcn.sidebar-16 | userbx | allowed | under the clear button of its two-line row: the 32 x 32 px box |
| overlap | shadcn.sidebar-16 | usercv | allowed | under the clear button of its two-line row: the chevrons, 16 x 16 px |
| overlap | shadcn.sidebar-16 | usert1 | allowed | under the clear button of its two-line row: the first line, 14 px high |
| overlap | shadcn.sidebar-16 | usert2 | allowed | under the clear button of its two-line row: the second line, 14 px high |
| overflow | shadcn.sidebar-09 | unreads | allowed | 3 px of clear padding past its row, room for the focus ring |
| overlap | shadcn.questionnaire | c13o | allowed | the checked layer over the choice's indicator: 16 x 16 px |
| stretched-button | shadcn.questionnaire | c11b | allowed | 510 px wide |
| stretched-button | shadcn.questionnaire | c12b | allowed | 510 px wide |
| stretched-button | shadcn.questionnaire | c13b | allowed | 510 px wide |
| tap-target | shadcn.code-block | copy | allowed | 24 x 24 px |
| tap-target | shadcn.trace | link | allowed | 96 x 20 px; floor 20 |
| tap-target | shadcn.trace | trigger | allowed | 168 x 20 px; floor 20 |
| tap-target | shadcn.tabs | t1 | allowed | 73 x 29 to 95 x 29 px |
| tap-target | shadcn.tabs | t2 | allowed | 75 x 29 to 104 x 29 px |
| tap-target | shadcn.tabs | t3 | allowed | 54 x 29 to 82 x 30 px |
| overflow | shadcn.tabs | ul1 | allowed | 3 px past its tab (vertical looks) |
| overflow | shadcn.tabs | ul2 | allowed | 3 px past its tab (vertical looks) |
| overflow | shadcn.tabs | ul3 | allowed | 3 px past its tab (vertical looks) |
| tap-target | shadcn.toggle | $root | allowed | 48 x 32 to 76 x 40 px |
| contrast | shadcn.toggle | $root | allowed | 3.6:1 |
| contrast | shadcn.tabs | t2l | gap contrast-disabled-tab | 2 to 2.5:1 |
| raw-colour | shadcn.toggle | icf | allowed | #2b7fff |
| tap-target | shadcn.toggle-group | i1 | allowed | 24 x 32 to 68 x 40 px |
| tap-target | shadcn.toggle-group | i2 | allowed | 24 x 32 to 68 x 40 px |
| tap-target | shadcn.toggle-group | i3 | allowed | 24 x 32 to 68 x 40 px |
| contrast | shadcn.attachment | description | allowed | 4.1 to 4.3:1 |
| contrast | shadcn.avatar | initials | allowed | 4.3:1 |
| contrast | shadcn.avatar | plateinitials | allowed | 4.3:1 |
| contrast | shadcn.avatar-group | a1t | allowed | 4.3:1 |
| contrast | shadcn.avatar-group | a2t | allowed | 4.3:1 |
| contrast | shadcn.avatar-group | a3t | allowed | 4.3:1 |
| contrast | shadcn.avatar-group | countt | allowed | 4.3:1 |
| contrast | shadcn.bubble | content | allowed | 3.8:1 |
| contrast | shadcn.bubble | content2 | allowed | 3.8:1 |
| contrast | shadcn.bubble | content3 | allowed | 3.8:1 |
| contrast | shadcn.bubble | link | allowed | 3.8:1 |
| contrast | shadcn.field | $root | allowed | 3.3:1 |
| contrast | shadcn.input-group | action | gap contrast-disabled-addon | 1.9 to 2.6:1 |
| contrast | shadcn.input-group | addon | gap contrast-disabled-addon | 1.9 to 2.6:1 |
| contrast | shadcn.item | description | allowed | 4.4:1 |
| contrast | shadcn.item-group | i1description | allowed | 4.4:1 |
| contrast | shadcn.item-group | i2description | allowed | 4.4:1 |
| contrast | shadcn.item-group | i3description | allowed | 4.4:1 |
| contrast | shadcn.kbd | label | allowed | 4.3:1 |
| contrast | shadcn.kbd | label2 | allowed | 4.3:1 |
| contrast | shadcn.kbd | label3 | allowed | 4.3:1 |
| contrast | shadcn.label | $root | allowed | 3.3:1 |
| contrast | shadcn.message | content | allowed | 3.8:1 |
| contrast | shadcn.message | content2 | allowed | 3.8:1 |
| contrast | shadcn.message | initials | allowed | 4.3:1 |
| contrast | shadcn.message | initials2 | allowed | 4.3:1 |
| contrast | shadcn.native-select | $root | allowed | 3.3:1 |
| emoji-icon | shadcn.bubble | r1 | allowed | emoji 👍 |
| emoji-icon | shadcn.bubble | r2 | allowed | emoji 😮 |
| overflow | shadcn.typography | i1d | allowed | 17 px past its item |
| overflow | shadcn.typography | i2d | allowed | 17 px past its item |
| overflow | shadcn.typography | i3d | allowed | 17 px past its item |
| overlap | shadcn.attachment | actions | allowed | with trigger, vbox: 24 x 24 to 52 x 24 px |
| overlap | shadcn.attachment | content | allowed | with trigger: 84 x 33 to 978 x 36 px |
| overlap | shadcn.attachment | hbox | allowed | with trigger: 28 x 28 to 40 x 40 px |
| overlap | shadcn.attachment | trigger | allowed | with actions, content, hbox, vbox: 24 x 24 to 978 x 36 px |
| overlap | shadcn.attachment | vbox | allowed | with actions, trigger: 24 x 24 to 102 x 102 px |
| overlap | shadcn.avatar | badge | allowed | with circle: 8 x 8 to 12 x 12 px |
| overlap | shadcn.avatar | circle | allowed | with badge: 8 x 8 to 12 x 12 px |
| overlap | shadcn.avatar-group | a1 | allowed | with a2: 8 x 24 to 8 x 40 px |
| overlap | shadcn.avatar-group | a2 | allowed | with a1, a3: 8 x 24 to 8 x 40 px |
| overlap | shadcn.avatar-group | a3 | allowed | with a2, count: 8 x 24 to 8 x 40 px |
| overlap | shadcn.avatar-group | count | allowed | with a3: 8 x 24 to 8 x 40 px |
| overlap | shadcn.bubble | content | allowed | with reactions: 30 x 6 to 74 x 6 px |
| overlap | shadcn.bubble | content3 | allowed | with reactions: 30 x 6 to 52 x 6 px |
| overlap | shadcn.bubble | link | allowed | with reactions: 30 x 6 to 52 x 6 px |
| overlap | shadcn.bubble | reactions | allowed | with content, content3, link: 30 x 6 to 74 x 6 px |
| overlap | shadcn.item | content | allowed | with cover: 268 x 65 to 824 x 44 px |
| overlap | shadcn.item | cover | allowed | with content, footer, header, media: 20 x 20 to 880 x 20 px |
| overlap | shadcn.item | footer | allowed | with cover: 324 x 20 to 880 x 20 px |
| overlap | shadcn.item | header | allowed | with cover: 324 x 20 to 880 x 20 px |
| overlap | shadcn.item | media | allowed | with cover: 20 x 20 to 40 x 40 px |
| overlap | shadcn.typography | after | allowed | with before, code: 47 x 18 to 246 x 21 px |
| overlap | shadcn.typography | before | allowed | with after: 47 x 18 px |
| overlap | shadcn.typography | code | allowed | with after: 246 x 21 px |
| stretched-button | shadcn.attachment | trigger | allowed | 800 to 1098 px wide |
| stretched-button | shadcn.item | cover | allowed | 620 to 914 px wide |
| stretched-button | shadcn.marker | link | allowed | 802 to 1100 px wide |
| tap-target | shadcn.alert-dialog | trigger | allowed | 116 x 36 px |
| tap-target | shadcn.attachment | a1 | allowed | 24 x 24 px |
| tap-target | shadcn.attachment | a2 | allowed | 24 x 24 px |
| tap-target | shadcn.attachment | trigger | allowed | 180 to 217 x 41 px |
| tap-target | shadcn.attachment-group | a21 | allowed | 24 x 24 px |
| tap-target | shadcn.attachment-group | a22 | allowed | 24 x 24 px |
| tap-target | shadcn.attachment-group | a23 | allowed | 24 x 24 px |
| tap-target | shadcn.badge | link | allowed | 55 x 22 px; floor 22 |
| tap-target | shadcn.breadcrumb | l1a | allowed | 38 x 20 px; floor 20 |
| tap-target | shadcn.breadcrumb | l2a | allowed | 82 x 20 px; floor 20 |
| tap-target | shadcn.bubble | action | allowed | 74 x 24 px |
| tap-target | shadcn.bubble | link | allowed | 212 x 25 px |
| tap-target | shadcn.button | $root | allowed | 24 to 92 x 24 to 40 px |
| tap-target | shadcn.button-group | b1 | allowed | 63 to 84 x 36 px |
| tap-target | shadcn.button-group | b2 | allowed | 69 to 84 x 36 px |
| tap-target | shadcn.button-group | b3 | allowed | 81 to 84 x 36 px |
| tap-target | shadcn.card | action | allowed | 92 x 36 px |
| tap-target | shadcn.card | cardaction | allowed | 82 x 36 px |
| tap-target | shadcn.collapsible | toggle | allowed | 32 x 32 px |
| contrast | shadcn.combobox | ph | allowed | the disabled look's words at half opacity, in the foreground colour (shadcn's muted ones are under the 3:1 floor) |
| tap-target | shadcn.combobox | clear | allowed | 24 x 24 px (the clear button inside the control, shadcn's `size-6`) |
| tap-target | shadcn.combobox | trigger | allowed | 24 x 24 px (the chevron inside the control, shadcn's `size-6`); 200 x 36 px (the popup look's button) |
| tap-target | shadcn.command | trigger | allowed | 93 x 36 px (Open Menu, the outline button) |
| tap-target | shadcn.dialog | close | allowed, not read | 16 x 16 px (`[&_svg]:size-4`, no padding); closed; floor 16 |
| tap-target | shadcn.sheet | close | allowed, not read | 16 x 16 px (`[&_svg]:size-4`, no padding); closed; floor 16 |
| tap-target | shadcn.dialog | trigger | allowed | 115 x 36 px |
| tap-target | shadcn.empty | action | allowed | 129 x 36 px |
| tap-target | shadcn.field-layout | action | allowed | 64 to 358 x 36 px |
| tap-target | shadcn.form | submit | allowed | 66 x 36 px |
| tap-target | shadcn.input-group | action | allowed | 62 x 24 px |
| tap-target | shadcn.item | action | allowed | 68 x 36 px |
| tap-target | shadcn.item-group | i1action | allowed | 68 x 36 px |
| tap-target | shadcn.item-group | i2action | allowed | 68 x 36 px |
| tap-target | shadcn.item-group | i3action | allowed | 68 x 36 px |
| tap-target | shadcn.marker | link | allowed | 358 x 20 px; floor 20 |
| tap-target | shadcn.message | a1 | allowed | 36 x 36 px |
| tap-target | shadcn.message | a2 | allowed | 36 x 36 px |
| tap-target | shadcn.message | a3 | allowed | 36 x 36 px |
| tap-target | shadcn.pagination | n1 | allowed | 36 x 36 px |
| tap-target | shadcn.pagination | n2 | allowed | 36 x 36 px |
| tap-target | shadcn.pagination | n3 | allowed | 36 x 36 px |
| tap-target | shadcn.pagination | nxm | allowed | 40 x 36 px |
| tap-target | shadcn.pagination | pvm | allowed | 40 x 36 px |
| raw-colour | shadcn.drawer | chart | allowed | #000000 fill (shadcn's `hsl(var(--foreground))` is invalid over the v4 oklch variables, so its page draws black in both schemes) |
| tap-target | shadcn.drawer | trigger | allowed | 120 x 36 px |
| tap-target | shadcn.menubar | edittrigger | allowed | 42 x 28 px |
| tap-target | shadcn.menubar | filetrigger | allowed | 39 x 28 px |
| tap-target | shadcn.navigation-menu | docs | allowed | 133 x 36 px |
| tap-target | shadcn.navigation-menu | trigger | allowed | 148 x 36 px |
| tap-target | shadcn.ai.file-tree | r1 | allowed | 358 x 32 px |
| tap-target | shadcn.ai.file-tree | r2 | allowed | 342 x 32 px |
| tap-target | shadcn.ai.file-tree | r3 | allowed | 342 x 32 px |
| tap-target | shadcn.ai.file-tree | r4 | allowed | 358 x 32 px |
| tap-target | shadcn.ai.file-tree | r5 | allowed | 342 x 32 px |
| tap-target | shadcn.ai.file-tree | r6 | allowed | 326 x 32 px |
| tap-target | shadcn.ai.file-tree | r7 | allowed | 342 x 32 px |
| tap-target | shadcn.ai.context | trigger | allowed | 102 x 32 px |
| tap-target | shadcn.ai.inline-citation | trigger | allowed | 73 x 24 px |
| stretched-button | shadcn.ai.file-tree | r1 | allowed | 802 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r2 | allowed | 786 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r3 | allowed | 786 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r4 | allowed | 802 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r5 | allowed | 786 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r6 | allowed | 770 px wide (the full-width row) |
| stretched-button | shadcn.ai.file-tree | r7 | allowed | 786 px wide (the full-width row) |
| contrast | shadcn.ai.subagent | r1description | gap contrast-pending-step | 2.6:1 |
| tap-target | shadcn.ai.test-results | r1trigger | allowed | 170 x 20 px; floor 20 |
| tap-target | shadcn.ai.test-results | r3trigger | allowed | 166 x 20 px; floor 20 |
| tap-target | shadcn.ai.test-results | r8trigger | allowed | 249 x 20 px; floor 20 |
| tap-target | shadcn.ai.test-results | r11trigger | allowed | 188 x 20 px; floor 20 |
| tap-target | shadcn.ai.test-results | r14trigger | allowed | 210 x 20 px; floor 20 |
| tap-target | shadcn.ai.test-results | r17trigger | allowed | 189 x 20 px; floor 20 |
| tap-target | shadcn.ai.subagent | r1trigger | allowed | 217 x 20 px; floor 20 |
| tap-target | shadcn.ai.subagent | r3trigger | allowed | 239 x 20 px; floor 20 |
| tap-target | shadcn.ai.subagent | r5trigger | allowed | 330 x 20 px; floor 20 |
| tap-target | shadcn.ai.subagent | r7trigger | allowed | 219 x 20 px; floor 20 |
| overlap | shadcn.ai.test-results | r1line | allowed | 150 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r1trigger | allowed | 150 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r1chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r3line | allowed | 146 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r3trigger | allowed | 146 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r3chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r8line | allowed | 229 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r8trigger | allowed | 229 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r8chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r11line | allowed | 168 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r11trigger | allowed | 168 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r11chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r14line | allowed | 190 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r14trigger | allowed | 190 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r14chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r17line | allowed | 169 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r17trigger | allowed | 169 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.test-results | r17chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r1line | allowed | 197 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r1trigger | allowed | 197 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r1chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r3line | allowed | 219 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r3trigger | allowed | 219 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r3chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r5line | allowed | 310 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r5trigger | allowed | 310 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r5chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r7line | allowed | 199 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r7trigger | allowed | 199 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.subagent | r7chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| contrast | shadcn.ai.chat | kcode1 | allowed | 4.1:1 |
| contrast | shadcn.ai.chat | knum1 | allowed | 4.3:1 |
| tap-target | shadcn.ai.model-selector | attach | allowed | 32 x 32 px |
| tap-target | shadcn.ai.model-selector | modeltrigger | allowed | 92 x 32 px |
| tap-target | shadcn.ai.model-selector | efforttrigger | allowed | 148 x 32 px |
| tap-target | shadcn.ai.model-selector | send | allowed | 32 x 32 px |
| tap-target | shadcn.ai.prompt-input | attach | allowed | 32 x 32 px |
| tap-target | shadcn.ai.prompt-input | modeltrigger | allowed | 92 x 32 px |
| tap-target | shadcn.ai.prompt-input | efforttrigger | allowed | 148 x 32 px |
| tap-target | shadcn.ai.prompt-input | send | allowed | 32 x 32 px |
| overlap | shadcn.ai.chat | message | allowed | the addon lies over the bottom of the text area |
| overlap | shadcn.ai.chat | addon | allowed | the addon lies over the bottom of the text area |
| overlap | shadcn.ai.prompt-input | message | allowed | the addon lies over the bottom of the text area |
| overlap | shadcn.ai.prompt-input | addon | allowed | the addon lies over the bottom of the text area |
| overlap | shadcn.ai.model-selector | message | allowed | the addon lies over the bottom of the text area |
| overlap | shadcn.ai.model-selector | addon | allowed | the addon lies over the bottom of the text area |
| tap-target | shadcn.ai.chat | reset | allowed | 32 x 32 px |
| tap-target | shadcn.ai.chat | context | allowed | 32 x 32 px |
| tap-target | shadcn.ai.chat | send | allowed | 32 x 32 px |
| tap-target | shadcn.ai.chat | r1trigger | allowed | 98 x 20 px; floor 20 |
| tap-target | shadcn.ai.chat | r3trigger | allowed | 230 x 20 px; floor 20 |
| tap-target | shadcn.ai.chat | kcopy | allowed | 24 x 24 px |
| tap-target | shadcn.ai.chat | xqcopy | allowed | 28 x 28 px |
| tap-target | shadcn.ai.chat | xedit | allowed | 28 x 28 px |
| tap-target | shadcn.ai.chat | xcopy | allowed | 28 x 28 px |
| tap-target | shadcn.ai.chat | xgood | allowed | 28 x 28 px |
| tap-target | shadcn.ai.chat | xbad | allowed | 28 x 28 px |
| tap-target | shadcn.ai.chat | xretry | allowed | 28 x 28 px |
| overlap | shadcn.ai.chat | r1line | allowed | 78 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.chat | r1trigger | allowed | 78 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.chat | r1chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| overlap | shadcn.ai.chat | r3line | allowed | 210 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.chat | r3trigger | allowed | 210 x 20 px (the transparent trigger over its row) |
| overlap | shadcn.ai.chat | r3chevron | allowed | 16 x 16 px (the transparent trigger over its row) |
| contrast | shadcn.chart-area-axes | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plotyt0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plotyt1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-axes | plotyt2 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-axes | hrw | allowed | 22 px past the chart |
| overflow | shadcn.chart-area-axes | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-axes | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-axes | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-axes | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-axes | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-axes | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-axes | plotgr | allowed | 224 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-axes | plotov | allowed | 224 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-axes | plotpl | allowed | 224 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-default | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-default | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-default | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-default | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-default | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-default | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-default | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-default | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-default | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-default | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-default | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-default | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-default | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-default | plotf | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-default | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-default | plotk0 | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-default | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-default | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-gradient | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-gradient | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-gradient | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-gradient | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-gradient | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-gradient | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-gradient | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-gradient | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-gradient | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-gradient | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-gradient | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-gradient | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-gradient | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-gradient | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-gradient | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-gradient | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-legend | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-legend | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-legend | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-legend | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-legend | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-legend | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-legend | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-legend | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-legend | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-legend | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-legend | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-legend | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-legend | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-legend | legend | allowed | 252 x 28 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-legend | plotgr | allowed | 252 x 97 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-legend | plotlb | allowed | 252 x 28 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-legend | plotov | allowed | 252 x 97 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-legend | plotpl | allowed | 252 x 97 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-linear | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-linear | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-linear | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-linear | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-linear | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-linear | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-linear | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-linear | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-linear | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-linear | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-linear | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-linear | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-linear | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-linear | plotf | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-linear | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-linear | plotk0 | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-linear | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-linear | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-stacked | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-stacked | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-stacked | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-stacked | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-stacked | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-stacked | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-stacked | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-stacked | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-stacked | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-stacked | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-stacked | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-stacked-expand | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked-expand | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked-expand | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked-expand | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked-expand | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-stacked-expand | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-stacked-expand | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-stacked-expand | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-stacked-expand | plotgr | allowed | 248 x 111 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-stacked-expand | plotov | allowed | 248 x 111 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-stacked-expand | plotpl | allowed | 248 x 111 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-step | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-step | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-step | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-step | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-step | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-step | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-step | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-area-step | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-step | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-step | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-area-step | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-step | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-area-step | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-step | plotf | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-step | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-step | plotk0 | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-step | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-area-step | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-active | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-active | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-active | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-active | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-active | plott4 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-bar-active | plotgr | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-active | plotov | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-active | plotpl | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-default | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-default | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-default | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-default | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-default | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-default | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-bar-default | plotgr | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-default | plotov | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-default | plotpl | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-horizontal | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-horizontal | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-horizontal | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-horizontal | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-horizontal | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-horizontal | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-label | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-bar-label | plotgr | allowed | 276 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-label | plotov | allowed | 276 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-label | plotpl | allowed | 276 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-label | plotvl | allowed | 276 x 105 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-label-custom | plotn0 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-label-custom | plotn1 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-label-custom | plotn2 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-label-custom | plotn3 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-label-custom | plotn4 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-label-custom | plotn5 | allowed | 3.7:1 (light) |
| overflow | shadcn.chart-bar-label-custom | plotq1 | allowed | 18 px past the chart |
| overlap | shadcn.chart-bar-label-custom | plotpl | allowed | 260 x 155 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-label-custom | plottx | allowed | 260 x 155 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-mixed | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-mixed | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-mixed | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-mixed | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-mixed | plott4 | allowed | 3.1:1 (dark) |
| raw-colour | shadcn.chart | plotpb | allowed | the page's literal series colours |
| raw-colour | shadcn.chart | plotwb | allowed | the page's literal series colours |
| contrast | shadcn.chart | plott0 | allowed | 3.1:1 (dark, shadcn's own #666) |
| contrast | shadcn.chart | plott1 | allowed | 3.1:1 (dark, shadcn's own #666) |
| contrast | shadcn.chart | plott2 | allowed | 3.1:1 (dark, shadcn's own #666) |
| contrast | shadcn.chart | plott3 | allowed | 3.1:1 (dark, shadcn's own #666) |
| contrast | shadcn.chart | plott4 | allowed | 3.1:1 (dark, shadcn's own #666) |
| contrast | shadcn.chart | plott5 | allowed | 3.1:1 (dark, shadcn's own #666) |
| overlap | shadcn.chart | a1 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | a2 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | a4 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | legend | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | plotgr | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | plotlb | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | plotov | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | plotpl | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | t1 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | t2 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | t4 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overlap | shadcn.chart | w4 | allowed | layers of a plot, or an arrow on its panel, on purpose |
| overflow | shadcn.chart | w1 | allowed | 35 px (the word outside its cell, as shadcn's) |
| contrast | shadcn.chart-bar-multiple | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-multiple | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-multiple | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-multiple | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-multiple | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-multiple | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-bar-multiple | plotgr | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-multiple | plotov | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-multiple | plotpl | allowed | 266 x 115 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-negative | plotu0 | gap contrast-chart-grid | 1.8:1 (light, over a picture) |
| contrast | shadcn.chart-bar-negative | plotu1 | gap contrast-chart-grid | 1.8:1 (light, over a picture) |
| contrast | shadcn.chart-bar-negative | plotu2 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-negative | plotu3 | gap contrast-chart-grid | 1.8:1 (light, over a picture) |
| contrast | shadcn.chart-bar-negative | plotu4 | allowed | 3.7:1 (light) |
| contrast | shadcn.chart-bar-negative | plotu5 | gap contrast-chart-grid | 1.8:1 (light, over a picture) |
| overlap | shadcn.chart-bar-negative | plotgr | allowed | 266 x 145 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-negative | plotov | allowed | 266 x 145 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-negative | plotpl | allowed | 266 x 145 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-negative | plotv0 | allowed | 3 x 10 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-negative | plotv1 | allowed | 3 x 10 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-negative | plotvl | allowed | 266 x 145 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-bar-stacked | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-stacked | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-stacked | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-stacked | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-stacked | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-stacked | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-bar-stacked | legend | allowed | 266 x 28 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-stacked | plotgr | allowed | 266 x 87 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-stacked | plotlb | allowed | 266 x 28 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-stacked | plotov | allowed | 266 x 87 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-stacked | plotpl | allowed | 266 x 87 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-line-default | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-default | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-default | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-default | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-default | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-default | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-line-default | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-default | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-default | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-default | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-default | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-default | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-default | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-default | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-default | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-default | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-line-dots | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-line-dots | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-dots | plote0 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plote1 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plote2 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plote3 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plote4 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plote5 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-dots | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-dots | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-dots | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-dots | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-dots | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots | hx0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | hx1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | hx2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | hx3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | hx4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | hx5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots | plotd5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overflow | shadcn.chart-line-dots-colors | hrw | allowed | 29 px past the chart |
| overflow | shadcn.chart-line-dots-colors | plote0 | allowed | 6 px past the chart |
| overflow | shadcn.chart-line-dots-colors | plote1 | allowed | 6 px past the chart |
| overflow | shadcn.chart-line-dots-colors | plote2 | allowed | 6 px past the chart |
| overflow | shadcn.chart-line-dots-colors | plote3 | allowed | 6 px past the chart |
| overflow | shadcn.chart-line-dots-colors | plote4 | allowed | 6 px past the chart |
| overlap | shadcn.chart-line-dots-colors | plotgr | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots-colors | plotov | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots-colors | plotpl | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-dots-colors | hx0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | plotd0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | hx1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | plotd1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | hx2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | plotd2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | hx3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | plotd3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | hx4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-colors | plotd4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| contrast | shadcn.chart-line-label | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-label | plotu0 | gap contrast-chart-grid | 2.7:1, 2.5:1 (dark, over a grid line) |
| contrast | shadcn.chart-line-label | plotu2 | gap contrast-chart-grid | 1.7:1 (dark, over a grid line) |
| overflow | shadcn.chart-line-label | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-label | plote0 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plote1 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plote2 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plote3 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plote4 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plote5 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-label | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-label | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-label | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-label | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-label | plott5 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-label | plotv0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-label | plotv5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-label | plotgr | allowed | 252 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label | plotov | allowed | 252 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label | plotpl | allowed | 252 x 105 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label | hx0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | hx1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | hx2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | hx3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | hx4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | hx5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotd5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label | plotvl | allowed | 252 x 105 px covered (layers drawn in one box on purpose) |
| overflow | shadcn.chart-line-label-custom | hrw | allowed | 29 px past the chart |
| overflow | shadcn.chart-line-label-custom | plote0 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label-custom | plote1 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label-custom | plote2 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label-custom | plote3 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label-custom | plote4 | allowed | 4 px past the chart |
| overflow | shadcn.chart-line-label-custom | plotv0 | allowed | 22 px past the chart |
| overflow | shadcn.chart-line-label-custom | plotv4 | allowed | 16 px past the chart |
| overlap | shadcn.chart-line-label-custom | plotgr | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label-custom | plotov | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label-custom | plotpl | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-label-custom | hx0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotd0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | hx1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotd1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | hx2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotd2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | hx3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotd3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | hx4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotd4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-label-custom | plotvl | allowed | 228 x 131 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-line-linear | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-linear | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-linear | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-linear | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-linear | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-linear | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-line-linear | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-linear | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-linear | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-linear | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-linear | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-linear | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-linear | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-linear | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-linear | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-linear | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-line-multiple | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-multiple | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-multiple | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-multiple | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-multiple | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-multiple | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-line-multiple | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-multiple | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-multiple | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-multiple | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-multiple | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-multiple | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-multiple | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-multiple | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-multiple | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-multiple | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-line-step | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-step | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-step | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-step | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-step | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-step | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-line-step | hrw | allowed | 25 px past the chart |
| overflow | shadcn.chart-line-step | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-step | plott1 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-step | plott2 | allowed | 11 px past the chart |
| overflow | shadcn.chart-line-step | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-step | plott4 | allowed | 12 px past the chart |
| overflow | shadcn.chart-line-step | plott5 | allowed | 10 px past the chart |
| overlap | shadcn.chart-line-step | plotgr | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-step | plotov | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-step | plotpl | allowed | 252 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | text | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-donut-text | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-pie-label | words | allowed | 3.9:1 (dark, a card 326 px wide): not words over a sector. `check` samples the edge of the box of the value `200`, where that label's own leader line (chart-2) ends; the words stand on the card (17:1), as on shadcn's page |
| overlap | shadcn.chart-pie-label | lines | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label | words | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-custom | words | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-pie-label-list | words | gap contrast-chart-grid | 1.8:1 (light), 2.2:1 (dark), over a picture |
| overlap | shadcn.chart-pie-label-list | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-label-list | words | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-pie-legend | lg0t | allowed | 3.7:1 (light), 3.6:1 (dark) |
| contrast | shadcn.chart-pie-legend | lg1t | gap contrast-chart-grid | 2.8:1 (light, over a picture) |
| contrast | shadcn.chart-pie-legend | lg2t | gap contrast-chart-grid | 2.8:1, 2.9:1 (light, over a picture) |
| overflow | shadcn.chart-pie-legend | lg0d | allowed | 13 px past the chart |
| overflow | shadcn.chart-pie-legend | lg0t | allowed | 13 px past the chart |
| overflow | shadcn.chart-pie-legend | lg1d | allowed | 7 px past the chart |
| overflow | shadcn.chart-pie-legend | lg1t | allowed | 7 px past the chart |
| overflow | shadcn.chart-pie-legend | lg2d | allowed | 10 px past the chart |
| overflow | shadcn.chart-pie-legend | lg2t | allowed | 10 px past the chart |
| overflow | shadcn.chart-pie-legend | lg3d | allowed | 5 px past the chart |
| overflow | shadcn.chart-pie-legend | lg3t | allowed | 5 px past the chart |
| overflow | shadcn.chart-pie-legend | lg4d | allowed | 7 px past the chart |
| overflow | shadcn.chart-pie-legend | lg4t | allowed | 7 px past the chart |
| overlap | shadcn.chart-pie-legend | legend | allowed | 118 x 33 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | piebox | allowed | 118 x 33 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | ring | allowed | 118 x 118 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w0uc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w1lc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w1uc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w2lc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w2uc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w3lc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w3uc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w4lc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | w4uc | allowed | 118 x 59 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-legend | wedges | allowed | 118 x 118 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-separator-none | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w4lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-pie-simple | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-default | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-default | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-default | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-none | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-none | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-none | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-circle | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-circle | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-circle | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-circle-fill | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-circle-fill | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-circle-fill | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-circle-no-lines | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-circle-no-lines | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-circle-no-lines | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-custom | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-custom | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-custom | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-grid-fill | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-grid-fill | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-grid-fill | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-dots | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-dots | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-dots | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-lines-only | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-lines-only | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-lines-only | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-multiple | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-multiple | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-multiple | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-legend | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-legend | legend | allowed | 250 x 18 px covered (the legend sits over the chart's bottom edge, shadcn's `bottom: -10px` wrapper) |
| overlap | shadcn.chart-radar-legend | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-legend | grid | allowed | a literal # colour |
| overlap | shadcn.chart-radar-icons | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-icons | legend | allowed | 250 x 18 px covered (the legend sits over the chart's bottom edge, shadcn's `bottom: -10px` wrapper) |
| overlap | shadcn.chart-radar-icons | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radar-icons | grid | allowed | a literal # colour |
| contrast | shadcn.chart-radar-label-custom | cl3 | allowed | 3.7:1 (light, sampled over the chart's picture) |
| overlap | shadcn.chart-radar-label-custom | cl | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-label-custom | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-label-custom | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-radar-radius | axis | allowed | 3.6:1 (dark): the radius axis numbers lie over the polygons, as shadcn draws them |
| overlap | shadcn.chart-radar-radius | axis | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-radius | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radar-radius | poly | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | tracks | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w0lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-simple | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | grid | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w0lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w1lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w1uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w2lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w2uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w3lc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w3uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | w4uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-grid | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-radial-label | arcs | gap contrast-chart-grid | shadcn's own `fill-background` words on the bars' chart colours, 1:1 (light), 1.8:1 (dark); shown at rest since the review pass (they were 0 until the end of the motion, and 0 under reduced motion) |
| overlap | shadcn.chart-radial-label | arcs | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | tracks | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wr0 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wr1 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wr2 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wr3 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-label | wr4 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| raw-colour | shadcn.chart-radial-label | arcs | allowed | a literal # colour |
| overlap | shadcn.chart-radial-shape | discs | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-shape | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-shape | text | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-shape | tracks | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-shape | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overflow | shadcn.chart-radial-stacked | wr1 | allowed | a box turned about the chart's middle reaches past the chart's square (the wedge is clipped by its own half-disc boxes) |
| overlap | shadcn.chart-radial-stacked | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-stacked | text | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-stacked | w0uc | allowed | 250 x 125 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-stacked | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-stacked | wr1 | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-text | discs | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-text | ring | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-text | text | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-text | tracks | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-radial-text | wedges | allowed | 250 x 250 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-default | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-default | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-default | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-default | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-default | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-default | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-tooltip-default | hd | allowed | 128 x 66 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-default | plotov | allowed | 251 x 106 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-default | plotpl | allowed | 128 x 66 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-indicator-line | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-line | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-line | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-line | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-line | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-line | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-tooltip-indicator-line | hd | allowed | 13 px past the chart |
| overlap | shadcn.chart-tooltip-indicator-line | hd | allowed | 110 x 52 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-line | plotlb | allowed | 110 x 2 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-line | plotov | allowed | 160 x 56 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-line | plotpl | allowed | 110 x 52 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-indicator-none | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-none | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-none | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-none | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-none | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-indicator-none | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-tooltip-indicator-none | hd | allowed | 21 px past the chart |
| overlap | shadcn.chart-tooltip-indicator-none | hd | allowed | 102 x 46 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-none | plotlb | allowed | 102 x 8 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-none | plotov | allowed | 150 x 50 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-indicator-none | plotpl | allowed | 102 x 46 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-label-custom | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-custom | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-custom | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-custom | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-custom | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-custom | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-tooltip-label-custom | hd | allowed | 128 x 66 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-custom | plotov | allowed | 268 x 116 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-custom | plotpl | allowed | 128 x 66 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-label-formatter | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-formatter | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-formatter | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-formatter | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-formatter | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-formatter | plott5 | allowed | 3.1:1 (dark) |
| overlap | shadcn.chart-tooltip-label-formatter | hd | allowed | 123 x 62 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-formatter | plotov | allowed | 178 x 65 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-formatter | plotpl | allowed | 123 x 62 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-tooltip-label-none | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-none | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-none | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-none | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-none | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-label-none | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-tooltip-label-none | hd | allowed | 41 px past the chart |
| overflow | shadcn.chart-tooltip-label-none | plott1 | allowed | 2 px past the chart |
| overflow | shadcn.chart-tooltip-label-none | plott3 | allowed | 2 px past the chart |
| overlap | shadcn.chart-tooltip-label-none | hd | allowed | 83 x 9 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-none | plotlb | allowed | 83 x 22 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-none | plotov | allowed | 123 x 35 px covered (layers drawn in one box on purpose) |
| overlap | shadcn.chart-tooltip-label-none | plotpl | allowed | 83 x 9 px covered (layers drawn in one box on purpose) |
| contrast | shadcn.chart-area-icons | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-icons | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-icons | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-icons | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-icons | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-icons | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-dots-custom | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-advanced | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-formatter | plott5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott0 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-tooltip-icons | plott5 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-icons | hrw | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott1 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott2 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott4 | allowed | 10 px past the chart |
| overflow | shadcn.chart-area-icons | plott5 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | hrw | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote1 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote2 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote4 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plote5 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott1 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott2 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott4 | allowed | 10 px past the chart |
| overflow | shadcn.chart-line-dots-custom | plott5 | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-advanced | hd | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-formatter | hd | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | hd | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | plott0 | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | plott1 | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | plott2 | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | plott3 | allowed | 10 px past the chart |
| overflow | shadcn.chart-tooltip-icons | plott4 | allowed | 10 px past the chart |
| overlap | shadcn.chart-area-icons | legend | allowed | drawn over each other by design |
| overlap | shadcn.chart-area-icons | plotgr | allowed | drawn over each other by design |
| overlap | shadcn.chart-area-icons | plotlb | allowed | drawn over each other by design |
| overlap | shadcn.chart-area-icons | plotov | allowed | drawn over each other by design |
| overlap | shadcn.chart-area-icons | plotpl | allowed | drawn over each other by design |
| overlap | shadcn.chart-line-dots-custom | plotgr | allowed | drawn over each other by design |
| overlap | shadcn.chart-line-dots-custom | plotov | allowed | drawn over each other by design |
| overlap | shadcn.chart-line-dots-custom | plotpl | allowed | drawn over each other by design |
| overlap | shadcn.chart-line-dots-custom | hx0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd0 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | hx1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd1 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | hx2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd2 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | hx3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd3 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | hx4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd4 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | hx5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-line-dots-custom | plotd5 | allowed | 8 x 8 px: the hit box lies over the dot on purpose |
| overlap | shadcn.chart-pie-donut-active | ring | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w0uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w1lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w1uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w2lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w2uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w3lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w3uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w4lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | w4uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-donut-active | wedges | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | ring | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w0uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x0uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x1uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x2lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x2uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x3lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x3uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x4lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w1x4uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w2lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w2uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w3lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w3uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w4lc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | w4uc | allowed | drawn over each other by design |
| overlap | shadcn.chart-pie-stacked | wedges | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-advanced | hd | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-advanced | plotov | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-advanced | plotpl | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-formatter | hd | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-formatter | plotov | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-formatter | plotpl | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-icons | hd | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-icons | plotlb | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-icons | plotov | allowed | drawn over each other by design |
| overlap | shadcn.chart-tooltip-icons | plotpl | allowed | drawn over each other by design |
| raw-colour | shadcn.chart-line-dots-custom | plote0 | allowed | chart colour |
| raw-colour | shadcn.chart-line-dots-custom | plote1 | allowed | chart colour |
| raw-colour | shadcn.chart-line-dots-custom | plote2 | allowed | chart colour |
| raw-colour | shadcn.chart-line-dots-custom | plote3 | allowed | chart colour |
| raw-colour | shadcn.chart-line-dots-custom | plote4 | allowed | chart colour |
| raw-colour | shadcn.chart-line-dots-custom | plote5 | allowed | chart colour |
| contrast | shadcn.chart-bar-interactive | plot0t17 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot0t41 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot0t64 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot0t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot1t15 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot1t33 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot1t52 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot1t70 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot1t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t1 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t14 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t29 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t44 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t59 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t74 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot2t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t11 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t22 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t33 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t44 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t56 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t67 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t78 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot3t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t11 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t20 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t29 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t3 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t37 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t46 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t55 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t64 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t72 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t81 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot4t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t12 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t18 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t25 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t31 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t37 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t43 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t50 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t57 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t6 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t64 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t70 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t76 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t83 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot5t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t1 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t11 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t16 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t22 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t28 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t34 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t39 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t45 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t51 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t57 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t6 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t62 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t67 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t72 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t78 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t84 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-bar-interactive | plot6t90 | allowed, not read | 3.1:1 (dark) |
| overflow | shadcn.chart-bar-interactive | plot0t17 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot0t41 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot0t64 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot0t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot1t15 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot1t33 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot1t52 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot1t70 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot1t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t1 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t14 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t29 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t44 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t59 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t74 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot2t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t1 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t11 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t22 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t33 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t44 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t56 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t67 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t78 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot3t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t11 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t20 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t29 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t3 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t37 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t46 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t55 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t64 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t72 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t81 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot4t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t12 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t18 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t25 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t31 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t37 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t43 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t50 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t57 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t6 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t64 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t70 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t76 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t83 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot5t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t1 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t11 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t16 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t22 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t28 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t34 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t39 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t45 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t51 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t57 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t6 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t62 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t67 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t72 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t78 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t84 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-bar-interactive | plot6t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overlap | shadcn.chart-bar-interactive | plotgr | allowed | the grid under the series (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-interactive | plotpl | allowed | the grid under the series (layers drawn in one box on purpose) |
| overlap | shadcn.chart-bar-interactive | t1 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-bar-interactive | t2 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-bar-interactive | tot0 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-bar-interactive | tot1 | allowed | the tab laid over its total (the tab is the cell) |
| contrast | shadcn.chart-line-interactive | plot0t17 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot0t41 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot0t64 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot0t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot1t17 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot1t34 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot1t52 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot1t70 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot1t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t1 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t15 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t29 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t44 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t59 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t74 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot2t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t10 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t21 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t32 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t43 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t55 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t66 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t77 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot3t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t11 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t20 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t29 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t3 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t37 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t46 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t55 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t64 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t72 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t80 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot4t90 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t13 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t19 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t26 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t32 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t38 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t44 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t51 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t58 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t64 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t7 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t70 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t76 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t83 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot5t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t1 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t11 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t16 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t22 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t28 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t34 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t39 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t45 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t51 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t57 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t6 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t62 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t67 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t72 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t78 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t84 | allowed, not read | 3.1:1 (dark) |
| contrast | shadcn.chart-line-interactive | plot6t90 | allowed, not read | 3.1:1 (dark) |
| overflow | shadcn.chart-line-interactive | plot0t17 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot0t41 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot0t64 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot0t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot1t17 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot1t34 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot1t52 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot1t70 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot1t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t1 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t15 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t29 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t44 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t59 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t74 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot2t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t10 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t21 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t32 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t43 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t55 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t66 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t77 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot3t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t11 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t20 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t29 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t3 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t37 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t46 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t55 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t64 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t72 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t80 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot4t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t1 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t13 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t19 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t26 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t32 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t38 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t44 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t51 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t58 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t64 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t7 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t70 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t76 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t83 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot5t90 | allowed | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t1 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t11 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t16 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t22 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t28 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t34 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t39 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t45 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t51 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t57 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t6 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t62 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t67 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t72 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t78 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t84 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overflow | shadcn.chart-line-interactive | plot6t90 | allowed, not read | 8 to 16 px past its band (label wider than the band it is centred on) |
| overlap | shadcn.chart-line-interactive | plotgr | allowed | the grid under the series (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-interactive | plotpl | allowed | the grid under the series (layers drawn in one box on purpose) |
| overlap | shadcn.chart-line-interactive | t1 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-line-interactive | t2 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-line-interactive | tot0 | allowed | the tab laid over its total (the tab is the cell) |
| overlap | shadcn.chart-line-interactive | tot1 | allowed | the tab laid over its total (the tab is the cell) |
| contrast | shadcn.chart-area-interactive | plot0x0t17 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x0t34 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x0t52 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x0t69 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x0t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t15 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t23 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t31 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t39 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t47 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t56 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t64 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t7 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t72 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t80 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot0x1t90 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x0t10 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x0t16 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x0t22 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x0t30 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x0t4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t11 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t14 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t17 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t20 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t23 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t26 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t30 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot1x1t8 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x0t1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x0t3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x0t5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x0t7 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t1 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t2 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t3 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t4 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t5 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t6 | allowed | 3.1:1 (dark) |
| contrast | shadcn.chart-area-interactive | plot2x1t7 | allowed | 3.1:1 (dark) |
| overflow | shadcn.chart-area-interactive | plot0x0t17 | allowed | 18 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x0t34 | allowed | 17 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x0t52 | allowed | 21 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x0t69 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x0t90 | allowed | 34 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t15 | allowed | 18 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t23 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t31 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t39 | allowed | 17 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t47 | allowed | 20 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t56 | allowed | 21 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t64 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t7 | allowed | 15 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t72 | allowed | 18 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t80 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot0x1t90 | allowed | 34 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x0t10 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x0t16 | allowed | 18 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x0t22 | allowed | 18 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x0t30 | allowed | 34 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x0t4 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t11 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t14 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t17 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t2 | allowed | 15 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t20 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t23 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t26 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t30 | allowed | 34 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t5 | allowed | 16 px past its place |
| overflow | shadcn.chart-area-interactive | plot1x1t8 | allowed | 15 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x0t1 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x0t3 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x0t5 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x0t7 | allowed | 34 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t1 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t2 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t3 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t4 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t5 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t6 | allowed | 19 px past its place |
| overflow | shadcn.chart-area-interactive | plot2x1t7 | allowed | 34 px past its place |
| overlap | shadcn.chart-area-interactive | legend | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot0d0k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot0d1k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot0d2k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot0f | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot1d0k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot1d1k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot1d2k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot1f | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot2d0k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot2d1k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot2d2k | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plot2f | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plotgr | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plotls0 | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plotls1 | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plotls2 | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | plotpl | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | selectb | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | selectc | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-area-interactive | selectv | allowed | layers drawn in one box on purpose, and the Select's button over its words |
| overlap | shadcn.chart-pie-interactive | p0ring | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0text | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w0uc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w1uc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w2lc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w2uc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w3lc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w3uc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w4lc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | p0w4uc | allowed | the swept panel's layers drawn in one box on purpose |
| overlap | shadcn.chart-pie-interactive | selectb | allowed | the Select's button laid over its words and chevron |
| overlap | shadcn.chart-pie-interactive | selectc | allowed | the Select's button laid over its words and chevron |
| overlap | shadcn.chart-pie-interactive | selectv | allowed | the Select's button laid over its words and chevron |
| overlap | shadcn.chart-pie-interactive | wedges | allowed | the swept panel's layers drawn in one box on purpose |
| tap-target | shadcn.chart-pie-interactive | selectb | allowed | 128 x 34 |

### Nova

Rows that differ from the table above in Nova (`@culmjs/ui-shadcn/nova`); every other row holds. Added: the Avatar's `after:` ring (the Edge node) over its fill; `text-destructive` on `bg-destructive/10` (badge, button, button group: 3.8:1); the alert's xs action (24 px). The disabled input group reads lower than New York's: shadcn dims the group and its addon both.

| rule | block | part | status | measured |
| --- | --- | --- | --- | --- |
| contrast | shadcn.command | ph | allowed | 3.6:1 |
| overlap | shadcn.avatar | ring | allowed | 32 x 32 and others |
| overlap | shadcn.avatar-group | f1 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | f2 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | f3 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r1 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r2 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r3 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.message | fb | allowed | 32 x 32 px |
| overlap | shadcn.message | fb2 | allowed | 32 x 32 px |
| overlap | shadcn.message | ring | allowed | 32 x 32 px |
| overlap | shadcn.message | ring2 | allowed | 32 x 32 px |
| contrast | shadcn.badge | label | allowed | 3.8:1 |
| contrast | shadcn.badge | link | allowed | 3.8:1 |
| contrast | shadcn.button | $root | allowed | 3.8:1 |
| contrast | shadcn.button-group | b1 | allowed | 3.8:1 |
| contrast | shadcn.button-group | b2 | allowed | 3.8:1 |
| contrast | shadcn.button-group | b3 | allowed | 3.8:1 |
| tap-target | shadcn.alert | actionbutton | allowed | 49 x 24 px |
| contrast | shadcn.code-block | code | not here | New York only |
| contrast | shadcn.code-block | label | not here | New York only |
| contrast | shadcn.code-block | num1 | not here | New York only |
| contrast | shadcn.code-block | num4 | not here | New York only |
| contrast | shadcn.code-block | num5 | not here | New York only |
| contrast | shadcn.code-block | num10 | not here | New York only |
| contrast | shadcn.code-block | num11 | not here | New York only |
| contrast | shadcn.code-block | num12 | not here | New York only |
| raw-colour | shadcn.toggle | icf | not here | New York only |
| contrast | shadcn.input-group | action | gap contrast-disabled-addon | 1.3 to 1.5:1 |
| contrast | shadcn.input-group | addon | gap contrast-disabled-addon | 1.3 to 1.5:1 |
| contrast | shadcn.ai.chat | knum1 | not here | New York only |
| tap-target | shadcn.badge | link | allowed | 55 x 20 px; floor 20 |
| tap-target | shadcn.dialog | close | not here | New York only (28 or 32 px here) |
| tap-target | shadcn.sheet | close | not here | New York only (28 or 32 px here) |

### Rhea

Rows that differ from the table above in Rhea (`@culmjs/ui-shadcn/rhea`); every other row holds. Added: what Nova adds, and muted-foreground on the filled field, `bg-input/50` (input group, select placeholder, scroller value: 4.1 to 4.2:1); sidebar-07's clip layer over its rounded two-line rows.

| rule | block | part | status | measured |
| --- | --- | --- | --- | --- |
| contrast | shadcn.command | ph | allowed | 3.6:1 |
| overlap | shadcn.avatar | ring | allowed | 32 x 32 and others |
| overlap | shadcn.avatar-group | f1 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | f2 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | f3 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r1 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r2 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.avatar-group | r3 | allowed | 32 x 32, 24 x 24, 40 x 40 px |
| overlap | shadcn.message | fb | allowed | 32 x 32 px |
| overlap | shadcn.message | fb2 | allowed | 32 x 32 px |
| overlap | shadcn.message | ring | allowed | 32 x 32 px |
| overlap | shadcn.message | ring2 | allowed | 32 x 32 px |
| contrast | shadcn.badge | label | allowed | 3.8:1 |
| contrast | shadcn.badge | link | allowed | 3.8:1 |
| contrast | shadcn.button | $root | allowed | 3.8:1 |
| contrast | shadcn.button-group | b1 | allowed | 3.8:1 |
| contrast | shadcn.button-group | b2 | allowed | 3.8:1 |
| contrast | shadcn.button-group | b3 | allowed | 3.8:1 |
| tap-target | shadcn.alert | actionbutton | allowed | 53 x 24 px |
| contrast | shadcn.input-group | addon | allowed, gap contrast-disabled-addon | 4.1:1; 1.8 to 2.5:1 disabled |
| contrast | shadcn.input-group | action | allowed, gap contrast-disabled-addon | 4.1:1; 1.8 to 2.5:1 disabled |
| contrast | shadcn.select | ph | allowed | 4.1:1 |
| contrast | shadcn.message-scroller | extra | allowed | 4.2:1 |
| overlap | shadcn.sidebar-07 | teamcl | allowed | 239 x 48 px |
| overlap | shadcn.sidebar-07 | usercl | allowed | 239 x 48 px |
| overlap | shadcn.sidebar-07 | userbx | not here | New York only |
| raw-colour | shadcn.toggle | icf | not here | New York only |
| tap-target | shadcn.badge | link | allowed | 55 x 20 px; floor 20 |
| tap-target | shadcn.dialog | close | not here | New York only (28 or 32 px here) |
| tap-target | shadcn.sheet | close | not here | New York only (28 or 32 px here) |

## Charts

The 70 chart demos (`new-york-v4/charts/*.tsx`), one kit block each of shadcn's name (`shadcn.chart-area-default`), from one table of rows (`src/blocks/chart-rows.ts`). New York only: the site shows charts in no other style. Reference pages: `reference/shadcn/chart-*.html`, generated by `gate/build-chart-reference.ts` from `reference/charts/live-capture.json`, which holds each demo's card as ui.shadcn.com rendered it (Chromium, 2026-12-19, at a 448 and a 342 px viewport, 2.8 s after load, the DOM unedited). recharts is not installed: the geometry is `src/blocks/chart-geometry.ts`, checked number by number against the capture. Colours are the site's blue ramp (`CHART_COLOURS`) over shadcn's neutral theme. The kit's `shadcn-neutral` Look has the same ramp as its `chart-1..5`, a chosen difference from shadcn's registry, which gives a neutral project greys (`reference/shadcn-themes/neutral.theme.css` keeps them): the website shows blue, and the owner chose the website (2026-12-27; `scripts/parity/build-themes.mjs`, `NEUTRAL_CHARTS`). The axis labels are `#666` in both schemes (read live: ui/chart.tsx's selector finds no text in recharts 3). 19 demos are built; the other 51 are rows to add. `shadcn.chart`'s previews (the component page, not the demos) are `reference/shadcn/chart-page-<look>.html`, from `reference/charts/page-capture.json`: the chart box itself of each preview of ui.shadcn.com/docs/components/base/chart at 448 and 342 px (Chromium, 2026-12-28), `gate/build-chart-reference.ts previews`; `__browser__/exact-chart-page.spec.ts` compares them.

**shadcn.select.** `shadcn.select`'s reference pages are `select.html` (the trigger's states) and `select-open.html` (the list over the trigger and under it), made by `build-style-reference.ts <style> select select-open` (`pages-select.ts`), New York's from `registry/new-york-v4/ui/select.tsx`. Measured on the live Nova page 2026-12-28 (1280 px): trigger 192 x 32 (sm 28), items 28, label 24, separator 9, the list's left edge 1 px in from the trigger's, the chosen item's middle on the trigger's; `alignItemWithTrigger={false}`: 4 px under, opening 100 ms.

## Gaps

Core (beta10 952ca886) cannot express the cells below. Each keeps the block at its closest form, has a `test.todo` named `gap <name>` in its `packages/shadcn/__browser__/exact-<component>.spec.ts` (`check.spec.ts` for edited-allows and the contrast-* gaps, `weight.spec.ts` for page-css-ceiling), and a line under "Core next steps carried from the UI kit" in the stable plan. Counts are pixels over the noise floor (Δ > 2) at 1280, 834 and 390 px alike, `shadcn.button` at size default.

- **theme-brand-contrast.** core paints a plain link and a button's 2 px focus outline in the Look's brand; shadcn paints a link in the foreground colour and a focused button has no outline (its ring only). That is so in all 26 Looks (under shadcn-blue: a `#1447e6` link, and a 2 px `#1447e6` outline over the 3 px ring on a focused button). The outline half is closed: a focused control takes `outline: 'none'` (gap `outline-none` names what is left). Besides, core's `checkLook` refuses a brand under 4.5:1 on the Look's background; shadcn's primary is under it in dark for 15 colour themes and in light for lime and yellow, so those 17 Looks set the brand to the first colour of the theme that passes (`THEME_BRANDS`, `THEME_BRAND_FROM`; not the nearest) while `shadcn-primary` stays shadcn's: a button, badge, checkbox and switch are exact. Closes when core lets a Look set the link colour and the focus outline apart from brand. `test.todo` in `__tests__/themes.spec.ts`.
- **theme-base-colour.** shadcn's create page lets each of the 17 colour themes sit on any of the 7 base colours (`getThemesForBaseColor`, `buildRegistryTheme`, `registry/config.ts`; 119 combinations). The kit has the 17 on neutral only. `menuAccent` bold and `chartColor` are not Looks either. `test.todo` in `__tests__/themes.spec.ts`.
- **calendar-static.** Without the script the block is the month its settings name: today is not marked, the month cannot change, no day can be chosen, nothing posts. Right to left is drawn mirrored (a flipped table with each cell flipped back, rows ordered by css `order`: the tree keeps reading order), so that nothing turns when the module starts. The looks `basic`, `demo`, `rtl`, `time` and `presets` follow the visitor's date, as shadcn's demos do, so without the script they show no month and post nothing.
- **calendar-example-year.** shadcn's `range`, `custom-days`, `booked-dates` and `week-numbers` demos stand in the visitor's year; these looks keep January 2026 (`custom-days` December 2025), so that the month shows without script. To follow the year write `MM-DD` in the setting (`selected`: `01-12/02-11`); a day that month lacks chooses nothing.
- **calendar-edited-allows.** A calendar whose setting redraws it (any but the form field name) is not "as inserted" to core, so no allow covers it and `culm check` reports its 32 px tap targets and exits 1; the site still builds. As gap chart-edited-allows. Core ask: count what a settings function wrote as inserted.
- **calendar-css.** A calendar takes 9,000 to 11,000 bytes of the page's 16,000 (a class of about 450 B for each look a day can take). A second one of the same look adds next to nothing; with a card, a button and an input beside it, one day or a range fits (13,400 to 16,000 B) and custom days do not (17,500 to 18,500 B; `limits.css` 20000). Ten looks (about 33 KB) do not fit on one page.
- **calendar-time-field.** Core has no `time` field, so the time footer draws the words and the script puts a browser time field in their place. Core ask: `time` among a field's inputs.
- **carousel-drag.** No mouse drag, no touch swipe, no wheel and no arrow keys. A native `overflow: scroll-x` + `snap` strip would give swipe, wheel and keys, but Previous and Next need core's `scrollTo`, which calls `scrollIntoView` with `block: "start"` and moves the page (measured: a page at 600 px goes to 700 px). Core ask: `scrollTo` with `block: "nearest"` (or `scrollBy`), `snap` on y, a scroll-position trigger. Mouse drag stays a gap.
- **carousel-disabled.** The end button is a faded box, not a `disabled` button: not focusable and not pressable, as shadcn's, but a screen reader does not read it as disabled (core has no `disabled` on a button and a state cannot set a prop).
- **carousel-responsive-basis.** The docs' `md:basis-1/2 lg:basis-1/3` change the slides in view with the width; the size, spacing and vertical looks draw the `lg` value at every width (the stops and the end buttons depend on the number in view, and a state's values are fixed).
- **carousel-ease.** Embla scrolls with a friction model of about 600 ms; core has no such curve, so the strip eases out in 500 ms.
- **carousel-api-plugin.** SetApi (a "Slide 1 of 5" line), opts (loop, align) and autoplay need a script and a timer.
- **carousel-surface-depth.** The carousel is 8 levels deep and a page root makes 9; a surface profile stops at 8, so no surface can insert it. Placement from the end (1.15), optional parts (1.16) and the scroll decls (1.17) change none of what makes the depth.
- **toast-stack.** Toasts behind the front one peek 12 px and shrink 10% each, and a hover expands them; the kit shows one toast per block. Core 1.16 could draw static copies, but a stack only exists when several toasts are fired, no docs example fires more than one, and each copy is a full toast (8.6 KB of the 16,000 B page).
- **toast-timer.** No auto-dismiss (5 s, sonner 4 s), no swipe, no pause on hover: a trigger has no time event, and a layer closes only by a native command a click gives. Core ask: a time trigger (`after`, in ms) or a `close` any trigger can give. The X and the action hide it.
- **toast-promise.** `toast.promise` moves one toast from loading to success; it needs the same missing time event, and a motion cannot hide a node, so the kit draws either state and nothing moves it.
- **toast-ease.** Base UI's toast slides on `cubic-bezier(0.22,1,0.36,1)`; core's `transition.ease` takes only smooth, out, in-out, spring, linear and sine, so the kit uses `out` over the same 500 ms.
- **sonner-stack.** Sonner's stack, expand on hover, swipe, rich colours and theme prop are not drawn; one toast per block (the six positions are a setting, `position`).
- **sonner-ease.** Sonner slides 400 ms on CSS `ease`, `cubic-bezier(0.25,0.1,0.25,1)`; the kit uses `smooth` over the same 400 ms (the same root as `dialog-ease-curve`: core has no CSS `ease`).
- **status-icon-aa.** The status icons of the toast and the sonner differ from shadcn's by 12 to 22 pixels over the limit: core's `shape` draws butt caps and miter joins where lucide has round ones, and core's icon set has no circle-check, triangle-alert or octagon-x. Core ask: `linecap` and `linejoin` on a shape's stroke. Pinned: success 16, info 12, warning 13, error 22 (the same at every width, light and dark).
- **shape-stroke-caps.** The stroked icons of `shadcn.toggle` and `shadcn.toggle-group` differ from lucide's by a few edge pixels: a core `shape` stroke has butt caps and miter joins and no setting for them (the same root as `status-icon-aa`). Icons made of straight lines are drawn as filled outlines and are exact; the bold icon and the pressed, filled bookmark are left. Pinned: the bookmark 12 px in Rhea, 12 light and 14 dark in New York, 0 in Nova; the group's outline joined items 18 to 26, its vertical cell 22 to 28 (Nova) and 11 to 13 (Rhea, focus), New York's spaced item 12. Core ask: `linecap` and `linejoin` on a shape's stroke. `test.todo` in `exact-toggle.spec.ts`. The navigation menu's chevron (two filled capsules, since a button cannot hold an `icon` node) is 14 pixels over in the closed menu and the trigger, and the drawer's plus icon 2 to 4 (`drawer-chart-aa`). The refresh icon of `shadcn.input-otp`'s form look: 31 to 33 pixels in Nova, 87 to 88 in New York and Rhea, all of that look's difference. `shadcn.data-table`'s two button icons (the Columns chevron and Email's arrows) are filled outlines and still differ by 23 or 24 px at every width; `exact-data-table*.spec.ts` pins 24 and proves with the icons hidden that nothing else differs. `shadcn.message-scroller`'s rotate-cw stays a stroke (an arc): up to 13 px, pinned in `exact-message-scroller*.spec.ts`, exact with the icons hidden.
- **toggle-pressed.** Core writes `aria-expanded` on a toggle; shadcn has `aria-pressed` (Base) or `data-state` (Radix). `test.todo` in `exact-toggle.spec.ts`.
- **toggle-transition-property.** New York's toggle and group item ease `color` and `box-shadow` only, so their fill changes at once; core cannot list properties, so the kit's fill eases over 150 ms too. Nova and Rhea ease the fill in shadcn as well. `test.todo` in `exact-toggle.spec.ts`.
- **toggle-group-deselect.** In the `single` look a pressed item cannot be pressed again to turn it off. `test.todo` in `exact-toggle-group.spec.ts`.
- **toggle-group-font-weight-selector.** Shadcn's demo is four 64 px squares of two lines (Aa at 24 px in its weight, the weight's name at 12 px) in a Field; the `weights` look is three large outline items, each in its own weight, because a button holds one line in one size. `test.todo` in `exact-toggle-group.spec.ts`.
- **tabs-inactive-ring.** Only the first tab's focus ring is checked: the arrow keys that move focus between tabs are core beta.10 Task 1.35, which is not in this pack. `test.todo` in `exact-tabs.spec.ts`.
- **tabs-demo-card-panels.** Shadcn's demo panels are Cards holding a form; the kit's panel is a text. `test.todo` in `exact-tabs.spec.ts`.
- **tabs-attribute-names.** Radix writes `data-state` and Base `data-active`; core writes `aria-selected` and a roving tabindex. The disabled tab is drawn as shadcn's (half opaque, not clickable, not focusable), but it is a row with a text, with no `role=tab` and no `aria-disabled`: core refuses a tab that sets nothing. `test.todo` in `exact-tabs.spec.ts`.
- **slider-thumb.** Core's range thumb has a fixed 2 px brand ring where shadcn's has a 1 px `border-primary` (Nova `border-ring`), `shadow-sm` (Rhea `shadow-md` and a 1 px `ring-black/10`), a 4 px ring on hover and focus-visible (3 px in Nova) and `transition-[color,box-shadow]` for its fade; `mark` takes a colour and a size only (hover cells 218 to 303 px over). Fixed by a thumb border, shadow and hover/focus layer.
- **slider-live-fill.** The slider's filled part is a `gradient` on the track whose stops the `value` setting sets (`stops.1.at`, `stops.2.at`). It is static: dragging the thumb does not move it, and the stops are percentages of the track, so it is right only for `min` 0 and `max` 100. A hard stop on a half pixel also moves the New York disabled cell by 2 px between widths (145 at 390, 143 at 834 and 1280). Fixed by core: a CSS-only fill on a drawn range (`::-moz-range-progress`, and for WebKit a thumb `box-shadow: -100vw 0 0 100vw <fill>` with `overflow: hidden` on the input).
- **switch-focus-edge.** Shadcn's focus-visible track has a 1 px `border-ring` edge in the border's place. A border drawn on focus would move the thumb (core's 1 px padding comes on top of it; `borderWidth: 0` makes the rest cells exact), so the kit draws the edge as an inset outline (`focus.outline` 1 px, `offset: -1`), one pixel inside where shadcn's is: the focus cells are 46 to 91 px over in light (New York unchecked 57, checked 91, invalid 55, `sm` 46, `sm` checked 72). Nova's invalid cell draws its destructive 1 px border with core's padding on top, so its thumb sits 2 px in (74 px over at rest and hover) and its focus cell is as its rest cell (74 light, 355 dark), with the outline kept for focus taken off the kit's page (gap invalid-focus-outline). Fixed by an outline offset that reaches the border-box edge, or a border that does not take the padding.
- **switch-border.** Rhea's switch: `border-2` is core's 1 px border plus its 1 px padding, so the thumb's inset is right (2 px); what core cannot draw is the thumb's `shadow-sm` (a `mark` takes no shadow). The limit is core's padding on top of any border, not the width of the border. Rhea's cells (light): unchecked 99 at rest and hover, 191 on focus; checked 91, 93 on focus; disabled 53; invalid 100 (the thumb's `shadow-sm` alone: the unchecked invalid track keeps its clear edge, as shadcn's does); `sm` 70, 137 on focus; `sm` checked 65. Dark: unchecked 32, 144 on focus; checked 332; disabled inside the limit; invalid 140; `sm` 29, 122; `sm` checked 211.
- **switch-thumb-dark.** Shadcn's dark checked thumb is `primary-foreground`; the kit has `background` (a few levels in the neutral bases, a lot in the 17 colour looks, whose `primary-foreground` is a light tint). The unchecked thumb is one near-white literal (`#fffffff9`), shadcn's in both schemes. A `dark` layer on the thumb's `mark` would repaint the unchecked thumb too, because core writes `checked` before `dark` at the same weight and has no checked layer that holds a dark value. Needs core: a checked layer written after `dark` (or `darkChecked`).
- **switch-label-size.** The switch row's font is 16 px so that core's `1.15em` track is shadcn's 18.4 px (a field takes no fractional height; 18 px is 1,364 px over at every cell); shadcn's Label is 14 px, so the words beside the switch are 16 px where the checkbox and radio rows' are 14 (no exact cell sees it: they blank the label). Fixed by a fractional height on a tick control or a control font size apart from the row's.
- **checkbox-transition-shadow.** Shadcn's New York checkbox and Rhea's `.cn-checkbox` are `transition-shadow`: only the focus ring eases, the fill and border change at once. Core's `transition.what` has no `shadow` choice, so the kit writes `all` 150 ms and the fill fades (a deliberate difference, kept). Nova's `transition-colors` matches. Fixed by a per-property transition.
- **radio-dot-snap.** Shadcn's New York radio dot is an svg circle (CircleIcon, 7.33 px: an anti-aliased disc of about 7.2 px); Chrome paints a css box at a pixel-snapped size, so the kit's dot is about 8 px with edges anti-aliased by its `border-radius`, and a mark of 7.33, 7.5 or 8 reads the same. The dot's ring is the only part that differs: 34 px over light, 36 dark at every width and run (34 and 37 with invalid). Nova and Rhea draw a different indicator and are exact.
- **embedded-control-style (built; not a gap).** Closed 2026-12-19 by W3 e1. The form, the dialog, the input group and the field layout take the style's text control and field parts; `style-controls.spec.ts` keeps the list, now empty.
- **table-row-expanded.** Every TableRow (New York, Nova, Rhea) carries `has-aria-expanded:bg-muted/50`: a row holding an open trigger takes the hover fill (the table-actions example). Core's `has` (1.27) is a compile-time match on a direct child's or sibling's kind, not a runtime descendant state, so a row never takes it. No cell of the table page holds a trigger, so no pixel shows it. Specs: `exact-table.spec.ts`, `exact-table.{nova,rhea}.spec.ts` (todo). Needs core: a layer that reads a descendant's `aria-expanded`, or the popup lane's open state.
- **accordion-trigger-border.** Nova's trigger has `border border-transparent` and `focus-visible:border-ring`, a 1 px ring-coloured border inside the 3 px ring. A summary has no border decl and a shadow layer has no inset, so focus draws the 3 px ring only (about 2.6k px over in each Nova focus cell: 2616 light, 2614 dark at 1280 px). Needs core: an inset shadow layer or a summary border. `test.todo` in `exact-accordion.nova.spec.ts`.
- **embedded-button-style (built; not a gap).** A block that draws a button takes the style's button (`buttonKit(style).styleOf`). The Nova and Rhea button takes core's `bgClip: 'padding'` (beta10 1.36, pack 1ef1d153, closed 2026-12-19 by W3 g1), and the last six blocks (button-group, collapsible, empty, item, item-group, pagination) were converted by W3 e2. `__tests__/styles.spec.ts` keeps the guard: `EMBED_NEW_YORK` is empty, so a block whose `button` node lacks Nova's `start` layers, or has a New York-only height, fails. The `test.todo` is gone.
- **style-font.** Nova names Geist and Rhea Inter. The gate draws both pages in the system stack (core's font list has Inter and no Geist, and a reference page that names a font draws differently on a machine that has it), so text widths in Nova and Rhea are not the live site's. Every block in both styles has it (including progress's labelled form and the marker); `test.todo('gap style-font ...')` in `exact-button.nova.spec.ts`, `exact-button.rhea.spec.ts` and the two card specs.
- **dark-after-state.** A node's `dark` layer is written after its `hover` and `focus` layers at the same weight (`compile/styles.js`), so a property set in `dark` cannot also change on hover or focus in dark. shadcn writes `dark:bg-input/30` with `dark:hover:bg-input/50`, `hover:bg-accent` with `dark:hover:bg-accent/50`, and `focus-visible:ring-destructive/20` with `dark:focus-visible:ring-destructive/40`. New York's outline button now draws `dark:hover:bg-input/50` through core's `darkHover` layer (the dialog, alert dialog, button group and pagination outline cells are exact in dark hover); the ghost button and the other cases below still have the gap. Closest form: the dark rest is exact (the `dark` layer holds the dark background) and the hover layer holds the light hover. The failed control of the form look `with-error` (`exact-form-error.spec.ts`) has it: 7,653, 4,977 and 2,313 px over in dark focus-visible at 1280, 834 and 390 px. `shadcn.dialog`'s trigger is the outline button: its dark hover is 3,726 px over at 1280, 834 and 390 px (Task 10). `shadcn.collapsible`'s trigger is the ghost button: its dark hover is 972 px over at 1280, 834 and 390 px. `shadcn.alert-dialog`'s Cancel and trigger are the outline button: the dark hover is 2,618 px over at Cancel at 1280 and 834 px and 10,844 at 390 (the button is full width there), and 3,759 at the trigger (Task 10). login-01's provider button in New York (the outline button, `dark:hover:bg-input/50`): the dark hover cell is 11,485 px over (`exact-login-01.spec.ts`, pinned); Nova and Rhea (core's `darkHover` layer) are exact.
  - outline, dark, hover: 2562 px over (dark hover shows no change).
  - ghost, dark, hover: 2534 px over.
  - destructive, dark, focus-visible (ring only, outline removed): 721 px over (the ring is the light one, `destructive/20`).
  - alert dialog Continue, destructive (`shadcn.alert-dialog`, setting `actionVariant`), dark, focus-visible (ring only, outline removed): 817 px over at 1280 and 834 px, 2,113 at 390 px (the ring is the light one, `destructive/20`); the rest and hover cells are exact.
  - badge, destructive as an `<a>`, dark, hover: 1048 px over (dark hover shows no change). In shadcn `[a&]:hover:bg-destructive/90` is an element selector (`a.cls:hover`) and outweighs `dark:bg-destructive/60` (`.cls:is(.dark *)`), so a link badge shows the 90% fill in dark; as a `<span>` it never hovers. Unlike the button, whose dark `bg-destructive/60` is written after its hover class. A dark layer is written after the hover layer here.
  - badge, destructive as an `<a>`, dark, focus-visible (ring only, outline removed): 495 px over (the ring is the light one, `destructive/20`, not `destructive/40`).
  - button group, outline buttons, dark, hover (`shadcn.button-group`, looks `default`, `vertical`, `text`, `vertical-text`): the button's own gap, the same at 1280, 834 and 390 px. Per button, pixels over: horizontal 2,792 (first), 2,578 (middle), 2,723 (last); vertical 2,792, 2,831, 2,798; after the text box 2,146 (horizontal) and 2,246 (vertical). Light is exact in every cell, and the secondary and default groups are exact in both schemes. Other design tried: a per-scheme palette fill, which needs no `dark` layer (the rest fill `background` in light and `input/30` in dark as one entry, the hover fill `accent` in light and `input/50` in dark as another): it needs two palette slots and the palette is at core's cap of 32 (`styles.colors` is capped at `MAX_EACH`, `style/siteStyles.js`), so it cannot be added; a `dark` layer on the hover (core has no dark-and-hover layer: the layers are base, tablet, phone, hover, focus, dark, written in that order, `compile/styles.ts` 1177).
  - pagination, ghost and outline links, dark, hover (`shadcn.pagination`): the button's own gap, the same at 1280 and 834 px (Previous 3,412, a ghost number 1,233, the active outline number 1,217, Next 2,550 px over) and at 390 px (Previous and Next 1,392, a ghost number 1,233, the active number 1,218). Light is exact in every cell but the chevron's hover on Previous and Next (pagination-chevron-hover, 28 px). Previous and Next are the ghost button itself and take the same two layers (`hover` holds the light fill, and the `dark` layer cannot be written after it). Other design tried: the same as the button group's (a per-scheme palette fill, which needs two palette slots at core's cap of 32).
  - destructive, dark, hover is not a gap: in shadcn `dark:bg-destructive/60` also comes after `hover:bg-destructive/90` at the same weight (measured in Chrome on the reference page: rest and hover are both `oklab(0.704 0.177 0.072 / 0.6)`), and Culm shows the same.
  - The border of outline needs no dark layer: light `--border` and `--input` are one value, so `shadcn-input` is `border` in light and `dark:border-input` in dark. Its focus border is `shadcn-ring` in light; in dark shadcn's `dark:border-input` comes after `focus-visible:border-ring` at the same weight, so the border stays `input`, which the `dark` layer (written after `focus`) does too (`borderColor`). Both are exact. Wave 2 t1: `dark:aria-invalid:ring-destructive/40` is the dark focus ring on New York's checkbox (the dark focus-visible cells of `aria-invalid` 224 px over, checked and invalid 238) and radio group (232 and 268), and the switch's New York and Nova invalid rings; the switch's dark thumb is `switch-thumb-dark`.
- **bubble-hover-bases.** The bubble's hover colours are `color-mix(in oklch, var(--secondary), var(--foreground) 5%)` (secondary, muted), `oklch(from var(--primary) 0.88 calc(c*0.5) h)` (tinted, 0.35 in dark), `bg-muted` and `dark:bg-input/30` (outline), `bg-muted` and `dark:bg-muted/50` (ghost). Core's colours are tokens (the palette, 32 of 32 with `tinted`) and flat gradients with an alpha, and a hover layer is one value for both schemes, so each is a fit: a hover fill from the palette (`secondary-80` or `input-30`) and a flat gradient veil (`primary`, `border` or `foreground` at an alpha) over it, found by searching every palette fill and veil colour and every 8-bit alpha against the browser's own hover colour on the neutral base, then confirmed in the gate (`exact-bubble.spec.ts`, every link variant is 0 to 2 px over). Rest is exact in every cell. A single veil over the rest fill is not enough: in light secondary needs 5.9% and in dark 4.3%, and a gradient's alpha is 8 bits (the tinted hover at 7.45% is 0 px over in light and 585 in dark, at 7.06% 5,390 in light and 4 in dark). The fits are tied to the neutral base: modelled on the other four (the page background under an 8-bit alpha composite, the largest channel difference over the four fits, light and dark, in levels of 255): stone 3, zinc 4, gray 15 and slate 18, the tinted hover in dark most (`bubble.spec.ts` recomputes it from this file's copied CSS). The gate theme is neutral, so these are not gate cells. Core change: a colour computed from another (`color-mix`, relative colour) or an opacity modifier on a colour reference, as the stable plan lists. (`test.todo('gap bubble-hover-bases ...')` and its pin are in `__tests__/bubble.spec.ts`.)
- **bubble content (not a gap).** shadcn's `[button,a]:focus-visible` rules and `:is(button,a):hover` rules act on a content element that is a `button` or `a`: the block's `link` look is a `button` node (an `<a>`), the others are `text` nodes with no hover or focus layer. `border border-transparent` is a real 1 px transparent border on both, so the focus border changes the colour only. `max-w-[80%]` is `maxWidth` 80% on the bubble column, `self-end` is `place: end` (`margin-inline-start: auto`), `group-data-[align=end]/message:self-end` is the message block's (below). The link look's focus-visible cells are compared with no outline removed (gap `outline-none`). Per-instance css over an empty page: default 1,494 B, link 2,054 B, group 1,494 B, confirm 2,143 B (`weight.spec.ts`).
- **avatar badge (not a gap: a deliberate difference, the owner's ruling).** shadcn's `Avatar` is `relative ... overflow-hidden rounded-full` and `AvatarBadge` is its child, so the circle clips the badge and its 2 px ring to a crescent: a quarter of the badge is cut off at the corner. The kit draws the badge whole: `shadcn.avatar` (version 2) is an unclipped `relative` wrapper of the fixed size holding the clipped circle (the picture or the fallback) and the badge, which sits at `right: 0; bottom: 0` of the wrapper and overhangs the circle's corner. `avatar.html` is edited the same way for avatars 1 to 12 (an outer `relative flex size-8 shrink-0` span holding an inner `flex size-full overflow-hidden rounded-full` span and the badge), so the gate compares like with like; the group's avatars carry no badge and keep shadcn's markup. exact-avatar.spec.ts measures the badge and its ring against every clipping ancestor at the three sizes (`the badge is wholly inside the visible area at every size`).
- **avatar image without an address (not a gap).** Radix shows the fallback while the image loads or when it fails; the kit has no load detection (the inventory row), but an image avatar with no address shows its initials: core draws a photo plate for an image with no `src`, or, with `props.fallback`, a bare span of that text (`compile/elementsText.ts:187-199`) that takes no `justify`, `align`, `color` or type from the image's own style (`document/kinds.ts:491-509`: BOX, PAINT, FX, `fit`), so the look holds the picture (hidden) and the initials on their own `plate` (the fallback look's node), and the `src` setting shows exactly one (`show` with `emptyIs: 'shown'` for the plate, `registry/actions.ts:136-145`). The `initials` setting writes both. Not under the picture as a fill: a muted fill on or behind the picture shows in the transparent bands of a photo that does not fill its box (the gate's 400 x 200 photo is letterboxed in the square: 157 to 548 px over).
- **message (not a gap).** shadcn's `self-end` on the avatar has no decl in core (no `align-self`): the avatar sits in a column that stretches the row's height with `justify: end`, (not a core limit: `align: end` on the row would also bottom-align the body when the avatar is the taller child, so the column is used; that alternative was not measured). `flex-row-reverse` is `order: 1` on the avatar column (core has no reverse direction); `group-data-[align=end]/message:*:data-slot:self-end` is `place: end` on each bubble, header and footer. `group-has-data-[slot=message-footer]/message:-translate-y-8` is a 32 px `move` the `footer` setting writes with the footer's visibility; `group-has-data-[variant=ghost]/message:px-0` is the `variant` setting writing the edges' padding. The footer buttons are `styleOf('ghost','icon')` with one path changed: shadcn's ghost sets no text colour, so inside the footer it takes `text-muted-foreground`, and the block's ghost sets `foreground`, so `base.color` is `muted-foreground` there (the hover layer is the same; tested). The buttons' hover and focus are the button block's and are not gated again here (`exact-button.spec.ts`; the dark ghost hover is gap dark-after-state). Not built: the image avatar (the docs examples use pictures), `MessageScroller`, the example's Retry (refresh-ccw at `icon-xs` beside "Failed to send" in a separate end-aligned message: the kit has no such message variant). Copy, Like and Dislike are core's `copy`, `thumbs-up` and `thumbs-down` icons (1.12), iconOnly, 16 px in the button, in the button's text colour (`muted-foreground` in the footer). The reference's footer is the example's, not edited to fit the build: the earlier copy, check and x were stand-ins. Per-instance css over an empty page: default 1,872 B, bubbles 1,872 B, header-footer 1,898 B, actions 3,960 B, group 1,872 B (`weight.spec.ts`). shadcn's `title` tooltips on the footer buttons are not drawn: a core button has no `title` prop (`document/kinds.ts` has no such key), and the pinned reference pages hold none, so the gate never measures them.
- **attachment (not a gap).** The block draws what core's kinds draw: the card is a `row` with `wrap`, `border`, `radius` 14 and `padding`; the media is a fixed square (`aspect-square` at `w-10`: `width`, `minWidth` and `height` of 40 px, a one-line comment in the block); the vertical media is `w-full aspect-square` of a 120 px card, a square of 102 px at the default size and of 32 and 28 px at sm and xs (shadcn's later `group-data-[size=sm]/attachment:w-8` and `xs:w-7` win in the css): a `box` of `aspect: 1` is not counted in its parent's height by a flex column (the card came out 85.5 px high, not 163.5), so the square is written, as a size. `size`, `orientation` and `width` write overlapping paths (`$root` width, minWidth, direction), so the documented order is size, orientation, width (`exact-attachment.spec.ts` and `attachment.spec.ts` set them in that order). The media is drawn twice (`hbox` and `vbox`) so no two settings write one path. Every `choose` clears the paths all its options write, so a look that holds several cards (`group`, `gallery`) writes the vertical orientation into each card the way the setting does, and clears what the horizontal one wrote. The title's `shimmer` is `animate: 'shimmer'` (core's CSS loop, written by the `state` setting on `title.style.base`), and the uploading icon's spin is `animate: 'spin'` on the spinner (gap shimmer-rtl). Each AttachmentAction is `styleOf('ghost', 'icon-xs')` (R6: `attachment.spec.ts` asserts it equals `shadcn.button` set to ghost and icon-xs; the tap-target allow entries are in `src/index.ts`; the label and link of each action are settings). Core-source checks (core-beta9): `style/decl.ts` `overflow` (scroll-x is `overflow-x:auto`, line 903 to 912), `mask` and `fade` (lines 1100 to 1128: an edge and an integer strength of 5 to 100, nothing scroll-driven), no `scrollbar`, `scroll-padding` or `overscroll-behavior` for x (grep of `src`), `style/declSchema.ts` (`inset` accepts -2000 to 2000 px, used and then dropped: a trigger of inset -1 px shoots a 2 px larger clip than shadcn's `inset-0` trigger, the gate's selector). Per-instance css over an empty page (`weight.spec.ts`): default 4,440 B, image 3,762 B, group 4,998 B, gallery 4,004 B (group and gallery are the `shadcn.attachment-group` block); the five states, three sizes and the vertical orientation on 20 cards are held on two pages of 12 and 8 cards (`weight.spec.ts`): 12,074 B and 13,340 B (one page would be over the ceiling).
- **button-group (not a gap).** A group is `flex w-fit items-stretch`: a row or a column of core's `row` and `column` kinds, with `width: fit` and no gap. `[&>*:not(:first-child)]:rounded-l-none border-l-0` and `[&>*:not(:last-child)]:rounded-r-none` (and `t`, `b`, `border-t-0` vertically) are the corners (`radius` of four values) and the edge (`borderLeft` or `borderTop` of width 0, written after `border` in the css, `style/decl.ts` "key order here is the order declarations are written in") each part writes for itself, by its place in the group; `[&>*]:focus-visible:relative z-10` is `position: relative` and `z: 10` on every button's focus layer. A vertical group's buttons are `width: fill` (the column stretches them: a `fit` width does not stretch). The separator is a `box` of `bg-input`, 1 px wide (1 px tall vertically) and stretched along the group by the flex row's default alignment; `m-0!` needs nothing. The text part is a bordered `row` of `bg-muted`, `px-4`, `shadow-xs`, 14 px at weight 500. Not drawn: `role="group"` (core's `labelledBy` makes a div a group only when a text on the page names it, `compile/elements.ts` `container`; no `role` prop), a group of groups (`has-[>[data-slot=button-group]]:gap-2`), and an input or a select in a group (`[&>input]:flex-1`, the select trigger rules): those are `shadcn.input-group` and the island select. The focus ring of every button is the button's own (outline-none: no outline is removed from either page).
- **focus-mark-on-ancestor.** Four controls remove their outline and draw no ring of their own that shows, because an ancestor's `focusWithin` layer draws it: the item's link (Nova, Rhea), the attachment's trigger (all three), the input group's input and textarea (all three) and the chart's Select (the area and pie interactive blocks). Core counts only the node's own focus layers: without one the build fails with `INVALID_NODE` at `style.focus.outline` ("Its style.focus.outline removes the focus outline and leaves keyboard focus with no mark; give style.focus a shadow that draws or a whole border"), so each takes `RING_ELSEWHERE`, a ring at 1/255. `__browser__/focus-ancestor.spec.ts` proves the ancestor's ring is drawn under keyboard focus, light and dark.
- **link-focus-dark.** A plain link (breadcrumb, badge `link`, marker `link`, the login and sign-up forgot and logo links) keeps the browser's `auto` outline in `ring/50`, as shadcn's does; the computed style, width, colour and offset are equal on both pages in light and dark. Chrome draws that ring by the page's colour scheme: the kit's page declares `color-scheme: dark` in dark and the gate reference declares none, so as drawn the reference's ring has a white edge and the kit's is a faint grey (seen, but much fainter than the browser's blue the kit drew before). The exact specs compare these cells under one scheme (`lightScheme` in `exact-style.ts`), where they are exact; as drawn in dark the cells are over: forgot 708 px, breadcrumb 272 to 984, badge 354 to 412, marker 1,488 to 5,048. The kit's page is as the live site: ui.shadcn.com declares `color-scheme: dark` and draws the same faint ring (measured 2026-12-27); it is the gate's reference page that declares no scheme.
- **run-link-focus-outline.** A link run in a text (Sign up, Sign in, the terms) takes no focus style, so under keyboard focus it shows the browser's blue outline where shadcn's `a` shows it in `ring/50`: 288 px over on Sign up and 264 on Sign in, asserted by the screen specs.
- **breadcrumb-sm-breakpoint.** `BreadcrumbList` is `gap-1.5 sm:gap-2.5`: 6 px to 639 px and 10 px from 640 px (Tailwind's `sm`). Core's width layers are `phone` (`max-width: 600px`) and `tablet` (`max-width: 1024px`, `compile/styles.ts`), so the gap can change at 600 px or at 1024 px and not at 640: the list is 10 px between crumbs above 600 px and 6 px at and below it, which matches at the gate's widths (1280 and 834 px: 10; 390 px: 6; 0 px over in every cell) and has 4 px too much from 601 to 639 px. Measured at 620 px (`exact-breadcrumb.spec.ts`, "the gap between crumbs is 6 px below 640 px in shadcn"): the distance from the first link to its chevron is 6 px in shadcn and 10 px here (the test reads both from the browser at 390, 600, 601, 620, 639, 640 and 834 px). Ruled out from core source (`compile/styles.ts` layers): the gap on the `tablet` layer (changes at 1024 px, wrong at 834 px), two copies of the list shown by layer (a layer reaches 1024 px or 600 px, never 640), and a stepped gap (core has no `clamp` or `calc`). The same cause as empty-md-breakpoint; needs a breakpoint layer between `phone` and `tablet`, or a custom width for a layer (stable plan, "Core next steps").
- **pagination (not a gap).** The number links are `shadcn.button` ghost and outline at size `icon` (`styleOf(variant, 'icon')`: 36 px square, radius 8) with the label at 14 px over 20: the icon sizes set the font size to the icon's 16, which is right for an svg and not for a number (`text-sm`); only `size` and `lineHeight` differ from the button (`__tests__/pagination.spec.ts` compares the rest). Previous and Next are built twice and the second build is the one kept; both are recorded here with their figures. **Design B (built).** Each of them is two buttons shown by layer, both `structuredClone(styleOf('ghost'))` (`__tests__/pagination.spec.ts` compares them with `shadcn.button`): the word's button, padding 8 12 8 32 (Previous; 8 32 8 12 for Next: `has-[>svg]:px-3` is 12, the 16 px chevron and `gap-1` make the other side 32) with the chevron as a `shape` child placed `behind` its label (`kinds.ts` `button` children: up to four shapes, `behind`; `validate/tree.ts` checks it), 16 px square, drawn as a filled path with round caps in `foreground` (the round caps are lucide's), hidden on the phone layer (`hidden` is a style decl on any node, `compile/styles.ts`); and an `iconOnly` button with the 16 px chevron icon (`size` 16, padding 12, so 40 px wide), hidden at the base layer and shown on the phone layer, named "Go to previous page" and "Go to next page" as shadcn names its links (the word's button is named by its word). The link is on both buttons of an item. Measured at 1280, 834 and 390 px light and dark (`exact-pagination.spec.ts`): rest and focus-visible 2 px over at 1280 and 834 px on the button and 0 at 390 px; the dark hover is dark-after-state; the light hover is 28 px over at 1280 and 834 px (pagination-chevron-hover), 0 at 390 px. **Design A (first build, replaced).** The item as a row with the ghost button's look (padding 8 12, minHeight 36, radius 8, hover fill) holding a 16 px chevron icon, the word (hidden on the phone layer) and a transparent `button` link over the row (`position: absolute` at every edge, `iconOnly`, transparent colour, the 3 px `ring/50` shadow): exact in the pixels at rest and on the light hover (its gate test is in commit 9337129; its figures are not repeated here, because nothing in the tree pins them now), but the link is a button node that is not the shadcn button (R6), it needed six `overlap` allows (the first allows of the kit that were not a tap target), and it split the visible word from the link's name. Replaced by Design B after review: its one remainder is the chevron's light hover, a shape having no hover layer. Design A's first form, a button with a transparent label, read 1:1 in `culm check` and no allow reaches it (core's floor for an allow is 3:1). Other designs tried: a `shadcn.button` ghost at `default` size with `icon` and the label (the icon is `1em`, 14 px beside the 14 px word, with its own `0.5em` margin, and the label cannot take shadcn's 16 px or the padding 12 with it: not kept, not pinned). The ellipsis is `flex size-9 items-center justify-center` round a 16 px shape of three dots in `foreground` (the same 36 px square as the breadcrumb's). `role="navigation"` is the nav's own role; `aria-label="pagination"` is not drawn (core has no `aria-label`), and the ellipsis's `sr-only` "More pages" is the shape's `label`. Every link is as wide as its content (a number is 36 px, Previous 101 px, Next 74.7). The words are shadcn's, not settings: Previous and Next, and "Go to previous page" and "Go to next page" on a phone (the settings `previous`, `previousName`, `next` and `nextName` were removed in Task 10); `previousLink` and `nextLink` set both buttons of the item. Previous, Next and their two link settings exist in the default look only.
- **pagination-sm-breakpoint.** `PaginationPrevious` and `PaginationNext` hide their word with `hidden sm:block`: below 640 px (Tailwind's `sm`) the link is the 40 px chevron. Core's width layers are `phone` (`max-width: 600px`) and `tablet` (`max-width: 1024px`), so the word is hidden to 600 px and shown above: it matches at the gate's widths (1280 and 834 px: shown; 390 px: hidden; 0 px over in every cell) and shows the word 601 to 639 px, 39 px early. Measured at 390, 600, 601, 620, 639, 640 and 834 px for Previous and for Next (`exact-pagination.spec.ts`, the test "Previous and Next are the 40 px icon below 640 px in shadcn"): Previous is 40 px wide in shadcn up to 639 px and 101 px from 640 (Next 40 and 75); here 40 px up to 600 px and 101 px (Next 75) from 601. Ruled out from core source (`compile/styles.ts` layers): hiding it on the `tablet` layer (changes at 1024 px), and a second word shown by layer (a layer reaches 600 or 1024 px, never 640). The same cause as breadcrumb-sm-breakpoint and empty-md-breakpoint.
  - **Closed in Nova and Rhea (W3 e2).** Core 1ef1d153 has `md` (to 767 px) and `sm` (to 639 px) layers (`document/layers.js`, `WIDTH_LAYERS`), the widths below Tailwind's `md:` and `sm:`: the word button hides in the `sm` layer and the icon button shows in it (`hideIn` in `styles/pagination.ts`). `exact-pagination.nova.spec.ts` and `.rhea` compare the visible link's width with shadcn's at 390, 600, 601, 620, 639, 640, 700 and 834 px for Previous and Next. New York is left as it is (its tree would move: a bump and a Migration line), so the text above holds for it.
- **pagination-aria-current.** shadcn's `PaginationLink` writes `aria-current="page"` on the active link (`aria-current={isActive ? "page" : undefined}`). A core button has no `current` prop (`kinds.ts`: its props are `link`, `label`, `download`, `opens`, `command`, `tabs`, `icon`, `iconOnly`, `iconAfter`; only a text has `current`), and core writes `aria-current="page"` on a button only for a repeated item whose link is the open page (`compile/elementsText.ts`: the id has a `~`). So the active number draws as the outline link with no `aria-current` (a screen reader does not hear which page is open; the pixels are exact). Ruled out from core source: the active link as a `text` with `current` (a text is not a link, and has no hover or focus ring: `kinds.ts` `text` has `current` but no `link`). `exact-pagination.spec.ts` carries `test.todo('gap pagination-aria-current ...')`. Needs a `current` prop on a button, as on a text.
- **pagination-chevron-hover.** The chevron of Previous and Next is a `shape` behind the word (a button's icon is `1em`, 14 px beside a 14 px word, where shadcn draws 16 px, so the word's button holds no icon: pagination (not a gap) above). A shape's styles are `BOX` and `FX` and its paint is an explicit colour (`kinds.ts` `shape`; `compile/elementsShape.ts` has no `currentColor` and no state layer), so on a light hover the word turns `accent-foreground` (#171717) and the chevron keeps `foreground` (#0a0a0a): 28 px over at 1280 and 834 px, 0 at 390 px (the icon-only button holds an icon, which turns). Pinned both ways in `exact-pagination.spec.ts` (the Previous and Next hover cells, with their figures; the dark hover cells are dark-after-state, which the shape's colour does not change). Other design tried: the row of Design A (above), which has no gap here but is not the shadcn button. A stroked chevron with butt caps was not kept (lucide's caps are round). Needs a state layer on a shape, or a paint that follows the text colour (`currentColor`).
- **outline-none.** A focused control draws shadcn's ring and no browser outline: its focus layer takes core's `outline: 'none'`, and a control whose ring is an ancestor's (`focusWithin`: the item and attachment links, the input group's input and textarea, the chart's Select) takes `RING_ELSEWHERE` (`palette.ts`), a ring at 1/255 that nothing shows, because core refuses `outline: 'none'` on a node with no mark of its own. `__browser__/focus-walk*.spec.ts` focuses every control of every block by keyboard (links, buttons, fields, summaries and what has a `tabindex`), in the three styles, and fails on a browser outline or on a focus that shows nothing (under 60 changed pixels or a largest channel change under 12 levels; a menu item whose fill moves 10 or 11 levels in light, as shadcn's does, is named there); a box that scrolls is not among them and keeps the browser's line (gap scroller-focus). Under forced colours a control shows core's outline; the chart's Select shows it on its own button (`focus-ancestor.spec.ts`). Left: the slider's range input (the ring of the browser's thumb cannot be drawn) and the Sonner toast's Undo button (the toast library's own). Outlines kept on purpose, each listed in `focus-walk.ts`: plain and badge links (shadcn draws the browser's there too), Rhea's accordion, the menubar's triggers, and `invalid-focus-outline`.
- **scroller-focus.** A box that scrolls takes keyboard focus by itself in Chrome, and there the kit draws the browser's line, `auto 1px` in rgb(0, 95, 204) (light) or rgb(153, 200, 255) (dark); shadcn's scrollers draw the same `auto 1px` in `ring/50`, grey (read on ui.shadcn.com's table, terminal and attachment pages, 2026-12-27: `oklab(0.708 0 0 / 0.5)` light, `oklab(0.556 0 0 / 0.5)` dark). Measured by real Tab presses on every look at 1280 and 390 px, 18 looks in each style: `shadcn.code-block` (`default`, `header`, `destructive`, `line-numbers`, `highlighted`, `small`, `actions`), `shadcn.ai.terminal` (`failed`, `open`, `runs`), `.stack-trace` (`invoice-open`, `reset-open`), `.test-results` (`run`, `run-open`, `suites-open`), `.subagent` (`run-open`), `.chat` (`thread`) and `shadcn.attachment-group` (`gallery`), all at 390 px; `.terminal` `failed` also at 1280 px in New York and Rhea. Core refuses the cure: `style.focus` needs a link on a row or a column, and `focusWithin.outline` does not apply to them. `focus-walk*.spec.ts` reports each such stop it skips and fails on any other stop it skips; `__browser__/scroller-focus.spec.ts` fails when the gap closes.
- **live-label-height.** In the live Rhea previews of login-01 and signup-02 (ui.shadcn.com/preview/base) a field's label is 14 px high (`line-height` 14 px). The kit follows the pinned source and the field's docs page (`leading-snug`): 19.25 px, so each labelled field is 5.25 px taller than on those previews. Read on the live site, 2026-12-27.
- **invalid-focus-outline.** (Nova and Rhea) shadcn draws an invalid control's ring at rest, so keyboard focus changes nothing on its page. The kit keeps the browser's outline there, in the ring's colour, so focus is seen (Nova's switch draws it 1 px, inside its red border). A deliberate difference. The exact specs take this outline off the kit's page to compare the rest of the cell (the accordion's specs, in all three styles, take every focus outline off both pages: Rhea keeps the browser's on its trigger); `focus-walk*.spec.ts` asserts that the outline is there.
- **textarea-transition-all.** (New York and Rhea) shadcn's text controls are `transition-[color,box-shadow]`; core's transitions have no box-shadow but `all`, which the kit takes so the focus ring fades as shadcn's does. So Rhea's font size also eases for 150 ms when the window crosses 768 px.
- **has-[>svg].** (Nova and Rhea: `has-data-[icon=inline-start]:pl-2` and `inline-end:pr-2`, `pl-2.5` and `pr-2.5` in Rhea, the same gap, with a `test.todo` in each of their button specs.) shadcn's `has-[>svg]:px-3`, `[&_svg]:size-4` and `gap-2` mean a button holding an icon and a label has `px-3`, a 16 px icon and 8 px between. A beta.9 button draws its icon at `1em`, with its own `0.5em` margin besides the node's `gap`, and its padding does not follow a child. A default button with an icon and a label differs from shadcn's by the whole clip (5328 px: the widths differ). The icon sizes (`icon`, `icon-xs`, `icon-sm`, `icon-lg`) are exact because they hold only the svg: the block sets the font size to the icon's size (16, or 12 for `icon-xs`). Previous and Next of `shadcn.pagination` meet it (a 16 px chevron beside a 14 px word, `has-[>svg]:px-3`, `gap-1`) and are drawn without a button icon: two exact ghost buttons shown by layer, the word's with a 16 px chevron `shape` behind it and padding written for it, and the phone's icon-only at `size` 16 (pagination (not a gap) above gives both designs and their figures). What remains is a named gap of that design, not this one: pagination-chevron-hover. (Next's chevron is placed for the word "Next", which is not a setting, so it is exact.)
- **form submit.** Not a gap: core's base rule `form button[type=submit]` gives a form's submit a 44 px minimum height and a `currentColor` border, which the button's class does not unset. `shadcn.form` sets `minHeight` 0 and `borderWidth` 0 on its submit, so it is 36 px like the button (tested at 390).
- **edited-allows.** A setting written by a function (not by core's `choose`) leaves a block not "as inserted" (`registry/block.ts`, `isAsInserted`), so no `allow` covers it and `culm check` reports what shadcn draws: the size, variant and icons of `shadcn.toggle` and `shadcn.toggle-group`, the icon of `shadcn.badge` (its link is then reported at 20 or 22 px), and the settings of the Select, the calendar and the charts (also named below). `__tests__/as-inserted.spec.ts` holds the list, so that no other setting joins it. Core change: compare a block with its insertion after the setting's function.
- **input aria-invalid, dark, focus-visible.** The dark-after-state gap again: `dark:aria-invalid:ring-destructive/40` is the focus ring in dark, and a `dark` layer is written after the `focus` layer, so it would show at rest. The ring stays the light `destructive/20`. Measured 7653 (1280), 4977 (834) and 2313 (390) px over, measured with the outline removed (the kit draws none since 2026-12-27).
- **field-font-floor.** A core field's control has `font-size: max(16px, 1em)` and a node's `size` goes on the label, not the control. shadcn's input is `text-base md:text-sm`: 14 px from 768 px. Nothing differs on an empty control, so every `shadcn.input` rest cell passes; the control's own parts and text do. Measured on a number input, light: hover 44 and focus-visible 44 at 1280 and 834 px (the spin buttons scale with the font), 0 at 390 px; on the placeholder composition ("Email"): light 306 at 1280 and 834, dark 308, 0 and 248 at 390 px. Closed in the screens: a field's `style.base.input.size` 14 with `style.md.input.size` 16 is `text-base md:text-sm` (core writes `font-size: var(--s-fs)` with the 16 px floor kept on a phone); login-01's email placeholder is the right size at 1280, 834 and 390 px. Closed in every block that draws a text field (`controlLayers` in `src/blocks/text-control.ts`: `input.size` 14, 16 in the md layer): input, textarea, field, form, dialog, sheet, input group and the screens (text-parity.ts reads 14 / 16 on each rendered page). The native select is `text-sm` at every width: 14 px on a desktop, and core's 16 px phone floor stays (a select at 390 px reads 16 for 14).
- **placeholder-colour.** A node has no `::placeholder` decl, so the placeholder draws in the browser's colour where shadcn has `placeholder:text-muted-foreground`. In light Chrome's is within the noise floor of `muted-foreground` (the "Email" composition is 0 over at 390 px); in dark it is not (248 px over at 390 px). An empty date input draws "mm/dd/yyyy" in the same pseudo-element colour in shadcn and in the control's own colour here: the date composition is over the gate in every cell, 919 (light rest) and 922 (dark rest) at 1280 and 834 px, 571 and 644 at 390 px. Closed in the screens: a field's `style.base.placeholder` (core writes it on `::placeholder`) is `muted-foreground`; closed in every block that draws a text field (`placeholder: muted-foreground` in `controlLayers`), except the date input (a date's text is not a `::placeholder`; core refuses the decl on it, so the `type` setting takes the colour away for `date`) and the native select (it has none).
- **date-height.** (Nova and Rhea) a text control's date input at 390 px in Nova and Rhea is 34 px tall (a 22 px line at the phone's 16 px floor, the 2 px of its inner fields, 4 + 4 of padding and the border) where shadcn's fixed `h-8` is 32 and clips it; core refuses `input.height` on a text control, and the padding cannot give way as the select's does (the date's text must stay where it is). Every date cell at 390 px is a size mismatch (16,284 px). New York is not affected (36 px). Closest form: the date control 2 px taller on a phone.
- **input-group-control-box.** the input of an input group draws no border or fill, so its cells are exact (`exact-input-group*.spec.ts`), but its box differs from shadcn's: 34 px tall in a row group where shadcn's `h-9` input is 36 and overlaps the group's border, 34 in a column group where shadcn's is 33 from 768 px, and the textarea group is taller (textarea-rows). What follows is placed 2 to 3 px off and the search icon of the icon group pairs 2 px off (`text-parity.ts`, the input-group entries).
- **accordion-chevron-nudge.** (Nova and Rhea) core centres the summary's chevron in its line, where Base UI's trigger sets it at the top of the line (`items-start`, no nudge): the 16 px chevron is 2 px lower than shadcn's in every question (`text-parity.ts`, the accordion entry). New York's `translate-y-0.5` is the centre of its 20 px line and matches. Closest form: the chevron centred. Core change: an align (start) for the summary icon.
- **mono-font-stack.** `font-mono` (the collapsible's repository names, the code blocks) is `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace` in shadcn; core's `sys:mono` is `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`: the same first font on a Mac, other fallbacks elsewhere (`text-parity.ts` reads the families).
- **kbd-font-stack.** shadcn's `kbd` is `font-sans` of its theme (`-apple-system, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', 'Noto Sans', Arial, sans-serif` and the emoji fonts); the kit's takes core's `sys:sans` (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`). The first usable font is the same on a Mac (not a pixel), the fallbacks differ elsewhere (`text-parity.ts` reads the families). Closest form: core's stack; a `font` decl takes `sys:`, `cat:` and `up:` names only.
- **color-scheme.** `.s-scheme-dark` sets `color-scheme: dark`, so the UA's own parts (the number spin buttons) are drawn dark; shadcn's page keeps them light. Measured on a number input, dark hover and focus-visible: 270 px over at 1280, 834 and 390 px.
- **disabled-attribute.** Core has no `disabled` prop on a field, so the `disabled` setting of `shadcn.input` draws shadcn's 50% opacity and nothing else: the control stays editable and focusable, and shadcn's `pointer-events-none` and `cursor-not-allowed` are not drawn. The disabled composition is exact at rest (6 of 6 cells). Culm's contrast check counts the opacity: a disabled label is 3.3:1 on a white page, under the 4.5:1 body-text threshold and over the 3:1 floor, so the plug-in allows it (Check exceptions: field, label, checkbox, radio group, select and switch). The input group's disabled addon and button read 1.9:1 (light) and 2.6:1 (dark), under the floor: gap contrast-disabled-addon below. checkbox`'s `disabled` setting draws the 50% opacity on the row and the box stays clickable and focusable.
- **textarea-rows.** shadcn's textarea is `field-sizing-content min-h-16`: an empty one is 64 px and it grows with its text. Core writes `rows="3"` on a field's textarea and has no `field-sizing` decl, so the control is as tall as three lines of its own plus its padding, at least the node's `minHeight` 64: 90 px at the kit's 24 px line (`shadcn.textarea`, `shadcn.field` message, the `textarea` look of `shadcn.input-group`; measured in Chrome), and it scrolls past that. Sized by `minHeight`, never `height` (a `height` goes to the label without `centreMaxWidth` and the control spills out of it: Fix round 1). As rendered every cell of the textarea is over the gate (the clips differ in size, so every pixel counts); with the test page pinning `height: 64px` on the Culm textarea every cell is exact, so the rows are the whole difference. The textarea gate pages carry that pin (`exact-textarea.spec.ts`, `exact-input-group-blocks.spec.ts`).
- **textarea gaps shared with input.** dark-after-state: aria-invalid dark focus-visible is 7821 (1280), 5145 (834) and 2481 (390) px over, measured with the browser outline removed in both pages (the kit draws none since 2026-12-27); the dark rest and hover cells carry 9 px. field-font-floor and placeholder-colour: the "Message" composition is over the gate at 1280 and 834 px in both schemes and in dark at 390 px (471 to 482), and exact in light at 390 px. disabled-attribute: as for the input.
- **select-chevron-inset.** Nova and Rhea only: core draws a select's icon 14 px from the end of the control (`inset-inline-end: 14px`, fixed); the style's own chevron is `right-2.5`, 10 px, so the kit's is 4 px too far in (`exact-native-select.nova.spec.ts` and `.rhea`, 52 px of its edge in every cell).
- **native-select dark hover.** `dark:hover:bg-input/50` over `dark:bg-input/30`: the dark-after-state gap on a fill. The dark hover fill stays `input/30`. Measured on every composition with a fill (default, `sm`, aria-invalid): 44304 (1280), 28248 (834) and 12264 (390) px over for the default, 39376, 25104 and 10896 for `sm`, 41793, 26629 and 11533 for aria-invalid. The aria-invalid dark focus ring is the same gap as the input's: 7653, 4977 and 2313 px over. Disabled has no hover (`pointer-events-none`) and is exact.
- **native-select text.** The selected text (the "Choose one" composition) is over the gate in every cell, 757 px at every width in light and 752 in dark (753 on focus): shadcn's select is `text-sm` (14 px) at every width, a core control is at least 16 px (field-font-floor). The disabled-attribute numbers are the input's.
- **field-parts (built; not a gap).** FieldSet, FieldLegend, FieldGroup, FieldDescription, FieldError, FieldSeparator, FieldContent, FieldTitle and the three Field orientations are `shadcn.field-text`, `shadcn.field-separator` and `shadcn.field-layout`, and every one of them is exact in every cell: see the `field-parts.html` and `field-orientations.html` references above. Two things are not like shadcn and are not pixels: core has no `<fieldset>` or `<legend>` element (a FieldSet is a `column` and a legend a `text` paragraph, so a screen reader hears paragraphs and no group name) and no `role="alert"` on a text node (a FieldError is a paragraph, not a live region). The FieldSet's legend is no flex item in shadcn, so its 24 px gap does not follow it: the legend's bottom margin is 12 - 24 = -12 and the description under it -6 (the `[[data-variant=legend]+&]:-mt-1.5`), which measures exact. Tailwind's `text-sm` brings its own 20 px line height, so the label legend, FieldError and a separator's words are 14 px over 20 and not over the page's 1.5 (21 px: 1 px taller, every cell over). A FieldError list's bullet is the browser's own disc in shadcn (`list-disc`) and core's list marker is a scaled `::before` glyph, 54 px over, so the look draws it as a 5 px circle in a row beside the words, measured exact (4 px: 42 px over).
- **dialog-centre-half-pixel.** (Nova) shadcn centres the modal with `-translate-y-1/2`; Nova's content is an odd number of pixels tall (the dialog 161, the alert dialog 187), so Chrome paints it on a half pixel, blurred, where core's modal lands on whole pixels. A few thousand px over in the content, header, footer and button cells, pinned in both Nova specs. Proven: an even content height gives 0 to 3 px. Kept on purpose: the kit's is the sharper one. `test.todo` `gap dialog-centre-half-pixel` and `gap alert-dialog-centre-half-pixel`.
- **dialog-backdrop-blur.** (Nova and Rhea) shadcn's overlay blurs the page behind the dialog and the alert dialog (`backdrop-blur-xs` in Nova, `-sm` in Rhea); core's `backdropBlur` cannot be set on `::backdrop`, so the page is dimmed and not blurred. The colour is asserted. Core change: `backdropBlur` in the `backdrop` decl. `test.todo` `gap dialog-backdrop-blur` and `gap alert-dialog-backdrop-blur`. The drawer's overlay is the same in Nova (`backdrop-blur-xs`) and Rhea (`backdrop-blur-sm`). The sheet's overlay is the same in Nova (`backdrop-blur-xs`) and Rhea (`backdrop-blur-sm`); at 390 px the trigger behind the sheet is sharp here and blurred in shadcn's (side-by-side images in `sheet-sheets/`).
- **description-text-pretty.** (Nova) the alert dialog's description is `md:text-pretty`; core has no `text-wrap: pretty`, so from 768 px its last line can break at another word. Below that it is balanced, as shadcn's. 600 px over at 1280 and 834 px in the header, description and content cells, exact at 390. `test.todo` in `exact-alert-dialog.nova.spec.ts`.
- **input-group-focus-scope.** the input group's ring shows while anything in it has focus (core's `focusWithin`); shadcn's shows for the input only, so a focused addon button rings the group here. The InputGroupButton's focus-visible cell is 250 to 251 px over in New York and 551 to 570 in Nova and Rhea, pinned; with the group's `focusWithin` removed New York's six cells are 0 to 8 px over. Core has `focusWithin` and no layer keyed on one child's focus. `test.todo` in `exact-input-group*.spec.ts`.
- **input-group-textarea-corner.** (Nova and Rhea) the textarea group's corners differ by up to 29 pixels; the cause is not known yet. Nova dark 29 (18 at 390 px), Rhea 16 light and 18 dark, pinned. `test.todo` in `exact-input-group.{nova,rhea}.spec.ts`.
- **has-child-layout.** shadcn's input pads by its siblings (`has-[>[data-align=inline-start]]:[&>input]:pl-2`, `pr-2` at the end) and the button takes a negative margin (`has-[>button]:mr-[-0.45rem]`). Core has no style that follows a child, so each look sets the padding (8 px next to an addon, 12 px otherwise) and the button's margin (4.8 px, the sum of `pr-3` and `-0.45rem`) itself: removing the addon or the button leaves the input's padding as it was. Not measured separately: the looks are exact in light.
- **textarea-resize.** shadcn's InputGroupTextarea is `resize-none`; a node has no `resize` decl, so the browser draws its resize grip in the corner of a core textarea. Measured on the `textarea` look of `shadcn.input-group`: 10 px over in light (the gate's limit, so the cell passes) and 18 in dark at every width. With `resize: none` injected on Culm's page every cell is exact. Closest form: the exact box and the grip. Core change: a `resize` decl (`none`, `vertical`) on a field. Also Rhea's textarea: `.cn-textarea` says `resize-none`, so the browser grip draws in the corner (16 to 19 px over in every Rhea textarea cell, `exact-textarea.rhea.spec.ts`).
- **addon-focus.** shadcn's InputGroupAddon focuses the group's input on a click (`cursor-text` and an `onClick`). A native `<label>` wrap would do it without script, but core's field kind draws its label as a column above the control (no layout key reaches a field) with its padding moved to the control, so the addon text cannot be the input's own `<label>` and sit beside it. A click on the addon text does nothing; a click on the input focuses it. Not measured by pixels. Closest form: the addon beside the input, as in `start`. Core change: a field whose label sits beside or inside its control (a `direction` on a field), or a click that focuses another node without a state.
- **input-group-submit.** The `end` look's button is a `<button type="submit">` because core makes every link-less button in a form a submit; shadcn's InputGroupButton is `type="button"`. Clicking "Search" posts the form. Kept script-free by ruling. A `state` with a click trigger gives `type="button"`, measured, at the cost of a script and probably of the surface tier: the owner chooses. Core change: a way to write `type="button"` on a button in a form.
- **select-optgroup.** shadcn's NativeSelectOptGroup is an `<optgroup label>`. Core's select options are a flat `props.options` list of `{ value, label }` and its compiler writes no `<optgroup>` (no source in core mentions it), so a grouped list cannot be drawn: the options of every group are one list. Closest form: a flat list with the group name in each label. Core change: an `optgroup` (a `group` key on an option).
- **shimmer-rtl.** In right-to-left shadcn's shimmer sweeps the other way (`animation-direction: reverse`); core's `animate: 'shimmer'` does not. `shadcn.attachment` and `shadcn.trace`, every style; read from both sources, not measured.
- **loops-reduced-motion.** Under `prefers-reduced-motion: reduce` core draws the spinner, the skeleton and the uploading icon still: every `animate` loop is written inside `@media (prefers-reduced-motion: no-preference)` (`compile/styles.ts:1557-1566`). shadcn's `animate-spin` and `animate-pulse` have no `motion-reduce:` variant, so its spinner and its skeleton keep running (`loops.spec.ts` plays shadcn's own `spinner.html` and `skeleton.html` under the emulated preference). The shimmer matches: shadcn's `shimmer` utility stops under reduced motion (`animation: none; background-image: none; -webkit-text-fill-color: currentColor`). A visitor who asks for less motion sees a still ring and a still placeholder on Culm and a moving one on shadcn: Culm is the quieter one, and no setting turns the loop back on. The Nova and Rhea skeleton and spinner are the same case (`animate-pulse` and `animate-spin`, `style-opening.spec.ts` plays them). The accordion's chevron is the same case in the other direction (gap `accordion-trigger-motion`).
- **accordion-chevron-align.** `AccordionTrigger` is `flex items-start justify-between` and its chevron `translate-y-0.5`, which puts the 16 px chevron at the middle of the first 20 px line. Core lays a summary out with `align-items: center` (`compile/stylesRules.ts:308`, no setting), so the chevron is at the vertical middle of the trigger. A one-line question is exact (trigger 1264 x 52 px, chevron at 1240, 42 at 1280 px); a question of two lines puts the chevron 10 px lower (834 px, 150 characters: trigger 72 px, chevron at y 52 against 42), four lines 30 px lower (390 px: trigger 112 px, chevron at 72 against 42). Measured with `exact-accordion.spec.ts` (56 px over at 390 px for the 168-character question, light and dark). Needs a summary `align` setting, or an item-start summary layout. Also Nova and Rhea, one-line questions too: their trigger is `items-start` with no `translate-y-0.5` on the chevron, so the chevron is at the top of the first line and core's centred summary icon sits 2 px lower than shadcn's (44 px over per chevron in every cell). One core change (an icon alignment option) closes this and the New York two-line case.
- **accordion-trigger-gap.** `AccordionTrigger` is `gap-4` (16 px between the words and the chevron); core's summary is `gap: .5em` (7 px at 14 px, `compile/stylesRules.ts:308`, no setting). The words get 9 px more of a row than shadcn's, so a long question's lines break at other words: the 168-character question of `exact-accordion.spec.ts` is 3,337 px over (light, 3,303 dark) at 834 px, 56 at 390 px (the chevron alone) and exact at 1280 px, where it is one line. The cause is inferred from the wrap (the trigger heights are the same), not isolated. Needs a summary `gap` setting. Nova's trigger has no gap class (0 px) and Rhea's is `gap-6` (24 px), where New York's is `gap-4`; invisible with one-line questions.
- **text-pretty.** (Nova and Rhea) The alert description is `text-balance md:text-pretty`: balanced up to 767 px (core's `balance` on the `md` layer, exact) and `text-wrap: pretty` from 768 px. Neither core pack has a `pretty` decl (`decl.js` has `balance: flag('text-wrap:balance')` only), so the wide layer is the browser's normal wrap. The reference cells are one line at the three gated widths, so no cell shows it; a multi-line description would. `test.todo('gap text-pretty ...')` in `exact-alert.nova.spec.ts` and `.rhea`. Needs core: a `pretty` flag beside `balance`.
- **progress-tabular-nums.** (Nova and Rhea) Base's ProgressValue is `ml-auto text-muted-foreground text-sm tabular-nums`. Core has no `font-variant-numeric` decl, so the digits of the labelled progress's value take the font's own widths (the system stack's digits are proportional): 37 px over in light and 38 in dark at 1280, 834 and 390 px, exact with the class switched off on the reference (`exact-progress.nova` and `.rhea`, the tabular-nums-off test). Needs core: a `numeric: 'tabular'` decl.
- **separator-self-stretch.** (Nova and Rhea) Base's vertical separator is `data-vertical:w-px data-vertical:self-stretch`: it fills a row that has no height of its own (New York's is `h-full`). A block cannot set its own root's slot, and `FlowSlot.align`, which writes `align-self`, belongs to the placement (a site author can set `slot.align: 'stretch'` on the placed separator), so the kit's vertical separator takes `height: fill` (100% of its parent) and needs a parent with a height, as the `h-5` row of shadcn's docs and of the page (a bare row gives it 0 px). Not a measured cell: no page shows it. `test.todo('gap separator-self-stretch ...')` in `exact-separator.nova.spec.ts` and `.rhea`. Needs core: a style-level align-self, or a block-owned root slot.
- **badge-ring-transition.** (New York only) new-york-v4's link badge is `transition-[color,box-shadow]`; the kit's is core's `colour` (colour, fill and border), so the focus ring (a shadow) appears at once. Nova and Rhea write `transition-all`, which core draws, and are exact. Closable with a New York badge version bump and a Migration line, which moves New York's digests, so it waits for a batch of New York bumps. `GAPS['shadcn.badge@new-york']` in `style-motion.spec.ts` and a `test.todo` in `exact-badge.spec.ts`.
- **accordion-trigger-motion.** Three differences of motion on the accordion trigger, which the gate cannot see because it waits 400 ms (`SETTLE_MS`); each was measured on a real Chrome with a fixed-time read (the page's clock crawled, every animation paused at the time). (a) The focus ring: shadcn's trigger is `transition-all` (150 ms, `cubic-bezier(0.4,0,0.2,1)`), so its ring grows in: 50 ms after Tab its shadow is `0 0 0 1.37px` at alpha 0.23 (oklab 0.708 0 0 / 0.229). The kit's ring is the whole `0 0 0 3px` at once, with `transition-duration: 0s` on the summary: a summary takes only padding, radius, bg, color, underline and shadow (`style/decl.ts:226-233`, `SUMMARY_KEYS`), and the details' `transition` is written on the `<details>`, which the summary does not inherit. (b) The chevron's curve: core writes `transition-property:transform;transition-duration:<markerMs>ms` and no timing function (`compile/stylesRules.ts:331`), so the turn is CSS `ease`; shadcn's `transition-transform duration-200` is Tailwind's `cubic-bezier(0.4,0,0.2,1)`. Angle at 50, 100 and 150 ms: kit 73.5, 144.4 and 172.9 degrees; shadcn 42.6, 139.6 and 172.7. Both are at 180 at 200 ms: the kit's chevron runs ahead early. (c) Reduced motion: shadcn's chevron has no `motion-reduce:` variant and still turns (a 200 ms transition runs; angle 0 at the first read after the change); core ends every page that has a transition with `@media (prefers-reduced-motion: reduce){:where(.s-site) *{transition:none!important}}` (`compile/styles.ts:1580`), so the kit's chevron is at 180 degrees at once (`accordion-trigger.spec.ts`). The same kind of difference as `loops-reduced-motion`; no kit setting turns it back on. Needs (core): a `transition` for the summary layer and a timing function for the icon's turn; (c) is accepted. Also Nova and Rhea: the trigger is `transition-all` 150 ms; a summary takes no transition of its own, so the ring (Nova) and the underline appear at once; the slide and the chevron turn (200 ms) are core's (`exact-accordion.{nova,rhea}.spec.ts`, `style-opening.spec.ts`).
- **collapsible-chevron-hover.** The trigger's chevrons are a `shape` (lucide `ChevronsUpDown` as four filled round-capped outlines, as pagination draws its chevrons; a shape's stroke has butt caps). A shape has no hover layer and no `currentColor` paint, so on a light hover shadcn's button turns the chevrons `accent-foreground` and ours keep `foreground`. Measured (`exact-collapsible.spec.ts`): 40 px over at the light hover at 1280, 834 and 390 px, closed and open; the dark hover is 972 px, which is `dark-after-state` (the ghost button; foreground and accent-foreground are one colour in dark, so the chevrons add nothing there). The rest and focus-visible cells are 3 px over, the chevrons' anti-aliasing against lucide's stroke (inside the gate's 10 px). Needs a shape that follows the text colour of its button, or a `hover` layer on a shape.

- **collapsible fade (not a gap).** A deliberate departure from shadcn: `CollapsibleContent` has no class, so Radix opens it instantly, and the block fades the content in over 150 ms (ease out) when it opens, because the owner's rule is that what moves is animated. A `transition` under `style.when` cannot do it: `hidden` is `display: none` (`style/decl.ts:915`), a transition does not run from `display: none`, and core writes no `transition-behavior` or `@starting-style` (probed: the content's opacity jumps to 1). A motion bound to the state does: `trigger: { state: 'expanded', is: 'on' }` (`document/motion.ts:2-9`, `compile/motion.ts:141-161`), opacity 0 to 1, a css keyframe animation (`@keyframes` and `[data-s-expanded="on"] .t{animation:...}`) with no script beyond core's states script. A surface refuses any motion (`validate/surface.ts:280`), so the `default` look is site only and the `still` look, with no fade, is surface-safe. Closing is instant, as in shadcn. The gate shoots after 400 ms, past the fade. Recorded for the stable plan's C1 (a state-bound fade a surface accepts).
- **dialog-sm-breakpoint.** shadcn's content is `max-w-[calc(100%-2rem)]` to 639 px and `sm:max-w-lg` (512 px) from 640 px; its header is `text-center sm:text-left`, its footer `flex-col-reverse sm:flex-row`. Core's layers end at 600 px (phone) and 1024 px (tablet), so the content is 512 px at most from 545 px, and from 601 to 639 px the header is left aligned and the footer a row. Measured from layout (`exact-dialog.spec.ts`, content width, header alignment, footer arrangement): shadcn then Culm, 545 px 513 and 512, 600 px 568 and 512, 601 px 569 and 512 with a left header and a row, 620 px 588 and 512, 639 px 607 and 512; the gate's widths 1280, 834 and 390 px are exact. Needs a width layer at 640 px (the stable plan's "A layer at Tailwind's sm and md"). The sheet's side panels have it too: `w-3/4` has no cap below 640 px and `sm:max-w-sm` is 384 px from it, so from 513 to 639 px shadcn's panel is three quarters of the window and the kit's 384 px; 512 px and under and 640 px and over are exact (`sheet-behaviour.spec.ts`).
- **dialog-close-link.** Cancel and Save changes have a label setting and no link setting. Core allows a link on a button that closes a dialog since pack 25052801 (the button is written as the link and shuts the dialog on the click), so a link setting can be added; the kit has not. A click outside closes the dialog (`closedBy: any`). Not a pixel gap.
- **alert-dialog-sm-variant-padding.** Size sm's footer is `grid grid-cols-2`, two equal columns whatever the buttons hold. Core has `flex: 1 1 0%`, which shares what is left after each item's padding and border, so Continue (the default button, no border) takes 17 px of side padding to equal the outline Cancel's 16 px and 1 px border (R6's one exception). That is data: it holds for the default pair, and for a destructive Continue (no border either), and not otherwise. An outline Continue has its own border on top of the 17 px: the footer is 899 (light) and 815 (dark) px over, Cancel 6,864 and Continue 6,912 px over, at 1280, 834 and 390 px (`exact-alert-dialog.spec.ts`, pinned). The same goes for any bordered Continue, or a Cancel that is not outline. Closest form: the 17 px padding and a guide note ("size sm fits the default pair"). Needs a footer of equal grid tracks (a `grid` layout with `1fr` columns on a row) that does not depend on the buttons' padding; the owner's decision.
- **dialog-form-save.** In the demo, Save changes is the form's submit button. Here Save changes is a button with the command `close` (a button with a command cannot also submit a form: core `validate/tree.ts:2013`), and the footer sits outside the body: a field must be inside a form (`validate/tree.ts:1688-1692`), so the body is a `form` of its own, hidden at first (`required: false`, `validate/required.ts:234-256`; a surface batch cannot set it, `ops/plan.ts:364-370`, so a surface refuses the dialog there first). The two fields post `name` and `username` to the page when the form is submitted (Enter in a field: with two fields and no submit button a browser does not submit); Save changes does not submit them. A form's explicit post names are unique (`validate/origins.ts:185-193`), so Username posts as `username` and a surface refuses it too (`validate/surface.ts:358`). Not a pixel gap. Needs a button that closes a dialog and submits a form, or a form that wraps the footer too. The sheet's Save changes is the same.
- **alert-dialog-sm-breakpoint.** The dialog's gap again (`dialog-sm-breakpoint`) for the alert dialog's content (`max-w-[calc(100%-2rem)]`, `data-[size=default]:sm:max-w-lg`), its header (`text-center`, `sm:group-data-[size=default]/alert-dialog-content:place-items-start`, `text-left`) and footer (`flex-col-reverse sm:flex-row`): the same figures, 545 px 513 and 512, 600 px 568 and 512, 601 px 569 and 512 with a left header and a row, 620 px 588 and 512, 639 px 607 and 512 (shadcn then Culm; `exact-alert-dialog.spec.ts`); the gate's widths are exact. It is the default size's gap: size `sm` changes nothing at 640 px in shadcn (`data-[size=sm]:max-w-xs`, the header centred and the footer `grid-cols-2` at every width), is drawn that way (the panel is 320 px wide with `maxWidth: fill`, as shadcn's `w-full max-w-xs`) and has none (`exact-alert-dialog.spec.ts`: 320 px wide at 340 and 320 px screens, the screen wide at 280).
- **alert-dialog-cancel-link.** A button that has a command cannot also have a link (`validate/tree.ts:2013`), so Cancel has a label setting and no link setting. Continue is a link (`actionLink`, the home page at first): it does not close the dialog itself, where shadcn's `AlertDialogAction` does (the page changes, or a link to the open page leaves the dialog open). Not a pixel gap: every cell is exact. Needs a button that closes a dialog and then follows its link (the stable plan, "A `::backdrop` rule on a dialog ...").
- **dialog-width-font-size.** shadcn's `max-w-[calc(100%-2rem)]` has no form in core: a width and a max width are `fit`, `fill` or a size in px, %, ch, vh or vw (`style/decl.ts:146-165` at 952ca886, `SizeV`; `sizeCss`: `fit` is `fit-content`, `fill` is `100%`), and `inset` takes offsets with no auto, so no pair of insets stretches a width (the sub-20-minute search of task M3: `width`, `maxWidth`, `inset` left and right of 16 px, `margin`, `pin` (`decl.ts:946-953`, top or bottom only, edge to edge)). A modal `<dialog>` is clamped by the browser to `max-width: calc(100% - 6px - 2em)`, so the dialog and the alert dialog set the panel's `size` to 13: 2em is 26 px and with the 6 it is 32, shadcn's `2rem`. Measured exact at 1280, 834 and 390 px (the open dialog is 512 px wide at x 384 and 161, 358 wide at x 16, as shadcn's), and in short viewports. The cost is two, both measured. (a) A site whose `styles.textRange` starts above 13 refuses both blocks at `panel`, `style.base.size` ("A text size of 13 is outside the site's range of 14 to 48.", `validate/required.ts:220-227`): a regression against 93ebc64, where both validated on a site with a minimum of 14; the blocks that already refuse it are the six that draw 12 px text (attachment, attachment-group, badge, bubble's `confirm` look, kbd and message; checked with a text range of 14 to 48). (b) A text, a heading or a link button a site adds inside the panel with no size inherits the 13 (measured: a plain text 13 px, an `h3` 15.21 px, a link button 13 px); every text, button, field and icon of the block sets its own size (a unit test holds it) and both guides say so. The lever goes when core has a width form (asked of core, with the owner; no ruling yet). Closed in task M3 (it was `dialog-open-animation`): the dialog and the alert dialog fade and zoom from 95% in 200 ms, ease out, and back on closing, with core's `backdrop` fading (`opening.spec.ts`; core 952ca886's `opening` and `backdrop` on a dialog layer, `compile/opening.ts`, `compile/styles.ts`). Its `test.todo` is in `packages/shadcn/__browser__/exact-dialog.spec.ts`. Not a pixel gap: every cell is exact.
- **dialog-ease-curve.** shadcn's content and overlay animate with tw-animate-css's `animate-in` and `animate-out`: `enter|exit var(--tw-animation-duration, var(--tw-duration, .15s)) var(--tw-ease, ease)` (tw-animate-css 1.4.0, the version `apps/v4/package.json` names at the commit, `dist/tw-animate.css`). The content has `duration-200` (`dialog.tsx:64`, 200 ms) and no `ease-*` class, so its curve is CSS `ease`, `cubic-bezier(0.25,0.1,0.25,1)`; the overlay has no duration class (`dialog.tsx:42`), so it runs the default 150 ms, also `ease`; `alert-dialog.tsx` is the same (one `duration-200`, on the content). The kit runs the panel (opacity and scale) and the backdrop all at 200 ms on core's `out`, `cubic-bezier(0,0,0.2,1)`: core has no `ease` curve (`EASES`, `style/decl.ts:269-277` at 952ca886: smooth, out, in-out, spring, linear, sine), and the backdrop takes the dialog's timing (`compile/opening.ts:79-90`, `backdropRules`), so it cannot run 150 ms beside a 200 ms panel. The largest gap in progress between `out` and `ease` is 0.225, 28 ms in (14% of the time); `smooth` would be 0.173 at 24%, so `out` stays (no tree change). Not a pixel gap: the gate shoots after the settle. Needs (core): an `ease` curve, and a backdrop with its own length. Its `test.todo` is in `packages/shadcn/__browser__/exact-dialog.spec.ts`. The kit's `animated` questionnaire look also uses core's `ease-out` for shadcn's `animate-in` (`var(--tw-ease, ease)`, about 0.80 at half time against 0.75). Pinned by `style-opening-n5.spec.ts`. The drawer: vaul's slide is `cubic-bezier(.32,.72,0,1)` over 500 ms and Base UI's `cubic-bezier(0.22,1,0.36,1)` over 450; at 30% of the time the sheet has gone 85% and 83% of the way, the kit's `out` 64%. Tried: `spring` is 91% at 30% but overshoots 9% (the sheet would bounce past its edge), `smooth` 37%, `sine` 19%, `in-out` 11%; no core curve is closer, so it stays `out`. The navigation menu's popup (Nova, Rhea) is Base UI's `cubic-bezier(0.22,1,0.36,1)` over 350 ms.
- **page-css-ceiling.** Core refuses a page whose css is over 16,000 bytes (`RESOURCE_LIMIT_EXCEEDED`). Not a pixel gap: the blocks are exact. Measured on core 0.0.1-beta.10 (its shared rules lowered every page): the folder-site page with two cards, the small button and the kit's other blocks is 24,925 bytes, 8,925 over; a card, the dialog, the contact form and 15 buttons is 19,151, 3,151 over; one page holding every block is 52,526, 36,526 over. Some pairs of blocks are over as well, nearly all with `shadcn.questionnaire` (11,788 to 12,347 bytes alone). `weight.spec.ts` pins every size, names each pair by style and has a `test.todo('gap page-css-ceiling ...')` for each. By ruling (controller, 2026-12-17) nothing is trimmed: a site that needs such a page raises `limits.css` in its `culm.json`. The history of each size is in git. The focus-outline change (2026-12-27) put five more pairs over (656 to 661 across the three styles) and four more chart pages (New York: area-legend with ai.chain-of-thought, bar-stacked with drawer, pie-interactive with spinner and with field-text); New York's input-group ring and the chart Select's button, later the same day, put four New York pairs more over (665: `field-layout` and `input-group`, each with `ai.model-selector` and `ai.prompt-input`) and one chart page (area-interactive with a button); the three-chart page counts below were not counted again after it. **Charts (round 3b):** three charts in cards with a heading and a button fit (area, bar and pie 14,481 B; line, bar with labels and a tooltip chart 14,359 B), a second area chart costs 14 B, and six charts of mixed types do not (16,926 B, 926 over; 13,462 B with no hover tooltips). What is left of the six is the motion (the reveals and the ring wedges, one set of keyframes each, none shared) and the hover tooltips (3,464 B). **Some dashboards of three charts no longer build.** The tooltip's colour bar, the line and area cards' clip and a line's dots under the open tooltip (2026-12-24) cost tens of bytes: of the 50,140 three-chart pages (a heading, a button, any three charts) that built before, 140 are now over 16,000 B, all of them within 241 B of it before, and 5 that were over now build (the dots' stacking alone is 44 of the 140 and one of the 6 that built without it). bar-stacked's cursor band (2026-12-27; it lies under the grid lines, where shadcn's covers them: putting the grid under it is 81 B more and stops 5 more of these pages) costs it 327 B alone and 249 to 438 B in a page of three: 58 more of those pages are over, and none newly builds. chart-bar-stacked alone is now 8,761 B (8,434 without the band). So of the 50,005 three-chart pages that fit just before the band (the 50,140 above, less the 140, plus the 5), 49,947 fit now. Raise `limits.css` for such a page. Series names longer than the demos' add about 50 B a chart. Core asks that would bring six under the ceiling: equal keyframes and equal animation rules as one (six by about 1.1 KB) and `draw` on a path as css, not on the script (each ring's wedges from about 2 KB to about 0.3 KB, six by about 3.5 KB); an optional data table (core 0.0.1-beta.10, `looks[].optional`) is 0.4 KB of css and 6.6 KB of html on six.
- **range-input.** `shadcn.slider` is built (Wave 2 t1) on core's `range` input (beta10 Task 1.7): a 6 px track (4 px in Nova and Rhea), a 16 px thumb (12 px in Nova), value, min, max, step, disabled and a label. The filled part is a hard-stop gradient on the track that the Value setting moves (gap slider-live-fill); the rest cells are 90 to 220 px over (New York 170/133 light/dark, Nova 90/86, Rhea 201/151 at 1280 px; was 2,500 to 7,500). Left: one thumb only (shadcn's range and multiple examples with two and three thumbs, the vertical form and the controlled readout are not drawn), and the thumb (gap slider-thumb). Fixed by a multi-thumb input.
- **empty-md-breakpoint.** shadcn's Empty is `p-6` (24 px) and `md:p-12` (48 px) from 768 px (Tailwind's `md`). Core's only width layers are `tablet` (`max-width: 1024px`) and `phone` (`max-width: 600px`, `compile/styles.ts`), so a padding can change at 600 or at 1024 px and not at 768: `shadcn.empty` is 24 px to 600 px and 48 px above, which matches at the gate's widths (1280 and 834 px: 48, 390 px: 24; 0 px over in all cells) and differs from 601 to 767 px. Ruled out from core source (`compile/styles.ts` layers): the padding on the `tablet` layer (changes at 1024 px, wrong at 834 px), two copies of the block shown by layer (a layer reaches 1024 px or 600 px, never 768 px) and a percentage or a step for the padding (core has no `clamp` or `calc`). Measured at 700 px (`exact-empty.spec.ts`): the padding is 24 px in shadcn and 48 px here on every side, so the Culm empty is 48 px taller (the test reads both from the browser; the gate shoots only 1280, 834 and 390 px). Needs a breakpoint layer between `phone` and `tablet`, or a custom width for a layer (stable plan, "Core next steps").
- **item-link-focus.** shadcn's link form is the Item itself as an `a` (`asChild`): `[a]:hover:bg-accent/50` on hover and `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50` on focus. Core's containers take no link (only `button`, `image`, `icon` and a text run do; a button is a leaf with no children, and the image's `a` takes no part in layout), so the plain item is not a link. Designs tried (read from `document/kinds.ts`, `style/decl.ts`, `compile/stylesRules.ts`, and measured): (1) a transparent `button` laid over the whole item (inset -1 px, so it is the border box) with the hover fill on the link itself: the fill is painted over the text, 6,307 px over at 1280 px (4,087 at 390 px) hovered; (2) the same link under the content: not possible, a node has no `pointer-events` decl, so the content would take the hover at the middle of the item; (3) the hover fill on the item itself (`hover` is a layer every kind has) and the link transparent above it: the pointer over the link is over the item, so the fill shows under the text: 0 px over hovered and at rest in all 12 cells. That is the shipped design (`linked`: the link is shown, the item takes `hover.bg` `accent-50`). Its focus ring is on the link (`focus` is `:focus-visible` of the node itself, and a container is never focused): `border-ring` and the 3 px `ring-ring/50` drawn over the item's own 1 px border, whose antialiased corners are painted twice: 58 px over in light and 52 in dark at 1280, 834 and 390 px alike (the gate allows 10). Not closed by painting the border on the link only (the item's border would then differ at rest, and the `variant` setting and the link would both write it). Pinned in `exact-item.spec.ts` with `test.todo('gap item-link-focus ...')`. Needs a `link` prop on the container kinds (then the item is the `a` and the ring is its own), or an inset shadow layer. With the link on, the action is hidden in the same block (the link covers it).
  - **Closed in Nova and Rhea (W3 e2).** Core has `focusWithin` on containers (`.c:where(:focus-within)`, as the attachment uses it): the `link` option of `linked` writes `$root.style.focusWithin` (border `ring`, a 3 px `ring-50` shadow) and the cover has no focus layer of its own, so the item draws the ring as shadcn's does: 0 px over in focus-visible and hover, both styles, both schemes, three widths. The layer is written by the option, not on the root for good, or a focused action button would ring the item. Limits: `:focus-within` also shows on a mouse press on the link, where shadcn's `focus-visible` does not; the link takes `RING_ELSEWHERE`, so no outline is drawn (gap focus-mark-on-ancestor). New York's tree is unchanged (58 and 52 px over; the cure would be the same and moves its tree: a bump and a Migration line).
- **contrast-disabled-addon.** `shadcn.input-group`'s `disabled` setting draws shadcn's 50% opacity (`opacity: 0.5` on the addon, the input and the button): the addon text reads 1.9:1 in light and 2.6:1 in dark, and the button's the same (18 findings on the 3 compositions with an addon text, `start`, `block-start` and `block-end`, and 6 on the `end` look's button). Nova reads 1.3:1 and 1.5:1: shadcn dims the group (`has-disabled:opacity-50`) and the addon (`group-data-[disabled=true]/input-group:opacity-50`) both. Rhea reads 1.8:1 and 2.5:1 on its filled field. Under the 3:1 floor, so no entry that covers it (the field's own 3.3:1 is allowed; Rhea's enabled addon, 4.1:1, has one). Core skips a control only when it is `:disabled` (tools `measure/contrast.ts:171-172`), and core has no `disabled` prop on a text, a button here or a field (gap disabled-attribute). Not a pixel gap. Closest form: the exact 50% opacity. Core change: the `disabled` prop of gap disabled-attribute on a text and a group, with check leaving it out as it leaves a `:disabled` control. `check.spec.ts` carries `test.todo('gap contrast-disabled-addon ...')`.
- **tabular-nums.** the questionnaire's progress text is `tabular-nums`; core has no `font-variant-numeric` declaration (the same gap as shadcn.trace's description and `shadcn.ai.reasoning`'s duration: 245 px over, 432 with the focus ring). Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap tabular-nums ...')`.
- **trace-content-slide.** (`shadcn.trace`, `shadcn.ai.reasoning`, `.tool` and `.sources`) shadcn.trace's collapsible content slides its height in 200 ms on Tailwind's default curve cubic-bezier(0.4,0,0.2,1). Core's `details` opening slide cannot draw the row (its summary is text with one trailing icon that turns 180 degrees: no leading 16 px icon, no 90 degree chevron, no description, and `open` styles only the details itself), and a state-hidden node is display: none, which never transitions; so the detail fades in over 200 ms, on core's ease-out (a motion step takes linear, ease-out or expo-out only, written cubic-bezier(.333,.667,.667,1)). Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap trace-content-slide ...')`.
- **ai-split-text.** shadcn's title is three text nodes ("Failed to run", " ", the command: React writes them apart) and Chrome places a split run up to half a pixel off a single run, so the "i" of "--version" in `shadcn.ai.tool`'s open error row is a pixel column off (29 px over). Merging the nodes on the reference takes it to 13 px (`exact-ai-proofs.rhea.spec.ts`); the other 13 are not explained. The same split is most of the plan's description ("4 of 4 done" is four text nodes): with the nodes merged and `tabular-nums` off the plan cells are 11 to 15 px over, the check marks (`ai-icon-set`). This replaces `ai-split-text`, which blamed the chevron: it was the text.
- **ai-ellipsis.** shadcn cuts a long title with `truncate`, at a letter ("of ..."); core's `clampLines: 1` breaks at a word ("of..."), so at 390 px a cut title in a trace row ends earlier (172 px in the stack trace's invoice looks with everything else removed). Core ask: a one-line text that ends in an ellipsis at a letter (`white-space: nowrap; text-overflow: ellipsis`).
- **ai-reset-forced-colors.** `shadcn.ai.chat`'s reset button keeps core's refresh-cw in a clear colour under its own rotate-cw (its label then stays screen-reader only). Forced colours (Windows high contrast) replace the clear colour, so both arrows are drawn over each other; the button works and keeps its name. Core ask: an icon-only button whose label is not drawn, or lucide's rotate-cw in the icon set. The exchange look's Edit and Retry buttons are made the same way (the pencil and lucide's refresh-ccw over a clear copy glyph) and draw both there too. Those two arrows of their own also keep the muted colour under the pointer, where shadcn's ghost button (and the footer's core icons) turn to the foreground colour: a shape cannot follow its button's hover.
- **ai-code-wrap.** shadcn wraps the lines of its code blocks (`data-wrap`, pre-wrap) and the kit's `pre` does not (see `code-block-wrap`). At 390 px the output boxes of `shadcn.ai.terminal` and `.stack-trace` differ in height. At 1280 px, where the lines fit, `shadcn.ai.terminal` is still 197 to 675 px over from this alone: with the reference's code not wrapped it is 0 to 13 (`exact-ai-proofs.rhea.spec.ts`). The output's symbols are not the cause.
- **ai-code-max-height.** shadcn caps an output at 256 px (`max-h-64`) with a vertical scroll and a scrollbar track; core's overflow is one axis, so `shadcn.ai.terminal` caps a long output with a vertical scroll and no track, and cuts a long line (at 390 px; what stays in the failed run at 1280 px is `ai-code-wrap`). The cap is put on a row whose text has 12 lines or more as inserted: a shorter output that an author makes long later is not capped, where shadcn always caps (the same in every AI element with code).
- **ai-icon-set.** (also `shadcn.ai.file-tree`'s file icons: the folded corner, 44 px, proved by hiding every icon on both pages.) Core's icon set has no circle-check and no arrow-up-right: `shadcn.ai.reasoning`'s duration look and `shadcn.ai.sources` draw them as the filled outline of lucide's round-capped stroke (a shape's stroke has butt caps), so the `icon` setting of the duration look does not exist; 213 px over on the sources' arrows, 0 on the check. `shadcn.ai.chat`'s reset arrow (rotate-cw) and empty-state circle are stroked shapes, with butt caps and no round joins where lucide has both; 81 px over on the empty look.
- **ai-inline-flow.** `shadcn.ai.inline-citation` is the chip and its card; shadcn's demo sets chips inside running text. Core's text runs can be links with a background and radius, but a run is not a button and opens no card, and a button cannot sit in a line of text: so the sentence is a text block and the chip a block beside it. Closes when core can place a button inside a text flow. Also (`shadcn.ai.context`): the trigger's two text nodes are `ai-split-text`.
- **ai-model-filter.** shadcn's old model selector had a search field (a Command); the new one is two plain menus, and its docs say "a menu has no search field", so `shadcn.ai.model-selector` draws none. A filter that narrows the list as the visitor types needs a script and core has no declarative filter of a list of items, so nothing stands in its place and no field is drawn that would look broken. Also: the button's words do not follow the chosen item (a script sets them; set the words with the `model` and `effort` settings), and the effort button's two words (a muted "Effort" and "Medium", a gap of 8) are one label with two typographic spaces between them (`ai-split-text`: 0.01 px in its width, 58 px at 1280). Closes with a filter on a list and a text bound to a state.
- **prompt-enter-send.** In shadcn Enter in the text area sends the message and Shift+Enter adds a line (`onKeyDown` calls `requestSubmit`); in core Enter in a text area adds a line and has no key handler, so a connected `shadcn.ai.prompt-input` is sent by its Send button only. Closes with a key trigger on a field (`on: 'key'`) that can submit its form.
- **prompt-attach.** shadcn's attach button clicks a hidden file input and lists the files as attachments above the text area; core has no file field, so the button of `shadcn.ai.prompt-input` does nothing (type button) and no attachment row appears (put `shadcn.attachment` blocks above the form by hand). Closes with a file field.
- **prompt-can-send.** shadcn's Send button is disabled until the text area holds text (a state of the demo's script); `shadcn.ai.prompt-input` shows it disabled (half opacity) as inserted and the setting `send_state` enables it (and a button that posts must also be `type` submit: the guide says how, as the login screens do). Closes with a state of a form that is on when a field has a value.
- **ai-chat-css-ceiling.** The chat is over core's 16,000 B of css per page, so a site that uses it moves the ceiling (ruling: the full thread look stays). shadcn.ai.chat: set limits.css to 32000 in culm.json (the thread on a `culm init` site: 27,036 B New York, 26,870 Nova, 27,292 Rhea, plus 4,000 rounded up; `empty` alone is up to 18,620).
- **ai-chat-scroller.** `shadcn.ai.chat` is a frame of the kit's parts and stays static; a transcript that scrolls by script is shadcn.message-scroller. What this static frame can do is a column of the messages that scrolls (`overflow scroll-y`, the browser's own thin scrollbar, as shadcn's `scrollbar-thin`) with the newest message last: the visitor scrolls it, and an author orders the messages. It cannot keep its place while a reply grows, follow the reply while the visitor stays at the live edge, anchor to the person's turn (`scrollAnchor`), fade the edge (`scroll-fade-b`, a scrollbar gutter) or show the "Scroll to end" button: those are script (scroll position, a resize observer, state). Closes with a declarative scroll anchor (`end`) and a scroll position as a state. The gutter is seen without any of that: shadcn's thread keeps the room of its scrollbar while nothing overflows (`scrollbar-gutter: stable`) and core has no such declaration, so where scrollbars are always drawn (a Mac with a mouse, Windows) the kit's thread is 11 px wider than shadcn's until it overflows (asserted in `exact-ai-computed.rhea.spec.ts`).
- **message-scroller-gutter.** shadcn's viewport has `scrollbar-gutter-stable`; core has no declaration for it, so with classic scrollbars the messages narrow by the bar's width when the transcript first overflows. A replaying preview keeps the room from the first press. Nothing moves when the module starts (`islands-scroller`, which fails when core writes the gutter).
- **message-scroller-first-paint.** shadcn keeps the transcript unseen until it is placed. A block cannot say so without hiding it for a visitor with no script, so a transcript that opens at its end or last turn shows the top until the module has run. Measured 2026-12-28 on built sites served from one Mac (compressed, files cached; five visits each): with no network delay and on every second visit the transcript is placed 2 to 25 ms before first paint; on a first visit it is painted 147 to 170 ms before it is placed on Chrome's Fast 4G and 569 to 595 ms on Slow 4G (group-chat, opening-position, load-history; group-chat moves 18 px, the others 112 and 535). Drawing it from the end by the tree was looked at: core's `direction` is `row` or `column` only and it has no initial scroll position (`islands.spec`, which fails when either opens).
- **What a comparison with the live page shows that is not a gap (2026-12-29).** Its blue primary is the docs site's theme token; the kit's is neutral. Its font is the site's own (Geist, `-webkit-font-smoothing: antialiased`), so lines there break at other words and dark text reads lighter: 31 of 31 paragraphs break as the kit's do when live's are set in `system-ui`. Its Opening Position and Keeping Context Visible previews are placed before they are laid out when the page loads with them out of view: in view from the start they rest at scrollTop 115 of 640 and 94 of 423, as the kit does (116, 94). Without the module the preset menu opens below its select; the module lays the chosen row over it, as shadcn's.
- **message-scroller-no-island-inside.** The module's island holds the whole card, messages too, because core writes a node's id only inside its island; a combobox, calendar or other scripted block put into a message does not compile (`__tests__/islands.spec.ts`).
- **ai-chat-markdown.** The reply of the chat demo is streamed markdown (Streamdown): `shadcn.ai.chat`'s thread look draws it as static text. Inline code is a run with a fill and a 6 px radius and no padding (a run takes none: shadcn's `px-1 py-0.5`), so the text after each code span starts a few px earlier. Tried and not taken: a space inside the filled run (U+0020, U+2009, U+200A, U+202F and U+2006 each measure 7.59 px in the code font, not 4, and are copied with the word, so a copied file path carries characters that are not in it). Not built: pads as filled runs of another size or font (core writes one element a run, so each gets its own rounded corners, and they are copied too). Closes with a padding of a run; the list is two rows with a 5 px disc each, and a wrapped line hangs under the text (shadcn's `list-inside` puts it under the disc; 4,800 of the thread's pixels at 390 px: core has no list marker, first-line indent or inline shape, and closes with a marker inside the text's flow); the code line has shiki's colours as literal light and dark values on its runs (not the Look's, as on shadcn's page; the `code` setting writes the line back in one colour). The Add context menu's items draw their icons over the row (the paperclip and the telescope are stroked shapes, `ai-icon-set`), and the empty state's dashed message circle is a stroked shape with butt caps (`ai-icon-set`). The pins and what removing the causes leaves are in exact-ai2.rhea.spec.ts and exact-ai-proofs.rhea.spec.ts.
- **ai-trigger-name.** The name of a row's button or a source's link for a screen reader is its own setting (`rowName`, `summaryName`, `name` to `name3`): a text setting writes runs and core's button label is a plain string, so one setting cannot write the visible title and the name. Edit both when you change a title.
- **ai-checkpoint-name.** shadcn's Restore button is named "Restore to <label>"; core's button has no aria-label, so its name is its words, "Restore".
- **ai-live.** Streaming text, the elapsed-time counter, a row that opens while the model thinks and closes itself when it finishes, and a confirmation that turns into a tool line once answered need script and live data. The kit draws each state as a look (`thought`, `duration`, `thinking`, `ran`, `failed`, `running`, `denied`, `confirmation`), and the running looks' shimmer plays in css.
- **ai-sources-new-tab.** shadcn's source links have `target="_blank"` and "(opens in a new tab)" for a screen reader; a core button link opens in the same tab (the same gap as `shadcn.trace`'s link look).
- **destructive-gamut.** shadcn.code-block's dark destructive fill is `bg-destructive/10` on oklch(0.704 0.191 22.216), which is out of gamut by 1.42 of 255; the palette holds its per-channel clamp #ff6467 (SOURCE.md, Conversion R4), and core takes hex colours only. Under a 10% fill enough pixels cross the gate's floor: Rhea's destructive cell is 29 px over in dark at every width (Nova has no fill); the exact oklch as the fill gives 0 px. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap destructive-gamut ...')`.
- **code-block-actions-noscript.** shadcn.code-block's floating actions are `opacity-0` until the block is hovered or holds focus (`group-hover`, `group-focus-within`, CSS only); the kit reveals them with a states-script trigger (`data-s-reveal`), because core refuses a focusWithin opacity ("a focusWithin layer changes paint only"). Without the states script the actions stay at opacity 0 and the copy button, a script action, does nothing either: a visitor with JS off, and the editor canvas. The canvas (compile mode 'edit') ships no scripts (compile/page.js: scripts only when mode is 'live'; "the editor's canvas runs none"), writes data-s-reveal="off", and a read of node_modules/@culmjs/core and tools finds no state preview there, so an author cannot see the actions they placed. Settled: the rest state stays hidden (an inverted default shown at rest flashes visible on every load); the fix is a core or editor one (show `when` states in edit mode, or a CSS-only focus-within opacity). Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap code-block-actions-noscript ...')`.
- **code-block-copy-check.** shadcn.code-block's copy button shows a check icon after a copy; core's copy shows the button's words (`done`), the icon stays. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap code-block-copy-check ...')`.
- **code-block-wrap.** shadcn.code-block has a `wrap` option (`whitespace-pre-wrap`); a core code text is a `pre`, which never wraps. Where scrollbars are always drawn (a Mac with a mouse, Windows) this shows: the code boxes of `shadcn.ai.test-results` (in the docs thread at 1280 and 390 px) and `shadcn.ai.terminal` (at 390) have an 11 px horizontal scrollbar that shadcn's, which wraps, do not. The bar stays: it is the only handle on the cut text for a mouse (asserted in `parity-arranged.spec.ts`). Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap code-block-wrap ...')`.
- **code-block-syntax.** shadcn.code-block draws shiki tokens (colours per token), the footer and a scrolling `max-h`; the kit draws plain text in one colour, no footer and no max-height. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap code-block-syntax ...')`.
- **questionnaire-radio-ring.** Shadcn draws a picked radio as a filled disc with its dot on it; in Nova and New York the kit draws one box whose thick primary border is the ring round a primary-foreground dot. Same shape, at once, with anti-aliased edges some levels apart (+65 px over a picked row in Nova; 10x shows no difference of shape). Rhea, whose dot has its own size in dark, draws the dot as a child. Reason: the child dot costs about 250 B a page in Nova, which takes pairs of blocks that fit over core's 16,000 B ceiling.
- **questionnaire-checked-border.** shadcn draws a checked choice's border and fill as one box (the fill under the border); the kit draws the row's own border and a Checked layer above it, so the checked edge is a few levels off: Nova at the four corners only (3 to 10 levels), Rhea along the outline (light 2 levels, dark 10 lighter). Fix path (the re-review, measured at 1280 on Rhea's first-choice cell): an opaque border colour on the layer, primary/40 over primary/10 over the background composited in sRGB, takes Rhea dark from 1,183 to 196 px a checked row (corners only); Rhea light keeps the translucent border (59 px against 207 px opaque). A hex fit is tied to the neutral base, so the composite is a palette value per base, light and dark, used in the layer's dark layer; the palette is at its cap, so it is not built. Or one box with a border that changes by state (a `when` on the row: nine more rule sets) or a lighter flow. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-checked-border ...')`.
- **questionnaire-step-focus.** shadcn focuses the newly active question after Next or Previous; core has no focus action. The kit has one Previous and one Next outside the panels (stepping by one), so a keyboard user's focus stays on the button they pressed, except where it gives way: Next on stepping to question 3 (Submit takes its place) and Previous on stepping to question 1, where focus falls to the page. Needs a focus action or a `focus` target on a step trigger. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-step-focus ...')`.
- **questionnaire-submit.** shadcn.questionnaire's Root is a native form that validates every enabled item and, on failure, keeps or opens the invalid one; its Submit posts the answers. The kit's Submit is a link (`submitLink`): it neither validates nor sends the answers, so Next, Next, Submit with nothing answered leaves the page and no answer is ever sent. The block's `guide` says so. Needs form fields that hold the answers (gap questionnaire-answer-state) and a form submit core can run while the panels step. The exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-submit ...')`.
- **questionnaire-answer-state.** shadcn.questionnaire's choices are native radios and checkboxes, so the chosen answer is exposed to a screen reader as checked. The kit's choices are buttons that set a page state: a single choice has no checked or pressed state, and a multiple one gets core's `aria-expanded` from its toggle. The look is exact; the semantics are not. The block's `guide` says so. The exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-answer-state ...')`.
- **questionnaire-freeform.** shadcn.questionnaire has a freeform input among the choices, a skip, answer shortcuts, validation with an error and a disabled choice; the kit draws the choices, Previous, Next and Submit only. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-freeform ...')`.
- **questionnaire-compositions.** shadcn.questionnaire inside a Card or a Dialog (the docs' last two examples) is not drawn: no block takes a questionnaire as content. Not a pixel gap beyond what the exact specs pin; the exact specs of `packages/shadcn/__browser__/exact-n5.ts` carry `test.todo('gap questionnaire-compositions ...')`.
- **contrast-pending-step.** (also `shadcn.ai.reasoning`'s duration, `/70` muted) shadcn.trace's pending step is `opacity-60` on `text-muted-foreground`, and its description is `/70` of that (shadcn's own colours, kept: the kit matches shadcn). `culm check` reads the title at 2.2:1 in light and 3.3:1 in dark, the description at 1.7 to 2.6:1 in light and 2.2 to 4:1 in dark, under core's 3:1 floor, so no allow can cover them (parts `title`, `title2`, `title3`, `description`). A part under the floor in one scheme is a gap in both. Not a pixel gap. Core change: none the kit can ask for without leaving shadcn's colour; an owner who wants the check clean sets the pending opacity higher. `check.spec.ts` carries `test.todo('gap contrast-pending-step ...')`.
- **contrast-disabled-tab.** The `disabled` look of `shadcn.tabs` draws shadcn's `text-foreground/60` at 50% opacity: 2:1 in light and 2.5:1 in dark, under the 3:1 floor, so no entry covers it. Check leaves out only a `:disabled` control, and this tab is a row with a text (gap tabs-attribute-names). Not a pixel gap. Core change: a disabled tab that check leaves out. `test.todo` in `check.spec.ts`.
- **popup-anchor.** The popover, the dropdown menu, the menubar, the navigation menu, the hover card and the tooltip are core's anchored popover layer (`anchor`): they open at the trigger and flip at the window's edge (measured in Chrome in the three styles: a hover card near the bottom of a short window opens above its trigger, a tooltip at the top of the window opens below it). With the trigger at the right edge at 390 px every one stays whole (the hover card and a long tooltip end at 390 px): core's anchor does not shift along the align axis, but the browser keeps a panel inside the window. The navigation menu's 396 px panel is wider than a phone. A tooltip moved in like that keeps its arrow in the middle of the bubble, which no longer points at the trigger (tooltip-arrow-shift).
- **popup-escape.** Opening a popover or a menu does not move focus into it (shadcn focuses the content): a popover layer takes no `autofocus`, the popover holds nothing focusable, and a menu is entered with ArrowDown on its trigger (also after a mouse opening, in Safari too) or Tab; Escape returns focus to the trigger, and from a submenu to its sub-trigger. Escape closes a hover card and a tooltip at once, with the focus left on the trigger, as shadcn's do.
- **dropdown-menu-keys.** ArrowDown, ArrowUp, Home and End move between a menu's items (core `keys: arrows` on each panel of the dropdown menu and the menubar, and on the navigation menu's panel: the ends wrap, a disabled item is passed over, ArrowDown on the open trigger enters it; no `keys` on the menubar's bar or the navigation menu's list, where ArrowDown would move along it). ArrowRight on the dropdown menu's sub-trigger opens its submenu and goes to the first item; ArrowLeft and Escape close it and give the focus back to the sub-trigger. Enter on the sub-trigger opens the submenu but leaves the focus on the row, so ArrowDown then goes to the next item (ArrowRight enters it). Not built: typeahead, moving between the menus of a menubar while one is open, focus on the first item when a menu opens by the keyboard, Tab leaving the menu.
- **menu-roles.** The menu items are buttons, not `role=menu`, `menuitem`, `menuitemcheckbox` and `menuitemradio`: a check or radio item has no `aria-checked`, the trigger has no `aria-haspopup=menu`, and the menu is not focused when it opens. Core has no `role` prop on a node.
- **menu-user-select.** shadcn's items are `select-none` (and `cursor-default`, which the kit draws): the rows' text can be selected, since core has no `user-select` decl. The rows are 28 px (Nova) and 32 px (New York, Rhea) high, as in shadcn: small for a finger, and no change from shadcn.
- **menubar-hover-switch.** While one menu is open, hovering another trigger switches to it in shadcn (Radix and Base UI, checked live in Nova and New York); the kit's triggers open on a click only, so another menu is opened by clicking its trigger (a popover layer closes the first on its own). Tried and not kept: core's `openOn: "hover"` on the File and Edit triggers (measured in Chrome, Nova). A mouse resting on a trigger then opens its menu without any click, which shadcn's does not; after a click-opened File, hovering Edit does not switch (core's hover layer does not open while that would close a layer a click opened); after a hover-opened File, hovering Edit switches. So core's form gives hover-to-open and a switch only between hover-opened menus, never shadcn's click-first switch. Needs core: an `openOn` that opens on a rest only while a sibling menu of the same bar is open.
- **menubar-item-kinds.** `shadcn.menubar` draws File and Edit with button items (a click or Enter closes the menu), a shortcut, a disabled row and a separator (the docs' Basic example). The docs demo's checkbox items, radio items, submenus (Share, Find), item icons, inset items and labels are not built: a submenu and a checked item can now be built as the dropdown menu's are (an anchored layer and a state per item), but are not.
- **menubar-focus-outline.** shadcn's menubar triggers show no outline on keyboard focus (`outline-none`; the open fill is the only mark). Core keeps the browser's outline on a focused button unless another mark replaces it, so the kit's File and Edit triggers show core's outline: DELIBERATE, not an oversight. The focus-visible cells of `exact-menubar*.spec.ts` are pinned at the measured counts (see the specs); hover and rest are exact.
- **navigation-menu-panels.** `shadcn.navigation-menu` draws one panel (Getting started, three links) and a Documentation link. The trigger opens on a click and when the pointer rests on it for 150 ms (core's fixed `openOn: "hover"` delays; Radix's defaults are about 200 ms to open and 300 ms to skip the delay between items, from its docs, not measured); the panel stays while the pointer is on the trigger or the panel or crossing between them (tested in 2 px steps) and closes 300 ms after both are left. Not built: several panels in one shared viewport that slides between items (`data-[motion=from-end]:slide-in-from-right-52`) and its indicator; Tab leaving the panel does not close it.
- **navigation-menu-close-ms.** Base UI's navigation menu popup opens in 350 ms and closes in 150 ms (`data-ending-style:duration-150`); core's `opening` transition has one duration for both, so the kit's panel closes in the time it opens (350 ms in Nova and Rhea, 150 in New York, which matches).
- **navigation-menu-phone.** The navigation menu's panel is 392 to 402 px wide and the phone is 390 px: the reference page (static markup at its desktop widths) and the kit both overflow it, so the panel and its links have exact cells at 1280 and 834 px only, and `culm check` reports the panel as 28 px past the screen (the open panel is not on a page `check` reads while it is hidden). shadcn's panel is `w-full` under `md`.
- **navigation-menu-open-focus.** Two cases of the open trigger's focus fill. After a mouse click New York's open trigger keeps the full fill (`data-[state=open]:focus:bg-accent`) while it has focus, even with the pointer away; core's `focus` layer is `:focus-visible` only, so the kit shows the open fill (accent/50) once the pointer leaves (a wrapper with `focusWithin` might close it: not tried). In Nova and Rhea shadcn's open fill (`data-popup-open:bg-muted/50`) wins over focus, so the open trigger at keyboard focus is the 50% fill, while the kit's focus layer fills it whole under the open gradient: 4,438 and 4,483 pixels over in Nova, 4,264 and 4,306 in Rhea at 1280 px (light and dark), pinned. The open fill under the pointer is exact (a flat `gradient` of the 50% colour in the `when` layer, over the hover layer's solid `bg`).
- **navigation-menu-link-ring.** At keyboard focus shadcn's panel links draw a 3 px ring (`focus-visible:ring-3 ring-ring/50`), but on the generated reference page their computed ring is `0 0 0 calc(0px + 0px)` (the `a` matches `:focus-visible` and has the ring colour, with no width; the cause was not found, and the live site was not checked). The kit draws the ring, so the panel's first link at keyboard focus is about 2,650 pixels over in all three styles (the ring's perimeter): pinned, not dropped. The Documentation link's ring is exact to 78 pixels (Nova) and 37 (Rhea), and the New York one exact.
- **combobox-form-shape.** Not a gap, a dependency. shadcn's Combobox posts its value: the `form` look does so through a kit native select, as `column > island > column > field`. Core 0.0.1-beta.10 refuses an island as a form's direct child and a field as an island's direct child, and checks only the direct parent (`validate/tree.js`). `__tests__/combobox.spec.ts` fails if a core release refuses the shape, or allows the straight one. Core ask: an island may sit in a form. The other looks post nothing.
- **combobox-options-are-rows.** The options are the drawn item rows, not a setting: a site edits the tree.
- **combobox-trigger-icon.** The chevron is core's button icon: 1 em (14 px) of the text colour, where shadcn's is 16 px, muted (Nova, Rhea) or at half opacity (New York). Pinned in `exact-combobox*.spec.ts`.
- **combobox-previews.** Not drawn: multiple with chips, groups, input group, custom items, RTL, and New York's dropdown-menu, popover and responsive demos.
- **combobox-open-ungated.** Only the popup look's closed button is measured against shadcn's page; the typed-in control, the open list and its rows are held in behaviour (`__browser__/combobox.spec.ts`) and looked at as pictures.
- **command-filter-order.** cmdk scores each item and moves the best match to the top; the kit's `shadcn-command` hides what does not match (the query's letters in order) and keeps the written order. It marks the first row where a word starts with the query, else one that holds it whole, else the first that matches: Enter can still run another item than cmdk's best. No core change: kit work (a score and a move of nodes the block owns).
- **command-rtl-twice.** The `rtl` look is drawn mirrored for a left-to-right page (its rows run backwards by `order`); on a right-to-left site core mirrors every row itself, so there `default` is the look to use. Core ask: a `dir` on a node.
- **command-edited-allows.** A site that edits a command (the `items`, `title` or `hotkey` setting, or the tree) loses the block's `culm check` allows, as every edited block does: Nova's and Rhea's placeholder then reads as a contrast finding (3.6:1) and the buttons as tap-target findings. The build passes.
- **command-not-cmdk.** Accents and punctuation are ignored (cmdk matches them as typed); a row where a word starts with the query is marked before cmdk's best (ruling). The matches are not announced while typing, as cmdk's are not; two items with the same words take one icon when `items` is set; the key follows the letter a layout types; a key the browser or a field uses is taken. The page behind the dialog is not blurred (`dialog-backdrop-blur`).
- **combobox-popup-demo.** Nova's and Rhea's live popup demo starts with a first entry ("Select country") chosen and is 28 px wider than its button; the look starts empty at the button's width.
- **command-no-script-input.** Without script the search row is drawn and cannot be typed in: the block's tree is the picture, and core's `field` must sit in a form (Enter would post it). The list is whole and its links work.
- **command-open-ungated.** The pixel gate shoots a page string, where no module loads: only the inline command at rest is measured (its selected item drawn by its own declarations). The open dialog, hover and typing are held by `__browser__/command.spec.ts` in behaviour and were looked at as pictures, not measured against shadcn; Nova's and Rhea's top (a third down) is set by the module.
- **drawer-swipe.** vaul and Base UI drag the sheet with the pointer: swipe to dismiss, snap points, a nested drawer that scales the one behind it, a release that finishes the slide at the pointer's speed (`data-swiping`, `data-nested-drawer-swiping`, `data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]`). The kit's drawer slides on a click only; Escape, Cancel and a click outside close it, and focus returns to the trigger.
- **drawer-side-pins.** shadcn's drawer opens from the top, right, bottom or left (Rhea's main demo, "Pick a delivery time", opens from the right on a desktop). Core's `pin` is the top and bottom edge only, and the kit's `direction` setting is bottom or top. NARROWED by `shadcn.sheet`: a modal dialog layer can be placed at the left or right edge by its own style with no `pin` (`position: fixed`, a width and `height: 100%`, `maxHeight: none`, and `place: end` for the right side), so a left or right drawer is now a kit task (its slide, vaul's card and its swipe), not a core one; the swipe stays under `drawer-swipe`.
- **drawer-non-modal.** The docs' non-modal drawer leaves the page usable behind it; the kit's drawer is a modal `<dialog>` (focus trap, inert page).
- **drawer-content.** The kit drawer holds the Move Goal content (title, description, stepper, chart, Submit, Cancel) and nothing else; it has no slot for another body (the scrollable-content example, Rhea's delivery-time radio cards). Those bodies are radio cards (`shadcn.radio-group`) and buttons the kit already has, so only the slot is missing.
- **drawer-stepper-inert.** The stepper's minus and plus buttons draw but do not change the count (the count is the `goal` setting; a click would need a number state with a step action).
- **drawer-close-ms.** Rhea's drawer closes in 400 ms and opens in 450 (Base UI, measured live); vaul closes in 500, as it opens. Core's `opening` transition has one duration for both ways, so the kit opens and closes in 500 ms (New York, Nova) and 450 ms (Rhea): Rhea's closing is 50 ms slower than shadcn's. The sheet (New York) has the same root: it opens in 500 ms (`duration-500`) and closes in 300 (`duration-300`); the kit does both in 500. Nova and Rhea open and close in 200 ms, so only New York shows it.
- **drawer-chart-aa.** The demo's chart is drawn from hand-worked recharts geometry (one path of 13 bars), and the edges of the bars and the round caps of the plus icon rasterise 3 or more levels apart from shadcn's: Rhea light 12 pixels at 1280 px (8 on the bars, 4 on the plus), Nova dark 14 in the stepper (two round buttons with 6 rim pixels each, one over the floor, and 2 on the plus). The plus icon is `shape-stroke-caps`. Pinned, not dropped.
- **drawer-height-cap.** Rhea's drawer is capped at 80vh in the kit (`vh80`); Base's cap is `100dvh - 6rem`. On a short screen (844 x 390) Cancel falls below the edge in the kit, as it does in vaul's.
- **sheet-overlay-duration.** shadcn's overlay fades in 150 ms (`animate-in fade-in-0` names no duration; Base UI's `transition-opacity duration-150`); core fades `::backdrop` with the panel's own timing (`compile/opening.ts:79-90`): 500 ms in New York, 200 ms in Nova and Rhea (asserted: `sheet-motion.spec.ts`). Needs a length of its own for the backdrop.
- **sheet-scroll-lock.** Radix's dialog locks the page behind an open sheet (`data-scroll-locked`); a native modal dialog makes the page inert, but a wheel over the backdrop still scrolls the document (`sheet-behaviour.spec.ts`: `scrollY` moves with the sheet open). Needs a scroll lock on a modal layer.
- **sheet-focus-wrap.** Radix wraps Tab from the last control to the first at once; in Chrome one Tab press goes to the browser's own UI (the document body is the active element) before the focus comes back to the first control. The page behind is never reached (`sheet-behaviour.spec.ts`).
- **sheet-description.** The open sheet is a dialog named by its title and has no accessible description (Chrome's tree: `dialog "Edit profile"`); Radix points `aria-describedby` at SheetDescription. Core's dialog layer writes `aria-labelledby` only.
- **sheet-close-webkit.** In WebKit (a WKWebView, Safari's engine) the opening slides and fades as in Chrome (New York 384 px to 0 in about 500 ms; Nova and Rhea 40 px and a fade in about 200 ms; measured on all four sides) and the closing is at once: core's `display: none` on a closed dialog leaves no leave transition there. Chrome plays the closing.
- **sheet-content.** The sheet holds the docs demo's content (title, description, Name and Username, Save changes, Close, the X). The `sheet-side` example's 4-column body, the base example's long scrolling body in a top or bottom sheet (`max-h-[50vh]`, `overflow-y-auto`) and a header-only sheet are arrangements of other bodies, not settings. A sheet taller than the window scrolls (`overflow: scroll-y` on the panel; a top or bottom sheet also stops at 100vh): shadcn's has no setting for it, its author adds `overflow-y-auto` (its sides example has `max-h-[50vh]`).
- **sheet-scroll-snap.** (Nova and Rhea) a sheet that scrolls (`overflow: scroll-y`, so one taller than the window can be read) paints its content on whole pixels, where shadcn's panel, which is no scroll container, paints it at its 97.5 px left edge (75% of 390): the text anti-aliases the other way. Nova and Rhea at 390 px only: 16 to 44 px over in the content, header, title, footer, buttons and the X (pinned in `exact-sheet-pins.ts`); New York is exact. Closest form: the scroll stays. Nothing for core to change.
- **sheet-footer-corner.** (Nova) At 390 px (500 px and under) the footer's two buttons of a top or bottom sheet differ from shadcn's by 14 px (light) and 21 px (dark): anti-aliased pixels of the right-hand corners (x 364 to 369 of a button that ends at 374). Boxes and computed styles are equal to 0.001 px; the cell is exact from 600 px up and on the left and right sides. Removing the transform, shadow, background clip, transition, overflow and opacity of the kit's dialog, and `will-change`, `translateZ(0)`, `contain: paint` and the overlay's blur on the reference, leaves 14 and 21; the kit's corner equals both pages at 600 px, so the narrow reference paints it differently. The cause is not isolated. Pinned in `exact-sheet.nova.spec.ts`.
- **rtl.** The drawer, the menubar and the navigation menu have no direction setting: shadcn's right-to-left variants are not drawn. The sheet is placed by `margin-inline-start: auto` on its right side and by the browser's own `inset: 0` on its left, so under `dir=rtl` the sides are mirrored (measured at 1280 px: `right` opens at x 0 and `left` at x 896), where shadcn's `right-0` and `left-0` are physical. shadcn's own RTL example was not run. On a page compiled for a right-to-left language core also moves the border to the facing side, and the slide is not mirrored: a `move` is physical, so the right sheet rests at the left edge but enters from inside the page (New York x 384 to 0, Nova and Rhea 40 to 0), and the left one does the reverse. Ask core: mirror `move`'s x with the direction.
- **popup-exit-slide.** Shadcn fades and zooms out and does not slide (`data-[state=closed]:animate-out fade-out-0 zoom-out-95`, no `slide-out`); the kit slides back where it slid in, because one transition runs both ways.
- **popover-field-row.** The docs' Popover demo holds four Label and Input rows (width, max width, height, max height); the kit popover holds a title and a description.
- **hover-card-avatar.** The New York hover card holds an avatar beside the text; the kit card has the title, the sentence and the joined line only.
- **hover-card-delay.** Core's two delays are fixed: a hover card opens when the pointer has rested on its trigger for 150 ms (measured 163 to 164 ms in Chrome, with the frame) or focus comes to it, and closes 300 ms after the pointer and the focus have left (306 to 327 ms). shadcn's New York hover card is Radix's default, 700 ms and 300 ms; Base UI's (Nova, Rhea) defaults are 600 ms and 300 ms (the library's, not in the pinned shadcn source); the docs' sides example sets 100 and 100, its delays section 100 and 200 and the AI Elements docs 10 and 100. So the kit opens 450 to 550 ms sooner than the defaults and 50 ms later than the sides example, and closes as the defaults do. Core gives a button no setting for either delay.
- **tooltip-delay.** shadcn's tooltip provider has `delay` 0 (Radix `delayDuration` 0, Base `delay` 0: it shows at once); core's hover opening waits 150 ms for a rest of the pointer (measured 160 to 168 ms in Chrome) and, for the keyboard focus, none; it closes 300 ms after the pointer or the focus has left (shadcn's closes at once). Core's delays are fixed and no setting reaches them.
- **hover-card-link-trigger.** shadcn's `HoverCardTrigger` is an `a` (Radix; Base UI's is a link too) and a hover card on an address, a name in a paragraph, is its use. The docs demo passes a link-variant Button, so the demo's trigger is a button and the kit matches it. Core refuses `openOn` on a link (a hover layer needs a button with a command, so no link and no submit button), so a hover card whose trigger also goes to an address cannot be written: the kit's trigger is a link-variant button, and a click toggles the card. Needs core: `openOn: "hover"` beside `link`, the link keeping its click and the hover opening the layer.
- **hover-card-description.** The hover card's button has the description "@nextjs The React Framework – created and maintained by @vercel. Joined December 2021": core describes a button by a layer that holds words only, so the name is said twice and the whole card is read on every focus, also while it is closed. shadcn's hover card gives its trigger no description. The kit cannot avoid it (a card with a control or a link in it is not described, but the demo's card holds neither). Needs core: a way to leave the description out.
- **hover-card-click-keeps.** A click on a hover card's trigger opens it and keeps it open after the pointer leaves, until Escape, a click outside or another click; while it is open no other hover card opens by hover. shadcn's closes on leaving after a click as well (Radix); core keeps a click-opened auto layer open.
- **hover-card-side-390.** At 390 px a hover card beside its trigger (left or right look) covers its own trigger when it does not fit on either side: New York's is 320 px wide, and Rhea's right one covers it too. It stays whole and readable. shadcn's flips or shifts, and can cover the trigger as well; not measured live.
- **hover-card-joined.** The sides example has a title and one sentence; the kit card always draws its "Joined" line.
- **tooltip-sides-new-york.** New York's reference page draws the top tooltip only; left, bottom and right are measured in Nova and Rhea, and drawn but not measured in New York.
- **tooltip-aa.** The open tooltip's text and edges are antialiased otherwise than shadcn's: 99 to 102 px over in Nova, 123 to 125 in Rhea and 101 in New York (light and dark) on the top side, 16 to 22 on the left side (the right side and the hover card in light are exact; New York's open trigger under the tooltip is 21 and 19 over, at its top edge where the arrow's tip lies, the Nova hover card in dark is 15 px at 1280). The box and the arrow are in place to 0.01 px. Cause: the layer's resting look is `transform: translate(0, 0) scale(1)` (core writes the open layer's values), and Chrome draws light text on a dark ground in a transformed top-layer box differently from shadcn's untransformed content; with the transform set to `none` after the opening the same cell falls from 243 to 75 px, the rest being the left and right edges, which are then snapped where shadcn's are fractional. Pinned in the exact specs. Needs core: no identity transform on a resting layer (write `none`, which a transition from the base look still interpolates).
- **tooltip-arrow-flip.** When the browser flips a tooltip to the other side of its trigger the arrow stays on the edge it was drawn for and points away from the trigger (a top tooltip flipped below keeps its arrow on its bottom edge); shadcn's arrow follows `data-side`. Core gives a layer no way to know which side it took. Asserted in `hover-popups.spec.ts`, so the day core can follow the flip it fails. Needs core: `data-side` on the layer, or a flipped look for its parts.
- **centred-word-break.** On a `culm init` site (`centreMaxWidth`) a long URL or other word with no place to break runs out of its box where shadcn breaks it (`wrap-break-word`, `break-words`): the text of a bubble (cut at its edge), a message with its header and footer, a marker, a breadcrumb page, a trace's detail and the AI elements' text rows. Core writes `overflow-wrap: normal; word-break: normal; hyphens: manual` on every text there and has no key for any of them. A site without `centreMaxWidth` breaks the word. Held by `centred-site.spec.ts`, which fails when it closes. Needs core: a word-break key on a text.
- **centred-truncate-ellipsis.** On a `culm init` site a long word that shadcn's `truncate` cuts with "…" is cut mid-letter without one: the title and description of `shadcn.attachment` and `attachment-group`, and the title of a `shadcn.trace` line and of the AI elements' rows. The one-line clamp draws "…" only where there is a second line, a single word there never makes one, and core has no `text-overflow`. Words with spaces end in "…" as shadcn's do. Where shadcn's cut is `line-clamp` (an alert's title, an item's description) shadcn draws none either. Held by `centred-site.spec.ts`. Needs core: `text-overflow: ellipsis` on a one-line text.
- **tooltip-arrow-shift.** A tooltip that does not fit centred (a trigger at the window's edge, a 320 px bubble) is kept inside the window by the browser, but its arrow stays in the middle of the bubble, so it no longer points at the trigger (measured at 390 px with the trigger at the right: the bubble is 70 to 390 px and the arrow at 230, the trigger at 309 to 382). shadcn's arrow follows the trigger (`--radix-tooltip-trigger-width`, the arrow's own offset). Needs core: the offset of the anchor inside the layer's box (a custom property), or an arrow part on the anchored layer.
- **tooltip-click-close.** A click on a tooltip's button closes the tooltip in shadcn (Radix and Base, measured live); here it stays open until the pointer or focus leaves, Escape or a press elsewhere (a manual layer, `show-popover`).
- **tooltip-trigger-command.** The tooltip's button uses its command (`show-popover`) for the layer, so it cannot also be a link or open a dialog or a menu (core refuses a command beside a link: "A button with a command cannot also have a link, unless the command is close.", and a button has one command). An icon button with a tooltip, shadcn's main use, can toggle a state only. Needs core: `openOn` on a button whose own command is something else, naming the layer it opens on hover.
- **tooltip-trigger-state.** A tooltip's button is announced as collapsed or expanded (`aria-expanded` in Chrome's tree, false or true), which shadcn's tooltip trigger is not. Most likely the browser writes it because the button controls a popover (core's reading, not tested here). Needs core, if it can be avoided: a hover layer whose opener is not given the state.
- **tooltip-kbd.** The keyboard example puts a Kbd in the tooltip; the kit tooltip holds one line of text.
- **dropdown-menu-sub-place.** The submenu is a second anchored layer at the end of its row (core flips it to the left at the edge; Nova and Rhea lift it 3 px, as shadcn's alignOffset does); its place is compared against no reference page. The gallery and the docs draw it closed (a page cannot click its trigger open).
- **dropdown-menu-sides.** A menu opens below its trigger (bottom, start); the other sides and their slides (`data-[side=left|top|inline-start]:slide-in-from-*`) are not drawn, and neither are the menubar's (its menus open below, and it has no submenu).
- **dropdown-menu-item-icon.** Items with a leading icon and a destructive item (the icons, checkboxes-icons, radio-icons and destructive examples) are not drawn.
- **menu-shortcut-focus-colour.** A focused item's shortcut text takes the accent-foreground colour in shadcn; the kit's hover layer colours the row, but the shortcut sets its own muted colour, so it keeps it under the pointer.
- **menu-radio-dot.** New York's radio dot is a lucide circle of radius 10 with a 2 px stroke drawn at 8 px, 7.33 px across; the kit draws an 8 px box. The centre is the same, and a 7.33 px box or an 8 px box scaled by 11/12 still leave 33 to 34 px of edge pixels over (the radio group menu is pinned at 34).
- **context-menu-no-script.** Without script a right click opens the browser's own menu (core has no right-click trigger and no placement at the pointer), and nothing on the page says the block has actions of its own. An "Actions" button is in the tab order and shows when it has focus, so the keyboard reaches them; it opens the menu in the middle of the window, because the panel has no `anchor` (core's anchor rules put the default look over a page's css). With script the island `shadcn-context-menu` puts the menu at the pointer, and the button stays one more tab stop. shadcn's "Long press here" for touch is not drawn: a module writes no words.
- **context-menu-check-aa.** A few pixels on the edges of the check marks differ (up to 18 px in a cell in Nova): Chrome smooths a mark in the unanchored panel otherwise than in Radix's layer. Pinned.
- **context-menu-rtl.** The rtl preview (Arabic, menu on the inline-end side) is not drawn: the kit has no direction setting. On an rtl page the `right` side opens to the left.
- **destructive-dark-fill.** shadcn's focused destructive item is tinted 10 % of the destructive colour in light and 20 % in dark; a state layer has one colour, so the kit uses 10 % in both.
- **input-otp-no-script.** Core's field has no slots, length or `one-time-code`: without script it is a plain text field that posts, at the slots' size. The island `shadcn-input-otp` draws the slots in its place, and nothing moves.
- **input-otp-counts.** Slots offers 4, 6, 8, two groups of 3, three of 2 and two of 4 (a setting cannot make nodes). For another count choose the nearest larger one and delete a middle slot in the editor (5 from 6, 7 from 8, 3 and 4 from two groups of 4): the code asks for as many characters as there are slots.
- **input-otp-phone-keys.** Wanted, not shadcn's: where the code holds letters (`alphanumeric`) the phone shows its letter keyboard; shadcn's page shows the number keyboard, which cannot type them.
- **resizable-no-script.** Core has no splitter: without script the panels stand at their sizes and the handles do nothing. The island `shadcn-resizable` drags them.
- **resizable-rtl.** Core has no direction for a box. The `rtl` look is drawn from the right for a left-to-right site; on a right-to-left site set the block's Right to left to "As the site reads" (culm check reports it otherwise, rule `resizable-rtl`).
- **resizable-library.** Not built from react-resizable-panels: collapsible panels and a layout kept between visits are not there. With a third panel a handle stops at its neighbour, and a double click puts back its own two panels only.
- **resizable-handle-names.** Every handle of a block is named by the one `name` setting, so a screen reader hears the same words for both.
- **resizable-own-block.** A panel cuts what does not fit: put long content in `shadcn.scroll-area`, set to the panel's height.
- **resizable-edited-allows.** The grip is wider than its 1 px line, as shadcn's. Once a site has put its own blocks into a panel the group is not "as inserted", core drops the block's allowances and `culm check` reports the grip (2 px in Nova and Rhea, 6 px in New York, past its handle).
- **popup-roles.** The popover is a heading and a paragraph, not a `dialog` (shadcn's trigger also has `aria-haspopup=dialog`). The tooltip has no `role=tooltip` (Radix; Base gives none), but core links a layer that holds words only to its trigger by `aria-describedby`, so a screen reader says its words with the button; the hover card, which holds words only too, is described the same way (shadcn gives it no role). Core has no `role` prop.
- **popup-chevron-late.** The navigation menu's chevron turns back only after the panel's closing has played, because the state it reads follows the panel's `leave-view` (no trigger of core's fires when a closing starts). The trigger's open fill is core's `expanded` layer now and goes at once. Measured from the closing: shadcn's chevron starts 32 ms in and is at rest by 310 to 336 ms; the kit's starts at 197 ms in New York and at about 395 ms in Nova and Rhea, where the panel is gone before the chevron moves. A reopen during the closing is right (no click toggle). Tried instead, none works on this core: `expanded` on the shape (refused: "Its style.expanded does not apply to shape."); the chevron as the button's own icon with `iconSize` in `expanded` (it can shrink the icon, not swap or turn it); a second button for the chevron (an anchor is refused on a layer two buttons open). Needs core: `expanded` on a shape inside the button, or a turn on the button's icon.
- **popup-focus-after-click.** After a click outside a popover or a menu, focus is on the page, not on the trigger (Radix returns it for its modal menu); a click on the disabled `API` item keeps the menu open but moves focus to the page, so the arrow keys stop. Escape and a second click return focus to the trigger.
- **menu-not-modal.** shadcn's dropdown menu is modal by default: while it is open the first click outside only closes it. Here the layer is not modal, so one click outside both closes it and acts on what is under it, and opening another menu takes one click (from shadcn's source, not measured on its site).
- **popup-flip-slide.** The popover's and the menu's opening slides 8 px from the side the look names (a `bottom` panel slides down from 8 px above). When the browser flips a panel to the other side at the window's edge the slide still runs from the authored side; shadcn's slide follows `data-side`. Core's `opening` takes the starting transform from the base layer, which cannot read the flip.
- **sidebar-key-shortcut.** shadcn toggles the sidebar on Ctrl/Cmd+B (`SIDEBAR_KEYBOARD_SHORTCUT`). Core has no key trigger (`TriggerEvent` is click, hover, enter-view, leave-view, submit, scroll). Ask: `on: 'key'` with a chord.
- **sidebar-remember.** shadcn keeps the open state in the `sidebar_state` cookie (7 days) and reads it on the server. The kit leaves the remembered state out on purpose: a block's state does not outlive the page. A site value (`keep: 'visits'`) with two triggers does remember it (measured with core's `/_culm/live.js` served: the click sets the value and a reload keeps it), but the page paints open and then closes on every load (a flash), and the block cannot declare the value. So the sidebar always starts open, and the guides say so.
- **sidebar-group-hover-reveal.** Shadcn hides a row's action until the row is hovered or focused inside (`md:opacity-0 group-hover/menu-item:opacity-100`). The project dots of sidebar-07, -08 and -16 follow that (the row's button draws them in its own colour, the action over it takes the pointer). sidebar-10's rows have an emoji behind the button, so its dots, chevrons and pluses are drawn clear (opacity 0) on a desktop and shown while the pointer or the focus is on the button itself: the row's hover does not reveal them (core has no hover layer that reaches a child). In the phone's sheet every one is drawn, as shadcn's classes say.
- **sidebar-sheet-scroll-lock.** Radix's Sheet (the sidebar on a phone) locks the page's scroll while it is open. A modal dialog layer does not: with the sheet open the page behind it still scrolled (`scrollY` 120 in the probe). The page is inert and the focus is trapped.
- **sidebar-sheet-close-duration.** shadcn's Sheet opens in 500 ms and closes in 300 ms (`data-[state=closed]:duration-300 data-[state=open]:duration-500`). Core's `opening` transition has one length, 500 ms here; and WebKit draws no closing for a dialog or popover layer (core hides it with `display: none`).
- **sidebar-sr-only.** The sidebar's aside and its sheet are named by a text with no visible size (1 px, opacity 0, 11 px type because a site's text range may start at 11): core has no visually hidden text and a dialog layer needs a name. shadcn's is `sr-only`.
- **sidebar-nav-landmark.** A column is `div`, `section`, `article` or `aside`, never `nav`: the sidebar's menus are lists inside an `aside` named "Sidebar", where shadcn's are lists in a `div` (no landmark at all). The block is the whole page body, so the `aside` and its navigation are inside the page's `<main>`; in shadcn `main` is the inset only.
- **sidebar-rail-cursor.** `SidebarRail` has `cursor: w-resize` (`e-resize` when collapsed) and `tabIndex={-1}`. Core's cursor list has no resize cursors (the kit uses the pointer) and no tabindex, so the rail is in the tab order. Its 2 px line is a hover gradient; the closed offcanvas strip takes the sidebar's colour under the pointer but its line beside it (`after:left-full`) is not drawn (pinned in the collapsed cells). Under keyboard focus the same 2 px line shows in the sidebar's ring colour; under forced colours, which drop it, core outlines the whole 16 px rail.
- **sidebar-phone-copy.** A node cannot be a column on a desktop and a dialog layer on a phone, so the sheet holds a second copy of the sidebar's content (ids start with `m`). The page's elements and css grow: 1.5 KB for the demo, 3.0 KB for sidebar-01, 11.0 KB for sidebar-07 (New York), and a setting writes both copies. Ask: one tree that is inline above a width and a layer below it.
- **sidebar-anchor-one-opener.** An anchored layer takes one opener (`The anchor needs one button to open against`), so each project row of sidebar-07 has its own menu and each icon item its own tooltip (about 2.5 KB of css each; the look `tooltips`). shadcn has one `DropdownMenu` per row too, but a tooltip or a menu that several buttons share would cost a fraction.
- **sidebar-lg-text.** A `size="lg"` menu button (the version, team and user switchers) holds a box, two lines of text and a chevron. Core's button has one label and shapes only, so the first line is the label, the box and chevrons are shapes, and the second line is a text placed behind the button. The fill under the pointer is the row's, so there is no fill while its menu is open (`data-[state=open]:bg-sidebar-accent`). The second line is read after the button and is not in its name ("Acme Inc", then "Enterprise"). While an icon sidebar closes, the first letter of the label or the name shows for about 50 ms beside the square.
- **sidebar-svh.** shadcn's page is `min-h-svh` and its sidebar `h-svh`; core takes `vh`, which on a phone is the page with the address bar hidden (the screens' `min-height-svh`).
- **sidebar-tab-offcanvas.** A closed offcanvas sidebar is moved off the screen and its links stay in the tab order, as shadcn's do (`left: -16rem`).
- **sidebar-css-ceiling.** A page of core holds 16,000 B of css. On a new site (`culm init`: its header, footer and text styles) the sidebar (15.0 KB) and sidebar-13 (15.2 KB) fit; sidebar-01 (24.8 KB), sidebar-02 (26.1 KB), sidebar-03 (19.3 KB), sidebar-04 (19.3 KB), sidebar-05 (23.8 KB), sidebar-06 (28.7 KB), sidebar-07 (37.2 KB), sidebar-08 (34.5 KB), sidebar-09 (33.0 KB), sidebar-10 (41.9 KB), sidebar-11 (29.4 KB), sidebar-14 (18.3 KB) and sidebar-16 (35.0 KB) do not (the largest of the three styles; sidebar-07 more with the tooltips). A site that builds one sets `limits.css` in `culm.json`: shadcn.sidebar-01: set limits.css to 29000 in culm.json; shadcn.sidebar-02: set limits.css to 31000 in culm.json; shadcn.sidebar-03: set limits.css to 24000 in culm.json; shadcn.sidebar-04: set limits.css to 24000 in culm.json; shadcn.sidebar-05: set limits.css to 28000 in culm.json; shadcn.sidebar-06: set limits.css to 33000 in culm.json; shadcn.sidebar-07: set limits.css to 42000 in culm.json; shadcn.sidebar-08: set limits.css to 39000 in culm.json; shadcn.sidebar-09: set limits.css to 37000 in culm.json; shadcn.sidebar-10: set limits.css to 46000 in culm.json; shadcn.sidebar-11: set limits.css to 34000 in culm.json; shadcn.sidebar-14: set limits.css to 23000 in culm.json; shadcn.sidebar-16: set limits.css to 40000 in culm.json (shadcn.sidebar-07: 45000 with tooltips; a page with real content needs more). `sidebar-weight.spec.ts` checks these numbers against the measured pages, and the guides, the README rows and this entry carry the same words.
- **sidebar-emoji-width.** sidebar-10's rows are `<span>emoji</span><span>name</span>` with `gap-2`; core's button holds one label, so the emoji is the mark of a shape placed behind the button and the label's left padding is 8 + the emoji's advance (18 px, measured in Chrome on macOS with Apple Color Emoji) + 8. Another platform's emoji font has another advance and the label is then too near or too far; the emoji is also a scene text, so its settings (`emoji1` to `emoji30`) write a mark and not a run. Ask: a button that holds an inline text of its own, as gap sidebar-lg-text asks.
- **sidebar-dialog-width.** sidebar-13's DialogContent is `max-w-[calc(100%-2rem)] sm:max-w-lg md:max-w-[700px] lg:max-w-[800px]`: the kit has 800 px from 1024 px (`atWidth` asked of the block's root), 700 px from 768 px and 512 px below (core's md layer, up to 767 px; shadcn's `sm` is 640 px, so between 600 and 640 px the width differs); on a phone the browser's own clamp (`100% - 2rem`, from the layer's 13 px font) stands in for the calc. The page behind a modal dialog still scrolls with the wheel (gap sidebar-sheet-scroll-lock); the page of sidebar-13 is one screen high, so neither the reference nor the kit can scroll it.
- **sidebar-dark-scrollbar.** A scrolling column's classic scrollbar stays light when the page turns dark while the column is shown (sidebar-13's dialog opened in light, then the system switches): shadcn's turns dark. Opened after the page is dark it is dark, as shadcn's. The column computes `color-scheme: dark` on both pages; why Chrome does not repaint the kit's is not proved (a `color-scheme` rule on the root did not cure it). Measured with classic scrollbars forced: 15 px wide and as high as the column, 6,379 px at 1280 px and 6,240 at 390 px. The sidebars' own columns hide theirs (`no-scrollbar`). Ask: a scrollbar colour, or `colorScheme` on a column. `sidebar-behaviour` asserts it.
- **sidebar-inert-controls.** As inserted these do nothing: the search form (its words go to a live form's address; core has no site search), choosing a version (sidebar-01) or a team (sidebar-07), which in shadcn changes the button, the user menu's rows and the project menus' rows, and the rows' addresses (`/`). To connect: give a row an address (`itemNLink`, `subNLink`); give a menu row a link or an action by hand, in both copies (ids `tmenu1b` and `mtmenu1b`); make the search a live form (`live {source, load: 'submit', send}`) or delete it. The search field is `type=search`, posts as `search` and has no `autocomplete` (core writes one only for a field named name or email). `sidebar-none` has no trigger (shadcn draws one that does nothing).
- **sidebar-safari-focus.** In Safari a click does not focus a button, so a modal dialog opened by a click (`command: 'show-modal'`) has no focused opener to return the focus to: Escape and the backdrop leave it on the body (opened from the keyboard it returns, as in Chrome). Measured by the reviewer with native events in WKWebView; not reproduced here (a script's `click()` does not behave as a mouse click). Ask: core focuses the opener before it opens the dialog. Smallest document: a `button` with `command: 'show-modal'` opening a dialog layer that holds one button; click the opener with the mouse, press Escape, read `document.activeElement`.
- **sidebar-rotate-sheet.** shadcn stops drawing the phone's sheet at 768 px (`isMobile`). Core's modal dialog stays open when the window grows past 768 px (a phone turned to landscape; 390 to 1024 px measured): it stays over the desktop sidebar, the page stays inert, and Escape leaves the focus on the body because the opener is hidden. Hiding the dialog by css would leave the page inert. Ask: a dialog layer that closes (and returns the focus) when a width condition stops holding. Smallest document: a page with a `button` (`command: 'show-modal'`, `opens` the layer) hidden from 768 px by `md: { hidden: false }` over a base `hidden: true`, and a `column` layer `{ layer: 'dialog', closedBy: 'any' }`; open it at 390 px and widen the window to 1024 px.
- **sidebar-truncate.** shadcn ends a name that is too long with an ellipsis at the letter (`truncate`) and keeps it clear of its chevron or action (`pr-8`). A button's own label cannot end in an ellipsis in core, so a row's name is a text with `clampLines: 1` under a transparent button that covers the row (the form of the ai rows): the ellipsis falls at the end of a word, not of a letter (the line clamp breaks lines at spaces; core has no `word-break`), and a name that is one long word is clipped with no ellipsis. The row (not the button) takes the fill and the text colour under the pointer, and its fill and weight for the open page are built in (the `page` setting writes them; a `current` set on the button alone marks `aria-current` and not the fill: gap sidebar-current-override). A row that opens a menu (sidebar-06's) keeps its button's own label, clipped at the edge, because its open fill is the button's `expanded` layer and cannot show under a text
- **sidebar-name-twice.** a row's visible name is a text beside its button, and the button is named by a visually hidden span of the same words (`iconOnly`). The accessibility tree has one link named so (measured with Accessibility.getFullAXTree), and also a plain text node of the same words beside it, which a screen reader's browse mode reads before the link. Core has no `aria-hidden` for a text. Ask: a decorative text (read by no one)
- **sidebar-current-override.** a row's fill and its name's weight for the open page belong to the row (the name is a text under the button, so the button's own `current` layer cannot draw them). The `page` setting writes them with `aria-current`; setting `current` on a row's button alone (a component's `overrides`) writes `aria-current` and not the fill. Use `page`
- **sidebar-tree-flat.** shadcn nests a SidebarMenuSub in each folder of sidebar-11's tree (a list item and a list for each level, five levels with the demo's data and its closed folders open); core refuses more than 12 levels of nesting, and the sidebar's own frame is nine, so the tree is ONE list of rows, each indented by its depth (margins), with one state per folder and each row hidden by the state of every folder above it. A screen reader hears one list of links and folder buttons (a folder's `aria-expanded` is there) and not a list inside a list: nothing in core sets `aria-level` or `aria-setsize` on a row. The rules of the levels and the 2 px of padding at the start and end of each list are drawn by the rows (boxes placed behind them, margins that depend on the next row), so a new row is a copy of a sibling. Ask: `aria-level` on a row, or a tree kind
- **sidebar-mail-order.** Choosing a folder in sidebar-09 shuffles the mails and keeps 5 to 10 of them; core has no random choice or reorder, so the list keeps its ten mails in order (the title, the fill and the open sidebar follow the folder as shadcn's do; `sidebar-behaviour` asserts the list is unchanged, so it fails when this closes).
- **sidebar-mail-sender.** A sender too long for its row ends in "…" before the date on sidebar-09; shadcn's row stays on one line (`whitespace-nowrap`), so with a 69-letter sender the date lies past the 350 px sidebar and the mail list scrolls 200 px sideways (measured on the pinned reference page, the three styles). Deliberate: the words stay in the sidebar. `sidebar-behaviour` asserts both.
- **sidebar-nested-phone.** In sidebar-09's phone sheet shadcn's classes shrink the rail's buttons below their icons (`px-1.5` in the group and `px-2.5` in a 49 px rail) and leave the logo in a half-clipped `size-lg` button; the kit draws the desktop's 32 px squares there. Read from the classes: no reference page draws the sheet.
- **sidebar-switch-track-dark.** Shadcn's dark unchecked track is `input` at 80 % (`dark:data-[state=unchecked]:bg-input/80`) in New York and Nova; the kit draws `input` itself, 7 levels lighter (58 for 51, 309 px in sidebar-09). `switchValues.off.dark` in `src/styles/tick.ts` holds shadcn's value and `switchKit` never reads it: the palette is full (32 of 32). `sidebar-behaviour` asserts the difference, so it fails when this closes.
- **sidebar-classic-mail-width.** Where the browser draws classic scrollbars, New York's sidebar-09 shows shadcn's mail list 7 px wider than the kit's (307 for 300: shadcn's scrollbar is half cut off by the sidebar's edge and the switch, the search field and the dates sit 7 px further right). Nova and Rhea hide the bar. The width depends on the machine's scrollbar, which a layer cannot ask about. `sidebar-behaviour` forces classic bars and asserts the 7 px.
- **sidebar-destructive-hover-dark.** Shadcn's destructive menu item is filled `bg-destructive/20` under the pointer and the keyboard in dark; the kit's Delete Project in Nova's and Rhea's sidebar-07 keeps light's 10 %: core's `focusWithin` has no dark layer and the palette is full. `sidebar-behaviour` asserts both, so it fails when this closes.
- **sidebar-chevron-turn.** In Nova and Rhea shadcn's own page does not turn the chevron of sidebar-11's open folders or of sidebar-10's open workspaces: its classes wait for `data-state` / `data-open`, which Base never writes on those elements (measured on ui.shadcn.com, 2026-12-27). The kit turns them, as New York does. `sidebar-behaviour` asserts both, so it fails when either side changes.
- Nova's and Rhea's sidebar-01 and -02 version buttons, sidebar-07's team button and sidebar-09's user button do not fill while their menu is open, as on shadcn's page (their class waits for `data-open`, which Base's trigger never writes); shadcn's own sidebar-09 page breaks on that click (Base UI error #31), the kit's menu opens. New York fills every large button but sidebar-10's team button; the kit's words keep the sidebar's text colour over that fill, where shadcn's turn to its accent colour.
- **sidebar-rail-half.** In sidebar-08 the outer half of the rail (x 256 to 262) lies under the inset card, so a click there does nothing; shadcn's rail answers from 248 to 262. Raising the sidebar above the card fixes the click and costs 2,135 px in light. `sidebar-behaviour` asserts it.
- **sidebar-rtl-ends.** Right to left (`dir=rtl`), the kit mirrors a row's action and chevron to the row's left edge (core's `end` is logical); shadcn at the pinned commit places them with `right-1` and `ml-auto` in a left-to-right flex order and keeps them on the right. Not changed: the kit's side is the right-to-left reading. `sidebar-behaviour` asserts both.
- **sidebar-theme-fade.** On a change of light and dark, and under the pointer for a drawing, the kit takes the new colours over 200 ms where shadcn changes them at once: sidebar-16's panel, the drawings of the two-line buttons, the icons that move as an icon sidebar closes (Rhea's) and the group labels. They move by a margin or fade by their opacity and core has no `margin` in `transition.what`, so they transition `all`. `sidebar-behaviour` asserts both sides.

- **field-control-weight.** Core's field puts its node's text style on the label and on the control alike (`font:inherit` on the `<input>`), so the 500 of shadcn's `FieldLabel` (`font-medium`) is also the weight of a placeholder and of typed text, where shadcn's input is 400. The `input` decl has no weight. Measured on the screens: the email's (and the name's) placeholder is 784 px over (light, 1280 and 834 px; 781 dark) and about 990 and 977 at 700 and 390 px, the only pixels the screens have over their references in New York; pinned by cell in each login and signup spec, with a `test.todo` in every one (`SCREEN_TODOS` in `exact-style.ts`). The labels stay at 500 (the other way, the labels would be 400 over their whole width). Closest form: label weight 500. Core change: a weight for the control apart from the label (an `input.weight`). The same holds in every block that draws a core field with the label's type (14 px, weight 500, leading-snug 1.375): field, form, dialog, sheet, input, textarea and native-select; the control inherits all three, so typed text and the placeholder are weight 500 for 400, and a line of 19.25 / 22 px for shadcn's 20 / 24 (text-parity.ts names each element). Core change, the smallest: `input.weight` and `input.lineHeight`, written on the control's own rule (the compile's `font-weight:inherit` reset then yields to them).
- **run-link-hover.** A link run of a text (`runs: [{ text, link, style }]`) takes `underline`, `underlineOffset` and `color` but no hover, so FieldDescription's `[&>a:hover]:text-primary` is not drawn: the sign-up and sign-in links and the terms links of the screens, and the two links of input-otp's form look, stay muted on hover (about 300 px over in light, 340 in dark; pinned by cell, with a `test.todo`). Their rest and focus-visible cells are exact. Closest form: the muted underlined run. Core change: a hover layer on a run style, or a `linkHover` decl for the links of a text.
- **min-height-svh.** shadcn's screens are `min-h-svh`; core's `minHeight` takes px, %, ch, vh and vw, so the kit writes 100vh. On a phone 100vh is the viewport with the address bar hidden, so a screen can scroll by the bar's height where `svh` would not. Not seen by the gate (its viewport has no bars): a `test.todo` in every login spec names it. Closest form: 100vh. Core change: `svh` (and `dvh`) as a unit of `minHeight` and `height`.
- **field-label-end.** shadcn's "Forgot your password?" is in a flex row with the password's `FieldLabel`. Core's field is one `<label>` around its words and its control, with no slot at the end of its label; the first screen drew the link out of flow over the label (it overlapped the word by 60 px at 200% text and by 22 to 144 px in Greek, Spanish and a long label). The screens now draw a real row of the word (a `text`) and the link, which wraps as shadcn's does (`__browser__/screens-behaviour.spec.ts`: no overlap of the link with the word or the field, three styles, five languages and lengths, 1280 to 195 px), and under it a field with no label (`placeholder` is the word, a transparent colour; core writes `aria-label`). Looked for in core first: a field has no hidden label (`s-vh` is the menu's and the icon button's), `size` has a floor of 8 px so the label cannot be drawn at no size, and a transparent label would keep its line. Cost: a click on the word does not focus the field, a screen reader reads the word twice (as text and as the field's name), and forced-colours mode may show the placeholder. Rest is exact but for the placeholder weight. Ask: an end slot on a field's label.
- **provider-link.** A provider with a mark (Apple, Google, Meta, GitHub: shadcn's own single-colour paths, `blocks/marks.ts`) is a `row` with a link: core's button draws a mark only as a shape placed at a fixed offset, which cannot sit beside a centred label (the words are a setting) or centre an icon in a button whose width changes (the three icon buttons of login-04 and signup-04 are 117 px at 1280 and narrower on a phone). A row is a link (`<a>`), which suits a sign-in redirect; its address is `{page: '/'}` until the author sets it. shadcn's is a `button type=button` with no address, so Space does not activate the row, and a row takes no `pressed` layer: Nova's and Rhea's press (`active:translate-y-px`) is not drawn, and the gate has no pressed state, so that is unmeasured. Its rest, hover and focus-visible cells are exact in Nova and Rhea, and in New York but for the dark hover (dark-after-state: 11,000 px on a full-width button, 3,000 to 4,000 on login-04's and signup-04's icon buttons) and 53 px of the Google mark in login-05 and signup-05 at 1280, 834 and 700 px (the shape's edge against the browser's svg): all pinned by cell. A hover layer is taken by a row, the focus layer by a linked row. The plain provider button of login-01 and signup-01 is a button with no address (`providerLink` makes it a link).
- **Rhea's signup-02: visible fields (a chosen difference, not a gap).** `bases/base/blocks/signup-02/components/signup-form.tsx` puts `className="bg-background"` on its four inputs. Nova's input keeps its border (`border-input`) and shows. Rhea's input is `border-transparent bg-input/50`: the class passed in replaces the fill, so fill equal to the page, border transparent, no shadow, and nothing is drawn on shadcn's page in light or dark. The owner chose visible fields (2026-12-27): the kit draws Rhea's own input (`signup02InputFill` false in `src/styles/screens.ts`), so the pins of the screen and its three inputs in `exact-signup-02.rhea.spec.ts` are those fields; `signup-02-fields.spec.ts` asserts they are seen.
- **signup-new-password.** Core writes `autocomplete="current-password"` on every password field (`compile/elementsForm.js`: the table of input kinds) and the author has no way to write `new-password`, so a password manager offers the old password on both fields of a sign-up (`__tests__/screens.spec.ts` pins it, so core fixing it fails the test). Ask: an `autocomplete` on a field.
- **chart-keyboard.** recharts' `accessibilityLayer` (arrow keys step through the points and announce them) has no equivalent: the chart is an image with a name (what it is, its series, its rows) and a data table that is always in the page for a screen reader, in a 1 px clipped box (the `table` setting draws it; pie-interactive's is display:none, css 15,986 B alone, and its panels' names carry the numbers). The hover tooltip is by pointer only; a hover column is a box, not a focusable control.
- **chart-hover-polar.** A pie, radar or radial chart draws its tooltip on no hover: the sectors are wedges and a hover area is a rectangle. The tooltip of a chart with more than 30 points is drawn on no hover either (`chart-hover-long`, a state per point and 90 panels are over the css ceiling).
- **chart-labels-small.** Under a card of about 280 px a cartesian chart's x labels overlap: recharts drops labels by their measured width (bar-active draws five from 280 px of card, four at 260, three at 240, two at 200, read live), the kit's label row is static and draws every label the chart has. Right at the nine designed widths (300 to 690 px of card, `chart-labels.spec.ts`). A fix is a hidden layer per label at each width, a different set at each (at 240 px recharts drops Chrome and Firefox, at 260 only Safari), so it is not free; the sibling of `chart-polar-small`.
- **chart-hover-long.** The 90-point interactive demos (bar-interactive and line-interactive built; area and pie are not) have no hover tooltip on a bar or a point: every panel is a css class of its own (the card is 10.4 KB of css already, of the page's 16,000 B). Every number is in the data table (`table` setting), and the guide says so. Core ask: a hover that picks a value and a bound text, one shared panel.
- **chart-interactive-morph.** On a click on the other series recharts moves each of the 91 bars from its old height to its new one over 400 ms (CSS `ease`) and changes the fill at once (read live: bar heights every frame at 1280 and 390 px). The kit swaps to the other series' panel, whose bars rise from the baseline over 400 ms on the same curve: core has no morph between two drawings. `test.todo` in `chart-interactive-motion.spec.ts`.
- **chart-interactive-labels.** recharts thins the 91 x labels of bar-interactive by their measured width, so the set changes about every 60 px of card (`keptLabels` reproduces it at the 13 widths read live). The kit draws the set of seven widths (300, 390, 480, 640, 834, 1100 and 1280 px) in a row of its own (a column for each kept label, as wide as the bands up to it: 3 nodes a label, where a place for each of the 91 bands was 91 nodes a row; the widths of the spans are 2.9 KB of css) and shows the one at or below the card's width: exact at those seven, a sparser set between, and from 1230 px of chart one of 17 labels where recharts draws up to 19. The 91 labels as one row of texts hidden by width would be a css class for each pattern. `test.todo` in `chart-interactive-widths.spec.ts`.
- **chart-table-name.** The data table of a chart has no name of its own and its first column is plain cells, not row headers: core's table has a `header` switch for the first row only, no caption. `__tests__/chart-gaps.spec.ts` fails when core writes either.
- **chart-data-page-file.** A chart whose `data` cannot be read is refused in words by `applySetting` and MCP `apply`, and the document stays. Written into a page file, the same text stops the whole project from opening: core's folder loader does not catch a settings function that throws, so `culm build` prints only that sentence, with no file, block or line. Core's half; `__tests__/chart-gaps.spec.ts` fails when core catches it.
- **chart-interactive-select.** The Select of the area and pie demos is not `shadcn.select` (a chart card cannot hold a block): it shares that block's list rows and is a row with the chosen item's words, over it a button with no words of its own (at no opacity until it has keyboard focus) named for what it chooses ("Choose the month", "Choose the days") that opens an anchored popover of one button for each item, which sets the card's state (Escape and a click outside close it, the arrow keys move). Radix's Select is a listbox with a typeahead, announces its chosen item and keeps the pointer's focus on it; this is a menu of buttons, the chosen item shown by a check only, and its panel is the dropdown menu's (radius 14, rows of 6 px) where SelectContent is `rounded-xl` with `rounded-lg` items. A native select cannot be used: core has no `change` event to set a state from it. `test.todo` in `exact-chart-pie-interactive.spec.ts`.
- **chart-interactive-pie-replay.** recharts draws chart-pie-interactive's wedges in once on load and moving the active month animates nothing. The kit sweeps the wedges (1.5 s) in the panel of the month shown at first and draws the other months finished; the sweep is the panel's own, so choosing the first month again shows its box again and plays the sweep again (a CSS animation starts when its box stops being `display: none`). The active sector's second ring is not swept: it appears with the finished ring. `test.todo` in `exact-chart-pie-interactive.spec.ts`.
- **chart-interactive-area-reveal.** recharts draws chart-area-interactive's areas in again when the range changes (the data are different rows); the kit's reveal plays once, on load: one reveal covers the three panels (a reveal for each is 2.8 KB of css more, and the card is 15.5 KB already). `test.todo` in `exact-chart-area-interactive.spec.ts`.
- **chart-icon-caps.** The trending-up icon is a filled outline of lucide's round-capped stroke (core has no such icon and a shape's stroke has butt caps): 12 to 18 px over in each chart's footer.
- **chart-edited-allows.** **A chart with your own data makes `culm check` exit 1. The site still builds.** `check` lets the plug-in's allows cover a finding only on a block as inserted, and a chart is not once a settings function has written it: its `data`, `names`, footer lines, footer arrow or the pie card's first month (a title or a shown table keeps it as inserted). The findings are then errors. Over the 70 charts, one a page, at three widths and two schemes, one number changed gives 2,826: **overlap** 1,507 (a chart's own layers lying over each other on purpose: grid, series, pointer columns, a line's dots under the pointer columns' hit boxes, wedges, legends, axis rows), **contrast** 704 (shadcn's own grey axis labels, `#666` in dark, 3.1:1, and labels on grid lines; the kit keeps shadcn's colours), **overflow** 588, **raw-colour** 19 and 8 others. The overflows: 384 are an axis label centred on its point or band, reaching past its place as recharts' text does; 84 a point's dot (or icon) reaching past the point it is centred on; 54 the pointer columns of a line or area, half a step past the plot at each end; 18 a tooltip past the chart's box (inside the card); 30 pie-legend's keys and names wider than a quarter of the row; 12 value labels on the first and last point; 6 others (a bar's value label, a turned radial wedge). A chart gives only the kinds its own marks make (an edited chart-pie-simple overlap alone, chart-radial-stacked no contrast). Core's `placement` would silence most overlaps (to 412; 2 of the 70 charts, radial-text and radial-shape, would then exit 0), and a dot's place as large as its dot the 84: both were tried and left out, because they add up to 1.9 KB of css a page and took line, pie and custom radar from 15,443 to 17,035 B (measured before 2026-12-24), over core's 16,000. Choosing a first month other than the first row in `chart-pie-interactive` does the same (overlaps and a tap target): it was a kept allow before the month had to refuse a row the data does not have, and that is a regression kept on purpose. Core ask: count what a settings function wrote as inserted.
- **chart-tooltip-long-names.** shadcn's tooltip is as wide as its longest row. The kit's holds 160 px (tooltip-advanced's: 180), so that it stays in a phone's card: a row whose words are wider stands on two lines, the name over the value, with a bar for its indicator. From about 18 letters beside a three-digit value, fewer beside a long one (`Returning Visitors` beside `1,234` is over). Whether a row fits is read from a table of macOS's system font (`chart-tooltip-width.spec.ts`). With another font (a system's own, or the site's body font, which the tooltip uses) a row may stand on two lines a little early or late; the panel itself is as wide as its words are drawn, so none lies on another. A line or area card draws nothing past itself (so that its hover columns take no click from the card beside it): a panel taller than the room in it, as five series with long names on a phone's card (27 px at a 342 px card, 51 px at 300 px), is cut at the card's foot. Sideways, a turned panel at the middle of a line or area of 3 or 5 rows reaches past a narrow card and is cut there: 12 px at a 300 px card with 152 px of panel (its padding), and with a mono body font (170 px) 9 px at a 342 px card and 30 px at 300 px (the bar and some letters).
- **chart-tooltip-position.** recharts places a tooltip from the pointer and keeps it inside the plot; the kit reads its place at the two widths the references were captured at (a tooltip with a label 38.5 and 8.5 px down, one without 124.5 and 30.5) and draws it 10 px right of the active column (exact below 345 px of content and at 398, within about a pixel between), or, for the columns from the middle of the plot on, to the left of the point: see chart-tooltip-turn. The panel is inside its card at 250, 292, 398, 640 and 1,100 px of content (`__browser__/chart-tooltip-turn.spec.ts`). (The earlier text, that the last tooltips leave the card "under about 260 px", was wrong: they left it at 390 px of screen.)
- **chart-tooltip-turn.** recharts turns a panel to the left of its point only where it would pass the right edge of the plot (read live on ui.shadcn.com, bar-multiple and area-default: at 1,230 px the last of six columns, at 340 px the last three). Core writes a whole class for each distinct style (a turning panel costs about 0.3 KB of css a chart type; a second kind of panel 0.5 KB, over the page ceiling with three chart types), so the kit has two kinds: the columns in the first half of the plot never turn, the others always do. Between the two, at the widths where recharts keeps a second-half column on the right (for six columns: the fourth from 345 px, the fifth from 586 px), the kit turns it where recharts does not. A turned panel is placed by its right edge, so it is as wide as its words; one whose words are wider than 160 px stacks them (gap chart-tooltip-long-names); tooltip-advanced's 180 px panel at 250 px of content (a 300 px card) is inside neither the card on the right nor on the left (recharts clamps it to the plot's edge). Answer: core `atWidth` entries that share a class across nodes, or an anchor that flips (core Task 1.34).
- **chart-rtl.** On a right-to-left page a chart with x labels or a hover puts values over the wrong labels, and must not be used there, except `shadcn.chart`'s look `rtl`, which is drawn for such a page (its bars are boxes, and its tooltip follows the page): core mirrors the row of labels and the row of hover columns, the drawing stays left to right (February's peak stands over "May", pointing at it opens "May", and the tooltip leaves the card). shadcn's charts stay left to right. `culm check` reports each as `shadcn.chart-rtl` and fails. Pie, radar, radial and horizontal bar charts without hover columns show their data right (radar and pie labels move as shadcn's do under `dir=rtl`; pie-interactive's Select also moves to the left, which shadcn's does not). Core beta.10 has no way to keep a box left to right; placing every label and column by `left` would cost 250 to 470 B of css a chart. Core ask: `dir: ltr` on a container. `shadcn.chart`'s look `rtl` draws its bars as boxes, not a drawing: they mirror with the labels and hover columns, so its values are right on both directions of page (on a left-to-right page the second series of a pair stands first).
- **chart-active-dot.** shadcn draws a dot on the hovered point of a line or area chart (`activeDot`: 6 px on line-dots, line-label and line-label-custom, 4 px on the others, of which line-dots-colors and line-dots-custom draw dots at rest and the rest none). The kit draws nothing new on hover: a disc for each column and series is a css class of its own, about 245 B a chart that already places dots and 575 B one that does not (growing the drawn dot instead: 206 B on line-dots and 896 B on line-dots-colors; a chart that draws no dot at rest has none to grow).
- **chart-tooltip-glide.** shadcn's tooltip slides from column to column (`transition: transform 400ms`); the kit's jumps, because it has a panel for each column. Core ask: a hover that picks a value, one shared panel (the same as chart-hover-long).
- **chart-legend-wraps.** shadcn's legend is one row (`flex`, no wrap): a long name wraps inside its own item. The kit's puts whole names on lines of their own and keeps one line's room under the plot, so a legend that needs a second line, at any width, is drawn over the axis labels and the bars (two long names in a 342 px card already cover the month labels).
- **contrast-chart-grid.** `culm check` reads words drawn over a line, a bar or a sector as under 3:1 and no allow goes below that: each chart alone, the value labels of line-label over a grid line (1.7 to 2.7:1, dark), the second and third names of pie-legend's legend (2.8 and 2.9:1, light), the names in the sectors of pie-label-list (1.8:1 light, 2.2:1 dark) and of radial-label (1:1 light, 1.8:1 dark), the month names of bar-negative (1.8:1, light). shadcn draws the same words in the same colours.
- **chart-stroke-stretch.** A shape that stretches thickens its strokes (core has no non-scaling stroke): a curve is drawn at four widths and shown by `atWidth`, within about 20% of its 2 px from 250 to 900 px; the bars' 4 px corners stretch to about 9 px in a 900 px card. Core ask: `nonScalingStroke` on a shape. The dots of a line are circles of the same drawings, so a dot is an ellipse a little off a circle away from 398 px (about 16% at 340 px). Radar (round 6): a dot (4 px) and the 2 px lines of `radar-lines-only` are marks of the polygon's shape, so they grow with its scale during the 1.5 s (a dot from 0 to 4 px, a line from 0 to 2 px); exact at rest. A motion of its own for each dot is 1.8 KB of css a radar (core writes a rule and keyframes for every motion), so the same core ask covers it (`nonScalingStroke`, or equal keyframes as one).
- **chart-polar-small.** A pie, radar or radial chart in a card with under 250 px of content is the 250 square scaled (`aspect-square`), where recharts lays the chart out again at the card's size and keeps its text at 12 px and its dots at 4 px: read live at 192 px of content, the radar's rim is 72.8 px (kit 73.7) and its labels 12 px (kit 9.2 px). From 250 px up, the nine card widths, the chart is exact. Keeping the text and the rim right means HTML labels placed in percent of the square and a rim of `0.4 x width - 4` px, which a viewBox shape cannot draw: about 400 B of css a radar (a class a label) and a second drawing, over the 150 B that was the bar for doing it. Not done. The radar's `Februa` (its label cut at the card's right edge) is shadcn's own: its svg clips 13.9 px of the word on the live page. Radar custom label (`radar-label-custom`): shadcn draws the numbers (`186/80`) as a svg `text` with no fill, so they are black in light and dark, nearly invisible on the dark card; the kit draws them in the foreground colour (`NUMBERS` in `chart-radar.ts`: `'#000000'` is the one-word switch to shadcn's own). Measured: that colour is 950 px of the light pin and 1,450 of the dark.
- **chart-hover-horizontal.** The horizontal bar charts (`bar-horizontal`, `bar-mixed`, `bar-label-custom`) draw no hover tooltip: the hover layer is a row of columns over a vertical plot, and these have rows; recharts places the tooltip at the pointer. The row-wise layer is the same function turned.
- **chart-label-contrast.** `check` finds the value labels of line-label (the 186 and 237 over the grid line behind them; bar-label alone passes) at 1.7 to 2.7:1 in dark, under the 3:1 floor no allow goes below: it samples the grid line behind the text as a picture. shadcn draws the same labels over the same lines (fill-foreground). A fix is a hole in the grid behind each label, or a core allow below 3:1 with a named floor. The legend of `chart-pie-legend` (its second and third names, over the square its pie is drawn in, 2.8:1 on a white card: `check` samples the svg as a picture) and the names inside the sectors of `chart-pie-label-list` (shadcn's own `fill-background` text on the chart colours, 1.8:1 and 2.2:1) are read the same way. The month names over `chart-bar-negative`'s bars are the bar's own light colour on the card (1.8:1, shadcn's `fill` of the label), read the same way.
- **code-inner-font.** Core draws a code block as `pre > code` and leaves the browser's `code { font-family: monospace }` on the inner `code`, so the font set on the block (`sys:mono`) is not inherited: the words are in the generic monospace. Fixed by `pre > code { font: inherit }` in core's base css.
- **control-role.** A control the kit draws as another element than shadcn: a menu item is a button and not `role=menuitem`, a popover's content has no `role=dialog`, a questionnaire's choices are buttons and not native radios and checkboxes (see questionnaire-answer-state). The text test compares the words inside them, not their box as a control or a disabled item's opacity.
- **drawer-dialog-box.** The drawer's `dialog` element is the full-width frame and the panel is inside it; shadcn's `role=dialog` is the panel (Rhea's is also inset 8 px). The box of the control differs; the panel's pixels are the exact specs'.
- **menu-hover-text.** shadcn's menu item takes the accent text when it has focus (`focus:text-accent-foreground`), and Radix moves the focus to the item under the pointer. The kit's hover draws that accent text; the static reference page runs no script, so there the hovered item keeps the plain text (focused by a script it reads 23,23,23, as the kit's). A difference from the static page, not from the live site.
- **sans-font-stack.** Core's `sys:sans` is a shorter family list than the reference's: Tailwind's `font-sans` in a code block's header, and sonner's own css (`vendor/sonner-2.0.7.css`) in a sonner. The same first font on a Mac, other fallbacks elsewhere.
- **tick-mark-css.** Core draws a checkbox's check, a radio's dot and a switch's thumb as a css mark of the input (`mark`), where shadcn draws an element or an svg: the text test sees no icon there. Their pixels are the exact specs'.
- **button-aria-label.** A core button has one label, and its visible words are its accessible name: shadcn's `aria-label` beside other words (`Go to previous page` on the pagination's `Previous`, `Toggle bold` on a toggle group item reading `Top`) cannot be written.
- **cover-link-name.** A linked item and a navigation menu's panel link are a transparent link over the box (core's containers take no link), so the link is named by its own label (the menu link's title, the item's `Link name`, `Open` by default) where shadcn's `a` holds the content and is named by all of it.
- **select-chevron-inset.** Nova and Rhea: core draws a select's icon 14 px from the end of the control (`inset-inline-end: 14px`, fixed); the style's `right-2.5` is 10 px, so the chevron is 4 px too far in. A `shadcn.select` with a `name` is such a select: its chevron is 5 px further in than the looks without a name in Nova, 1 px in New York and Rhea.
- **select-edited-allows.** a `shadcn.select` with any setting changed is not "as inserted" to core (every setting builds the block again), so no allow covers it and `culm check` reports its 28 to 36 px trigger (tap target) and the button over the value (overlap). A disabled one's placeholder is at half opacity, 1.9:1 as shadcn draws it, under the 3:1 `culm check` asks.
- **select-noscript.** without a `name` the closed trigger is drawn without script and does nothing; with a `name` (inside a form) it is a real select that works.
- **select-field-text.** a select with a `name` has 16 px words on a phone, where the looks without a name keep 14 (core's `field-font-floor`).
- **select-field-rtl.** with a `name` and Right to left on a left-to-right page, the closed select turns only when the module starts: without script its words stay at the left and the chevron at the right (a field has no `dir` of its own).
- **select-field-50.** core takes at most 50 options, so a select with a `name` holds at most 50 items; the build refuses more and says so.
- **select-script-budget.** the module counts against core's default ceilings, which a site raises in `culm.json` (`appScripts` up to 48,000). With `shadcn.select`, core's runtime and the module are 10,539 B of the 12,073 B of scripts, so a plain site builds at its defaults. A site with `"navigation": "swap"` does not: with core's swap script it is about 13,030 B (measured over two pages with one Select each) and needs `"limits": { "appScripts": 13500 }` in culm.json. So a page fits the Select but no second of these beside it: not the Combobox (13,983 B) or the Command (13,776 B), and not a block that loads core's tool script (`shadcn.progress` reading, `shadcn.code-block`, `shadcn.ai.chat` thread and exchange). The css of the Select with the Combobox (about 17,000 B), or with the Command in Nova and Rhea (about 16,300 B), is over the 16,000 B of css too. For all of these write both, `"limits": { "appScripts": 20000, "css": 24000 }` (built with the Select, Combobox and Command together); a page with the `shadcn.ai.chat` thread needs `"css": 36000`.
- **select-radix-place.** New York's list is placed and keyed by Base UI's rules (one module serves the three styles). Measured on ui.shadcn.com/view/new-york-v4/select-demo, 700 px window, 2026-12-28: with the trigger at 60 and 300 px the list lies where the kit's does (within 1 px); with it at 640 px Radix keeps the list over the trigger, shortened to end 10 px from the window's edge, and the kit puts it above the trigger. Radix keeps the list open on Tab; the kit closes it.
- **select-disabled-item.** a line struck whole (`~~Grapes~~`, `~~value = Words~~`) is a disabled item. Core's field options have no disabled one, so with a `name` the native select leaves it out: never offered, never posted. With a `name` and every item struck there is no option left and core refuses the page.
- **select-popper-flip.** under the trigger with no room there, the list stands above it but still slides in from above (core's closed look is one, 8 px back; shadcn slides from the side it is on).
- **select-dialog.** a press behind the open list closes the list alone, as Base UI's modal Select does; checked in a plain popover, not beside a live shadcn dialog (no page of shadcn's holds a Select in one). No screen reader tried, and no real phone: whether iOS opens its own list over the drawn one on a Select with a `name` is not known.
- **scroll-area-noscript.** `shadcn.scroll-area`'s thumbs and focus ring are a script. Without it no scrollbar is drawn (shadcn's page draws none either, and its New York box does not even scroll): the box scrolls by wheel, touch and keys, keeps the wheel to itself at its end (core writes `overscroll-behavior: contain` and no block can change it), and shows the browser's focus outline; Safari may not give it keyboard focus.
- **scroll-fade-noscript.** `shadcn.scroll-fade`'s two-sided fade is a script (core's `mask` is one static edge; `edgeFade` is the inline axis only). Without it the end of a vertical box stays faded, also where the content is too short to scroll, the start never fades, there is no ring round the box reached by keyboard, and the wheel over a vertical box does not pass on to the page (core keeps it in the box). The `horizontal` look is core's css and needs no script for its fade. The `rtl` look is drawn by core's `flip`: without script the wheel and the arrow keys run the wrong way round in it, and on a right-to-left site it reads left to right. In the `rtl` look put each block of your own into a `Flip` box (copy one of the look's): a block straight in `Items` is in mirror writing without script and until the module runs. In a row without script, a block that fills its width squeezes its neighbours: put a table into a box with `minWidth: fit`, and a progress, a separator or a code-block into a box with a set width (200 px, say). Where a browser has no `ScrollTimeline`, the module fades both ends of the box, as shadcn's own fallback does; the `horizontal` look (both ends, default size) is core's `edgeFade`, which shows no fade there.
- **shimmer-noscript.** `shadcn.shimmer`'s settings are a script (core's `animate: 'shimmer'` takes none). Without it every look shimmers by the default: 2 s, 110 degrees, left to right on a site of either direction, the text's own light, without end (the `once` look too, its Replay does nothing), and the `none` look shimmers at every width. A colour, duration, spread, angle, `once` or `reverse` set by the owner does not show.
- **shimmer-edited-allows.** a `shadcn.shimmer` of the `once` look whose words, colour or another setting was set is not "as inserted" to core (a settings function wrote it), so no allow covers its Replay (shadcn's sm Button, 70 x 32 px on a phone) and `culm check` reports the tap target.
- **shimmer-marker-status.** shadcn's two marker rows are `role="status"`, so a screen reader announces them. Core writes no role from a block's tree, so the `marker` look of `shadcn.shimmer` announces nothing.
- **scroll-fade-depth.** The `Items` wrapper of `shadcn.scroll-fade` is one more level. A block that fitted straight in the `Scroller` can now be refused as nested more than 12 deep (carousel, drawer, message-scroller, questionnaire, sidebar and some login and AI blocks; in a form also `select`, `message`, `context-menu`, the `combobox` popup). The `Flip` or `minWidth` box the guide asks for costs one level more: in Rhea and Nova a `select` in a `Flip` box is refused, also outside a form.
- **scroll-fade-rtl-menu.** On a left-to-right site a dropdown inside the `rtl` look opens from its trigger's left edge; shadcn's lines up at the right edge (measured on its RTL dropdown). Core anchors the popover by the page's direction, not the box's.
