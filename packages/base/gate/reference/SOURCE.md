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

Source: `tailwindcss@4.3.5`, `theme.css` lines 407-408 (npm tarball `https://registry.npmjs.org/tailwindcss/-/tailwindcss-4.3.5.tgz`, file `package/theme.css`), copied verbatim:

```css
--shadow-xs: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-sm: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
```

As core layers: `shadcn-shadow-xs` is 1 layer, `shadcn-shadow-sm` is 2 layers; `rgb(0 0 0 / 0.05)` is `#0000000d` and `/ 0.1` is `#0000001a` (round(alpha x 255)).

## Palette budget

Core's `checkSiteStyles` allows at most 32 plug-in colours (`style/siteStyles.js` `MAX_EACH`, beta.9). The palette holds **32**, the cap: the 18 base variables, 13 opacity entries and `tinted` (Task 8b, the bubble's `tinted` variant: `oklch(from var(--primary) 0.93 calc(c*0.4) h)`, 0.3 in dark, the primary's hue at 0.4 of its chroma and a fixed lightness, a colour computed from a variable; converted per base like the others, `looks.spec.ts` recomputes it from SOURCE.md's copied CSS; no token or literal matches it: stone, zinc, gray and slate differ from neutral's `#e8e8e8` and `#2e2e2e`; its hover is a veil, not a second slot). It is the last slot: Task 8b's message and attachment take none. Controller ruling 2026-12-14:

- The 7 `destructive-N` entries are not palette colours: `--destructive` is identical in all five bases (light `oklch(0.577 0.245 27.325)`, dark `oklch(0.704 0.191 22.216)`), so they ship as the shared `DESTRUCTIVE_TINT` constants exported from `packages/shadcn/src/palette.ts`. A block puts `light` in the layer that applies and `dark` in the node's `dark` style layer.
- `background-10` and `background-20` apply only inside tooltip content (an island): **deferred to plan 4 (tooltip)**.
- Stable plan "Core next steps": the opacity modifier on a colour reference removes the 13 extra entries and the constants.

## Opacity modifiers on theme variables

Method: every `<utility>-<var>/<n>` token in the class strings of the 36 script-free files of `docs/shadcn-inventory.md` (`apps/v4/registry/new-york-v4/ui/<file>.tsx`) and the 14 `apps/v4/registry/new-york-v4/examples/typography-*.tsx`, at the commit. The only other modifier on a literal is `bg-black/50` (alert-dialog, dialog): not a palette entry.

A palette entry `shadcn-<var>-<n>` is the variable's colour with alpha n% as 8-digit hex. Where the variable is already translucent (dark `--border`, `--input`), the alphas multiply (dark `--input` is 15%, so `input-30` is 4.5%), as Tailwind's `color-mix` against transparent does.

| entry | variable | n | where | used by |
|---|---|---|---|---|
| accent-50 | accent | 50 | palette | button, item |
| input-30 | input | 30 | palette | bubble, button, checkbox, input-group, input, native-select, radio-group, textarea |
| input-50 | input | 50 | palette | button, native-select |
| input-80 | input | 80 | palette | switch |
| muted-50 | muted | 50 | palette | attachment, item, table |
| primary-5 | primary | 5 | palette | field |
| primary-10 | primary | 10 | palette | field |
| primary-20 | primary | 20 | palette | progress |
| primary-80 | primary | 80 | palette | bubble |
| primary-90 | primary | 90 | palette | badge, button |
| ring-50 | ring | 50 | palette | accordion, attachment, badge, bubble, button, checkbox, input-group, input, item, native-select, radio-group, slider, switch, textarea |
| secondary-80 | secondary | 80 | palette | button, bubble (the hover fill of secondary, muted and tinted) |
| secondary-90 | secondary | 90 | palette | badge |
| destructive-10 | destructive | 10 | DESTRUCTIVE_TINT | attachment, bubble |
| destructive-20 | destructive | 20 | DESTRUCTIVE_TINT | badge, bubble, button, checkbox, input-group, input, native-select, radio-group, textarea |
| destructive-30 | destructive | 30 | DESTRUCTIVE_TINT | attachment (bubble: a veil, see the bubble hover note) |
| destructive-40 | destructive | 40 | DESTRUCTIVE_TINT | badge, button, checkbox, input-group, input, native-select, radio-group, textarea |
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

- `badge.html`: the `cva` base and the six variant strings of `apps/v4/registry/new-york-v4/ui/badge.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/badge.tsx`), as `cn()` (tailwind-merge) leaves them: outline drops the base `border-transparent` (its `border-border` replaces it) and destructive drops the base `focus-visible:ring-ring/50` (its `focus-visible:ring-destructive/20` replaces it); every other class is verbatim. The source has six variants (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`), not the plan's four. Children 1-6 of a `flex flex-col items-start gap-4 p-6` column are the six variants as a `<span>`, 7-12 the same as an `<a href="#">` (the `asChild` form: every hover rule is `[a&]:hover:`, so only the `<a>` hovers). `theme.css` is unchanged. The gate runs rest on the spans, and rest, hover and focus-visible on the links, at 1280, 834 and 390 px, light and dark; the focus cells on pages whose test stylesheet removes the browser outline (gap outline-none). Culm's badge is an invisible row wrapper holding a `badge` row (a span text inside) in the `default` look or a `link` button (an `<a>`) in the `link` look, because a `text` or `row` node has no `focus` layer and a `choose` cannot skip a layer, only a node the look lacks: the variant writes the paths of both nodes. `border border-transparent` is 1 px more padding (the fill paints under a transparent border; the badge models it as padding and is exact in every cell, so it does not use the kit's `TRANSPARENT` literal, which a node does accept: Fix round 1 found the earlier "no transparent colour to name" wrong); on the `<a>`, `focus-visible:border-ring` draws the border and takes the 1 px back from the padding, so the badge stays 22 px. `text-white` is `#ffffff`, as in the button. An `<a>` takes the page brand colour unless told, so the link look's ghost sets `ink`. Not copied: `overflow-hidden`, `shrink-0`, `[&>svg]:size-3` (no icon in a badge here), `aria-invalid`, `transition-[color,box-shadow]`.

- `kbd.html`: the class strings of `apps/v4/registry/new-york-v4/ui/kbd.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/kbd.tsx`), verbatim for `Kbd` and `KbdGroup` (`cn()` drops nothing: no `className` is passed). The `[[data-slot=tooltip-content]_&]:bg-background/20` classes of `Kbd` apply only inside tooltip content, so they have no effect on this page (the two `background-N` entries stay deferred to plan 4). Children of a `flex flex-col items-start gap-4 p-6` column: 1 is "K", 2 is "Ctrl", 3 is a `KbdGroup` of Ctrl, Shift and K. Rest only: a `<kbd>` is not a control. Core has no `<kbd>` tag and no `user-select`, so the Culm key is a row (`pointer-events-none select-none` has no effect on a pixel). `font-sans` is the same stack Culm writes for `sys:sans`, so nothing in theme.css maps it. `shadcn.kbd` is exact in all six cells of all three compositions (a mutation of the radius 6 to 5 gives 22 px over in light and 42 in dark).
- `marker.html`: the class strings of `apps/v4/registry/new-york-v4/ui/marker.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/marker.tsx`), verbatim for `Marker` (its `cva` base and the `default`, `separator` and `border` variants), `MarkerIcon` and `MarkerContent`. Tailwind v4 writes `[a]:underline` as `.\[a\]\:underline:is(a)`, so the underline and its hover colour apply only when the marker is an `<a>` (`asChild`); the page holds that form as child 5 (an `<a href>`). Children of the column: 1 default, 2 default with the icon `clock`, 3 separator, 4 border, 5 the `<a>` form. The icon is the svg Culm draws for `clock`. States: rest for 1-4; rest and hover for 5. `shadcn.marker` is exact in every cell (a mutation of the underline offset 3 to 6 gives 186 px over in the link cells). The `separator` variant's `before:` and `after:` lines are two boxes in a three-column grid (`1fr`, `fit`, `1fr`): a row has no flex-grow, and a grid and each line's row need their own `phone` layer (a grid folds to one column and a row to a column at 600 px).

- `separator.html`: the class string of `apps/v4/registry/new-york-v4/ui/separator.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/separator.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with the `data-orientation` Radix writes (`decorative` gives `role="none"`). Children of a `flex flex-col gap-4 p-6` column: 1 is a horizontal separator (`h-px w-full`); 2 is a `flex h-5 items-center gap-4 text-sm` row of "Blog", a vertical separator (`h-full w-px`) and "Docs". Rest only. The Culm separator is a `box` (a decorative `<div>`); `orientation` is a `choose` of `width` and `height`. All six cells of both orientations are 0 px over; the vertical clip is 1 x 20 px, so one pixel column is the whole signal (a mutation of its width 1 to 2 gives 480 px over: the clip is padded by 6 px, so the pixels over count the padded clip, not the line).

- `skeleton.html`: the class string of `apps/v4/registry/new-york-v4/ui/skeleton.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/skeleton.tsx`), `animate-pulse rounded-md bg-accent`, with the size classes shadcn's docs give it (`cn()` is tailwind-merge: `rounded-full` and `rounded-xl` replace `rounded-md`). Children of a `flex flex-col items-start gap-4 p-6` column: 1 line (`h-4 w-[250px]`), 2 circle (`size-12 rounded-full`), 3 card (`h-[125px] w-[250px] rounded-xl`). `rounded-full` is 9999 px in shadcn and 999 in Culm (core's `radius` stops at 999; both are a circle on 48 px). The Tailwind CLI writes `animate-pulse` as `animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite` with `@keyframes pulse { 50% { opacity: 0.5 } }`, so the reference animates.
- Animations in the gate. `gate({ ..., pause })` is opt-in (`pauseAnimations(page, at)` in `packages/base/src/chrome.ts`): after each navigation it pauses every running animation on both pages and seeks it to `at` ms (`document.getAnimations()`, `pause()`, `currentTime = at`). Without `pause` nothing is frozen, so the other components' cells are unchanged (the button spec was re-run: 23 pass, 0 fail, 4 todo, as before). A cell at `pause: 0` is only the first frame, where a pulse is at opacity 1 and a spin at 0 degrees, so it cannot see an animation gap; a component that animates is also measured mid-cycle (`pause: 1000` for the pulse, `250` for a quarter turn of the spin) and its test asserts that the seek moved the reference (a cell within the gate there would mean the pause measures nothing).

- `spinner.html`: the class string of `apps/v4/registry/new-york-v4/ui/spinner.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/spinner.tsx`), `size-4 animate-spin`, on lucide-react's `Loader2Icon` (an alias of `loader-circle`): lucide's own svg attributes (24 x 24 viewBox, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, round caps and joins) and its path `M21 12a9 9 0 1 1-6.219-8.56`. Children of a `flex flex-col items-start gap-4 p-6` column: 1 in the text colour, 2 in `text-muted-foreground`. The Tailwind CLI writes `animate-spin` as `animation: spin 1s linear infinite` with `@keyframes spin { to { transform: rotate(360deg) } }`. Core has no loader icon, so the Culm spinner is a `shape` (a `path` geometry, the same d, a 24-unit view, `fill: none`, stroke width 2, in `ink` or the palette colour): a shape has no `stroke-linecap`, so its ends are butt where lucide's are round. That costs 5 to 6 pixels over at every width and scheme on the first frame, inside the gate (10) and not a gap. The default look strokes in `ink` where shadcn inherits `currentColor`.

- `label.html`: the one class string of `apps/v4/registry/new-york-v4/ui/label.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/label.tsx`), verbatim (`cn()` drops nothing: no `className` is passed); Radix Label renders a `<label>`. Children of a `flex flex-col gap-4 p-6` column: 1 a label, 2 a disabled `peer sr-only` input (no layout), 3 the label after it, which `peer-disabled:opacity-50` fades. Rest only: a label is not a control. The Culm label is a `text` node (14 over 14, weight 500, no colour of its own); `disabled` draws the opacity by hand, since nothing links it to a control. Exact in all 12 cells (2 labels x 6); a mutation of the size 14 to 15 gives 33,588 px over at 1280 px (the line box is a pixel taller, so the clips differ in size and every pixel counts).

- `input.html`: the three `cn()` strings of `apps/v4/registry/new-york-v4/ui/input.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/input.tsx`), joined and verbatim (no `className` is passed, so `tailwind-merge` drops nothing). Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 `disabled`, 3 `aria-invalid="true"`, 4 `type="number"`, 5 `placeholder="Email"`, 6 `type="date"` (every type is 36 px under the kit's minimum height: the control's 16 px line leaves the date's parts room; at the page's 1.6 line a date was 37.6 px, which is why it was moved last). Compositions 1 to 4 and 6 hold no text (compositions 4 and 6 draw the browser's own number and date parts); the Culm side sets a blank placeholder (`' '`) on them, as a test setup, so the control draws only its box. A shipped `shadcn.input` has a real placeholder, which is its name for a screen reader. Checked in Chrome on the reference: `aria-invalid` draws only the destructive border at rest and no ring; the ring is `focus-visible:ring-[3px]` and `aria-invalid:ring-destructive/20` (`/40` in dark) only recolours it. On focus the invalid border stays destructive (`aria-invalid:border-destructive` outweighs `focus-visible:border-ring`). The Culm input is a core `field` with its label text left out. Its minimum height and padding reach the `<input>` only under `centreMaxWidth` (every `culm init` site has it; the gate pages set it); without it core keeps its 44 px control and puts the size on the label, which grows to hold it (`no-centre.spec.ts`; Gaps: centre-sizing). The fill is `TRANSPARENT` (`#00000000`, shadcn's `bg-transparent`); the control's line is 1 (16 px at its floor) so that the number spin buttons, which take the line's height, are the size shadcn's are. The gate runs rest, hover and focus-visible at 1280, 834 and 390 px, light and dark, on pages whose test stylesheet removes the browser outline and hides the caret on both (see Gaps: outline-none; the as-rendered cells have their own test). Exact in all 18 cells of the rest composition, 6 of disabled, 15 of 18 of aria-invalid (the dark focus ring is the gap), all 18 of number at 390 px in light and at rest everywhere, all 18 of the placeholder composition at 390 px in light, and the date composition at 390 px in light at rest and on hover; a mutation of the control's radius 8 to 7 gives 80 px over at rest and 140 on focus-visible in light at 1280 px.
- `textarea.html`: the `cn()` string of `apps/v4/registry/new-york-v4/ui/textarea.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/textarea.tsx`), verbatim. Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 `disabled`, 3 `aria-invalid="true"`, 4 `placeholder="Message"`. The Culm side is a core `field` inside a `shadcn.form` with `centreMaxWidth` on; compositions 1 to 3 carry a blank placeholder so the control draws only its box. An empty `field-sizing-content` textarea is `min-h-16`, 64 px, and that is what the Culm control is (a minimum of 64 px; core's `rows=3` makes the Culm control 90 px tall at its 24 px line, so the test page pins it to 64 px: Gaps: textarea-rows). Same test setup as `input.html` (outline stripped, caret hidden) plus that height. Exact in all 18 cells of rest, 6 of disabled, and 15 of 18 of aria-invalid (the dark focus ring is the gap). As rendered (no height pin) the control is 90 px and every cell is over the gate (`exact-textarea.spec.ts`).
- `native-select.html`: the wrapper, `<select>` and icon class strings of `apps/v4/registry/new-york-v4/ui/native-select.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/native-select.tsx`), verbatim (no `className` is passed); the icon is lucide's `chevron-down`. Children of a `flex flex-col gap-4 p-6` column, each wrapper with an inline `width:100%` (it is `w-fit`; a Culm field fills its form column): 1 rest, 2 `data-size="sm"`, 3 `disabled`, 4 `aria-invalid`, 5 rest with the first option reading "Choose one". Compositions 1 to 4 have a blank first option, as the first option of a Culm select is its placeholder (blank in the test setup). The gate hides the reference's chevron and removes the Culm select's arrow (`appearance: none`) on both pages, and strips the outline as for the input (see Gaps: select-chevron, outline-none); the Culm compositions carry no label text (the select look has one, and its glyphs would fall in the gate's 6 px clip above the control). Exact in the cells of rest and `sm` but the dark hover fill (16 of 18 each), 6 of 6 of disabled, and 13 of 18 of aria-invalid (the dark hover and the dark focus ring are the gaps). The select has no `optgroup` (Gaps: select-optgroup).
- `field.html`: Field (orientation vertical) and FieldLabel of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/field.tsx`), with the input of `input.html`. Field's string is the `cva` output for `vertical`, verbatim. FieldLabel's is `cn(label.tsx's string, its own)`, reduced by hand as `tailwind-merge` does: `flex` and `gap-2` appear in both and `leading-snug` replaces `leading-none`. Children of a `flex flex-col gap-4 p-6` column: 1 rest, 2 disabled (Field `data-disabled="true"`, the input `disabled`), 3 invalid (Field `data-invalid="true"`, the input `aria-invalid`). The Culm side is a `shadcn.field` look `text` in a `shadcn.form` with `centreMaxWidth` on (a blank placeholder, so the control draws only its box), its label "Name" in the core field's own `<label>`. The gate measures the control (the input; Tab reaches it) at rest, hover and focus-visible, and the whole Field (the label and the control) at rest; the whole-field cells set the reference's `gap-3` to 4 px (see Gaps: field-label-gap), the control cells need no change (the clip is the control alone). Exact in all 18 control cells of rest, 6 whole-field cells of rest, 6 control and 6 whole cells of disabled, 6 whole cells of invalid and 15 of 18 control cells of invalid (the dark focus ring is the gap). The label's text in destructive for an invalid field is `data-[invalid=true]:text-destructive`, a `color` on the node; it matches. A mutation of the label size 14 to 15 gives 90812 px over at 1280 px, light, rest.
- `input-group.html`: InputGroup, InputGroupAddon (inline-start and inline-end), InputGroupText, InputGroupInput and InputGroupButton of `apps/v4/registry/new-york-v4/ui/input-group.tsx` at the commit (`https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/input-group.tsx`). The group and addon strings are verbatim; the input is `input.html`'s string with InputGroupInput's overrides applied by hand as `tailwind-merge` does, and the button is the ghost, default-size string of `button.html` with InputGroupButton's overrides applied (`py-2` of the default size stays: Button is not given a size). Children of a `flex flex-col gap-4 p-6` column: 1 an addon at the start ("https://") and an input, 2 an input and a button in an addon at the end, 3 the first with a disabled input and `data-disabled` on the group, 4 the first with `aria-invalid` on the input; the inputs hold no text. The Culm side is `shadcn.input-group` looks `start` and `end` in a `shadcn.form` with `centreMaxWidth` on. The gate measures the whole group at rest and hover (the clip is the group; hover is over the input, which has no hover style), and the button at rest, hover and focus-visible; the test pages strip the outline and the caret. Every cell is exact in light and in dark: 12 of the start look, 12 of the end, 6 of disabled, 6 of invalid (9 px over in dark, inside the gate by one) and 18 of the button but the three dark hover cells, the dark-after-state gap (the others are at most 10 px over). The group carries the dark fill (`dark:bg-input/30`) and the input and button are clear (`TRANSPARENT`). The input is not gated alone: shadcn's is 36 px inside a 34 px content box and Culm's overflows it the same way, so the clips of the two differ only by the group's. The group-focus test (`exact-input-group.spec.ts`) focuses the input and clips the group. The input-group button is a `<button type="submit">` (core makes every link-less button in a form a submit, and shadcn's `InputGroupButton` is `type="button"`): clicking "Search" posts the form; the `controls` page has two submits for that reason. The button's tap-target allow entry names the part, `shadcn.input-group` `action` (24 px tall, the floor of an allow).
- `input-group-blocks.html`: the compositions `input-group.html` does not hold, from the same file at the commit: the group and the input verbatim, the addon's `cva` string with its align (`block-start`, `block-end`, `inline-start`), InputGroupTextarea (textarea.html's string with its overrides applied by hand), and a lucide `search` icon in an addon. As in the source the input comes first in the DOM and `order-first` or `order-last` puts the addon before or after it. Children of the column: 1 a `block-start` addon ("Full name") over an input, 2 an input over a `block-end` addon ("120 characters left"), 3 a group holding a textarea, 4 an `inline-start` addon holding the icon and an input. The Culm side is `shadcn.input-group` looks `block-start`, `block-end`, `textarea` and `icon` in a `shadcn.form` with `centreMaxWidth` on; the test pages hide the placeholders and pin the textarea to 64 px (Gaps: textarea-rows). The gate measures the whole group at rest and hover: the icon look is exact in all 12 cells, `block-start` and `block-end` at 390 px (12 of 12 there; from 768 px shadcn's input is 33 px tall at `md:text-sm` and Culm's 34 at its 16 px floor, so the group is a pixel shorter: field-font-floor), and the textarea group in light (10 px over, the browser's resize grip; Gaps: textarea-resize), exact in every cell with the grip removed.
- `form` (no reference file of its own): `apps/v4/registry/new-york-v4/ui/form.tsx` at the commit is react-hook-form's `FormProvider` with `FormField`, `FormItem` (`grid gap-2`), `FormLabel` (a `Label` with `data-[error=true]:text-destructive`), `FormControl`, `FormDescription` (`text-muted-foreground text-sm`) and `FormMessage` (`text-destructive text-sm`): it renders no `<form>` and has no class of its own. The Culm form is core's `form` kind, so the gate measures what shadcn's own components make up: its fields (`field.html`) and its submit, `shadcn.button` default against the first button of `button.html`. The submit is measured in a `contact` and a `signup` form on a `centreMaxWidth` page, rest, hover and focus-visible, 18 cells each, all exact; the fields above the submit are left out of the gated page because their 59.25 px height (a 19.25 px label, 4 px and a 36 px control) puts the submit on a fraction of a pixel, which makes its clip a pixel taller than the reference's (the fields are measured in `exact-field.spec.ts`). The submit keeps `minHeight` 0 and `borderWidth` 0, which cancel core's `form button[type=submit]` rule (a 44 px minimum and a currentColor border). A mutation of the submit's `minHeight` 0 to 44 gives 4984 px over at 1280 px, light, rest. Its tap-target allow entry names the part, `shadcn.form` `submit`.
- `checkbox.html`: the Checkbox class string of `apps/v4/registry/new-york-v4/ui/checkbox.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/checkbox.tsx`), verbatim, and the indicator's (`grid place-content-center text-current transition-none`) with lucide's `check` at `size-3.5` (`cn()` drops nothing: no `className` is passed). Radix renders a `<button type="button" role="checkbox" aria-checked data-state>`; checked it holds the indicator `<span data-state="checked" style="pointer-events:none">`. Radix's hidden form `<input>` is left out (it is `position:absolute` and draws nothing). Children of a `flex flex-col items-start gap-4 p-6` column: 1 unchecked, 2 checked, 3 disabled, 4 `aria-invalid`, 5 checked and `aria-invalid`, 6 checked and disabled. The gate measures the element Tab reaches: Radix's `<button>` on the reference, core's native `<input type="checkbox">` on the Culm side, at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, with the browser outline removed on both pages (shadcn has `outline-none`; gap outline-none). The Culm side is a `shadcn.checkbox` with no label and a placeholder (a bare field: the placeholder is its name for a screen reader) in a `shadcn.form` with `centreMaxWidth` on, each box under its own posted name. Core's field has no `checked` prop, so the checked boxes are the compiled page with the `checked` attribute added: a test-only change on the Culm page (gap checked-attribute). **Every cell is over the gate**, in each composition: the browser paints the box (gap native-appearance). As rendered, unchecked 122 (light) and 256 (dark) px at rest and hover, 284 and 456 on focus-visible; checked 133 and 90 at rest, 298 and 255 on hover, 293 and 290 on focus-visible; disabled 80 and 254; `aria-invalid` the unchecked figures (dark focus-visible 460); checked and `aria-invalid` the checked ones (dark focus-visible 294); checked and disabled 99 and 88; the same at every width (the box is 16 px at 1280, 834 and 390). Probe (scratch, not committed): a bare row drawn as the box, with `radius: 4`, `shadow-xs` and a `focus` layer ring on the row and `input.radius: 4`, lowers the unchecked light cells to 76 (rest) and 80 (focus-visible) and leaves the dark ones at 256 and 252: the row's shadow and ring reach, the input's own edge and corners do not, and the check mark is the browser's. That shape is not shipped: with a label the row is the whole line, so the shadow and ring would surround the words. A mutation of the row font 12.8 to 14 makes the box 17.5 px, and every cell is 900 px over (the clips differ in size, so every pixel counts).
- `radio-group.html`: the RadioGroup class string (`grid gap-3`), RadioGroupItem's and the indicator's of `apps/v4/registry/new-york-v4/ui/radio-group.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/radio-group.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with lucide's `circle` at `size-2 fill-primary` as the checked indicator. Radix renders a `<div role="radiogroup" style="outline:none">` of `<button type="button" role="radio" aria-checked data-state>` items. Radix's roving focus is script, so the page writes its result as markup (the first item, or the checked one, has `tabindex="0"`, the rest `-1`): Tab reaches the same item. Radix's hidden form input is left out. Children of a `flex flex-col items-start gap-4 p-6` column, each a group of two items: 1 none checked, 2 the first checked, 3 disabled, 4 `aria-invalid`, 5 the first checked and `aria-invalid`. The gate measures the first item (Radix's `<button>`; core's native `<input type="radio">`) at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, outline removed on both pages. The Culm side is a `shadcn.radio-group` of two options with blank labels and no legend (a placeholder names the group), in a `shadcn.form` with `centreMaxWidth` on, each group under its own posted name; the checked groups add the `checked` attribute to the first radio of the compiled page (gap checked-attribute). **Every cell is over the gate** (gap native-appearance). As rendered, light and dark px over: unchecked 107 and 217 at rest, 108 and 215 on hover, 274 and 404 on focus-visible; checked 170 and 189, 196 and 212, 342 and 384; disabled 89 and 212; `aria-invalid` 110 and 213, 110 and 213, 280 and 412; checked and `aria-invalid` 172 and 191, 198 and 215, 342 and 388; the same at every width. A group of two is 38 px tall on the Culm side and 44 on shadcn's (core's fixed 6 px between options, shadcn's `gap-3`), pinned by a test. A mutation of the group's font 12.8 to 14 makes each radio 17.5 px, every cell 900 px over, and the size test fails.
- `switch.html`: the Switch root and thumb class strings of `apps/v4/registry/new-york-v4/ui/switch.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/switch.tsx`), verbatim (`cn()` drops nothing: the thumb's has one argument and no `className` is passed), as Radix renders them: `<button type="button" role="switch" aria-checked data-state value>` holding `<span data-state>`; Radix's hidden form input is left out. Children of a `flex flex-col items-start gap-4 p-6` column: 1 unchecked, 2 checked, 3 disabled, 4 `aria-invalid` (shadcn's Switch has no class for it, so it draws as child 1), 5 size `sm`, 6 size `sm` checked. The gate measures the switch element (Radix's `<button>`, 32 x 18.4 px, 24 x 14 at `sm`; core's native `<input type="checkbox">`, 16 x 16 px) at rest, hover and focus-visible (rest only for disabled), 1280, 834 and 390 px, light and dark, outline removed on both pages. The Culm side is a `shadcn.switch` with no words and a placeholder, in a `shadcn.form` with `centreMaxWidth` on, each under its own posted name; the checked ones add the `checked` attribute to the compiled page. **Every cell is over the gate** (gap native-appearance), by the same count in all of a composition's cells because the clips differ in size and so every pixel counts: 1,364 px for the unchecked, checked and `aria-invalid` switches, 1,408 for the disabled one, 972 for both `sm` ones; a test pins the two sizes. `shadcn.switch` is core's native checkbox in the checkbox's type, the closest core can draw: core has no switch input type and no appearance decl.
- `slider.html`: the Slider root, track, range and thumb class strings of `apps/v4/registry/new-york-v4/ui/slider.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/slider.tsx`), verbatim (horizontal only), with the inline styles and attributes of `@radix-ui/react-slider` 1.3.6 (the version `radix-ui ^1.4.3` in `apps/v4/package.json` resolves to), read from its `dist/index.mjs`: `--radix-slider-thumb-transform: translateX(-50%)` on the root, `left: 0%; right: (100 - value)%` on the range, and on each thumb's wrapper `transform: var(--radix-slider-thumb-transform); position: absolute; left: calc(value% + offset px)` with offset = 8 - value * 8 / 50 for the 16 px thumb. Radix's hidden form input is left out. Children of a column: values 50, 25, 100 and a disabled one at 50. Rendered at 1280 px the root, track and range are 6 px tall, the thumb 16 x 16 px and centred on the track (at 100% it ends at the track's right edge). It has no Culm side: nothing is gated, because the kit has no slider (gap range-input).
- `field-parts.html`: FieldSet, FieldLegend, FieldGroup, FieldContent, FieldTitle, FieldDescription, FieldSeparator (with its Separator) and FieldError of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/field.tsx`), class strings verbatim as `cn()` leaves them (no `className` is passed; the Separator's string is `separator.html`'s plus FieldSeparator's `absolute inset-0 top-1/2`). Children of a `flex flex-col gap-6 p-6` column (gap-6 so the page fits the 900 px the gate shoots in; below it a cell shoots a blank canvas and can read 0 whatever is drawn, which the gate itself now refuses: `shoot()` in `gate/compare.ts` throws when a clip, with its 6 px of padding, ends outside the viewport): 1 a FieldSet (legend variant, a description, a group of two titles), 2 a FieldSet (label variant), 3 a FieldGroup of three titles, 4 a FieldContent, 5 a group with a FieldSeparator, 6 the same with content, 7 a FieldError, 8 a FieldError with the two-message `errors` list. The Culm side is a column with the same padding and gap of `shadcn.field-layout`, `shadcn.field-text` and `shadcn.field-separator` looks (child 2 is the set look with a 14 px legend and no description, the only edit), each node under its own id, gated at rest (they have no hover or focus), 1280, 834 and 390 px, light and dark. **Every cell of all eight is 0 px over.** Per-instance css: set 562 B, group 115, content 414, errors 683, legend 93, legend-label 108, title 75, description 293 (above-control and after-legend 313 each), error 288, separator line 317 and with-content 732 (a second of the same look adds 0).
- `field-orientations.html`: Field with the cva output of its three orientations (vertical, horizontal, responsive), with a FieldContent (title, description) and, in the last two, the button of `button.html` (default variant, default size), of `field.tsx` at the commit, as above. Children of a `flex flex-col gap-8 p-6` column: 1 a Field vertical, 2 a Field horizontal, 3 a Field responsive in a FieldGroup (the `@container/field-group`, 1232 px wide at 1280), 4 the same in a FieldGroup capped at 400 px, under the 448 px of `@md`. The Culm side is the `vertical`, `horizontal` and `responsive` looks of `shadcn.field-layout` in the same column, the fourth in a group with `maxWidth` 400 px. **Children 1 to 3 are 0 px over in every cell**, the responsive Field at 390 px because its `phone` layer is a column with the button the Field's width (`[&>*]:w-full`), at 834 and 1280 because both are rows. **Child 4 is 44,084 px over at 1280 and 834 px (light and dark) and 0 px over at 390 px** (gap container-query). Per-instance css: vertical 408 B, horizontal 1,508 (1,100 of it the button), responsive 1,610.
- `form-error.html`: an invalid Field of `apps/v4/registry/new-york-v4/ui/field.tsx` at the commit with its FieldError: the `data-invalid="true"` Field, FieldLabel and the `aria-invalid` input are `field.html`'s third child (changed to read "Email", `type="email"`) and the FieldError is `field-parts.html`'s (`<div role="alert" data-slot="field-error" class="text-sm font-normal text-destructive">`), with the message "Please enter a valid email address." The `form.tsx` of the same commit has its own message, `FormMessage` (`text-destructive text-sm`, the same two classes, with the label's `data-[error=true]:text-destructive`); the brief asks for FieldError, so FieldError is the reference. The Culm side is the form look `with-error` (the contact form with its email as the field block's `invalid` setting leaves it, and the error in a column with it, 12 px apart), cut to that column on a `centreMaxWidth` page, a blank placeholder, the outline and caret removed from both pages and, because core fixes the label gap at 4 px (field-label-gap), the reference's Field gap set to 4 px and the error's top margin to 8, which leaves the 12 px between the control and the error (a test measures 12 on both pages, and a mutation of the column's gap 12 to 8 is 129,376 px over at 1280 px). Measured: **the column** (the field and its error) 0 px over in light, 9 px over in dark at every width (inside the gate, the dark rest ring); **the error alone** 0 px at every cell; **as rendered** (the reference's gap-3 kept, the column 8 px shorter) the column is over the gate in every cell, 139,328 px at 1280, 89,376 at 834 and 39,648 at 390 (light and dark), which pins the 4 px transform (field-label-gap); **the control** 0 px at rest, hover and focus-visible in light, 9 px over in dark rest and hover, and 7,653, 4,977 and 2,313 px over in dark focus-visible at 1280, 834 and 390 px (gap dark-after-state, as the field's). Per-instance css: the look is 4,280 B beside 3,506 for the contact form (774 more; a contact form on the same page adds 0).
- `progress.html`: the Root and Indicator class strings of `apps/v4/registry/new-york-v4/ui/progress.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/progress.tsx`), verbatim (`cn()` drops nothing: no `className` is passed), with `role="progressbar"` as Radix writes it and the indicator's `style="transform: translateX(-N%)"` as `progress.tsx` writes it for N = 100 - value. Children of a `flex flex-col gap-4 p-6` column: 1 value 0, 2 value 33, 3 value 100. The Culm side is `shadcn.progress` look `default`. Not copied: Radix's `data-state`, `data-value` and `data-max` attributes, `aria-valuemax` and friends (core has no `aria-*` prop). Measured 0 px over in every cell at values 0 and 100, and 8 px at 33 (one partial pixel column at the fill's fractional edge, 8 px tall: a layout width snaps to a pixel and a transform does not), inside the gate's 10. The fill carries an identity `move` because a transformed child is painted through the rounded clip as shadcn's translated indicator is: without it value 100 is 16 (light) to 24 (dark) px over at the pill's two ends. The labelled `static` look and the site-only `reading` look have no shadcn counterpart.
- `aspect-ratio.html`: `apps/v4/registry/new-york-v4/ui/aspect-ratio.tsx` at the commit (a Radix `AspectRatio.Root`, no class of its own) with the docs demo `apps/v4/registry/new-york-v4/examples/aspect-ratio-demo.tsx` (`className="rounded-lg bg-muted"` on the root, `h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale` on a `next/image` with `fill`). The markup is what `@radix-ui/react-aspect-ratio` 1.1.7 renders (the version `radix-ui` 1.4.3, `apps/v4/package.json` at the commit, depends on): a wrapper of `position: relative; width: 100%; padding-bottom: 100 / ratio %` around the root at `position: absolute; inset: 0`; `fill` is `position: absolute; height: 100%; width: 100%; inset: 0; color: transparent`. The photo is a 400 x 200 SVG data URI (`packages/shadcn/__browser__/photo.ts`; the demo's unsplash photo needs the network, and core takes no `data:` address, so the Culm side writes a placeholder https address and `exact-aspect-ratio.spec.ts` swaps it for the same URI in the compiled page; a test shows the photo is in the pixels). Each box is in a 320 px (`w-80`) wrapper, so the 1/1 box fits the 900 px viewport. Children of a `flex flex-col gap-4 p-6` column: 1 ratio 16/9, 2 ratio 1/1. Measured 0 px over in all 12 cells.
- `avatar.html`: `apps/v4/registry/new-york-v4/ui/avatar.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/avatar.tsx`): the class strings of `Avatar` (with `data-size`), `AvatarImage`, `AvatarFallback`, `AvatarBadge` (its four `cn()` strings joined), `AvatarGroup` and `AvatarGroupCount`, verbatim (`cn()` drops nothing: no `className` is passed). Radix Avatar (`@radix-ui/react-avatar` 1.1.10, the version `radix-ui` 1.4.3 depends on) renders a `span`, the image once it has loaded or the fallback until then and when it fails: the markup is the settled state of each, an image avatar holding the `img` and no fallback. The photo is `aspect-ratio.html`'s 400 x 200 SVG data URI (`AvatarImage` has no `object-fit`, so it is stretched to the square; the Culm side writes a placeholder address and the spec swaps it). Children of a `flex flex-col items-start gap-4 p-6` column: 1 to 3 an image avatar at default, sm and lg; 4 to 6 a fallback ("CN"); 7 to 9 a fallback with an `AvatarBadge`; 10 to 12 an image with an `AvatarBadge`; 13 to 15 an `AvatarGroup` of three fallbacks and an `AvatarGroupCount` "+3" at default, lg and sm. The `[&>svg]` rules of the badge and the count (an icon inside) are not drawn: the inventory row lists a badge and a group. The block is `shadcn.avatar` (looks `image`, `fallback`; settings `size`, `badge`) and `shadcn.avatar-group`; measured 0 px over in all 90 cells (15 compositions x 6). The initials sit in their own `AvatarFallback` node inside the avatar: straight on the avatar's clipped, rounded fill they are 17 to 102 px over (antialiasing of text on a clipped fill), so the node keeps shadcn's structure.
- `table.html`: `apps/v4/registry/new-york-v4/ui/table.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/table.tsx`): the class strings of `Table` (its container and the table), `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell` and `TableCaption`, verbatim (`cn()` drops nothing: no `className` is passed except the demo's `w-[100px]` on the first head, `text-right` on the last head and cell of a row and `font-medium` on the first cell of a row), with the first three invoices of `apps/v4/registry/new-york-v4/examples/table-demo.tsx`. Children of a `flex flex-col items-start gap-4 p-6` column: 1 a header and three rows; 2 the same with a caption and a footer (Total, `colSpan` 3, and $750.00); 3 the first with its second row `data-state="selected"`. The gate hovers the middle of each table, which is its second row (the first body row). The block is `shadcn.table` (looks `simple`, `full`; settings `header`, `scroll`, `selected`): 0 px over in all 36 cells (3 compositions x 3 widths x 2 schemes x rest and hover). Core's table is one tbody with no thead, tfoot or caption, so the footer is a last row (`bg-muted/50`, `font-medium`, a top line, a cell of `span` 3) and the caption a text under the table in the same column (`mt-4`, centred as a `caption` is); both are 0 px over. A table cell takes its 40 px from `height` (min-height does nothing on a cell). The last body row has no bottom line (`[&_tr:last-child]:border-0`): core cannot select a last row, so a row added later needs its own line, and the guide does not promise one.
- `empty.html`: `apps/v4/registry/new-york-v4/ui/empty.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/empty.tsx`): the class strings of `Empty`, `EmptyHeader`, `EmptyMedia` (its `cva` base and both variants, as `cn()` leaves them), `EmptyTitle`, `EmptyDescription` and `EmptyContent`, verbatim (no `className` is passed, so `border-dashed` sets a style and no width and nothing is drawn). The icon is the svg Culm draws for the icon `mail` (24 x 24 viewBox, width and height `1em`): in the default media at `size-6` (that variant sets no size of its own), in the icon media sized by `[&_svg:not([class*='size-'])]:size-6`. The action is `button.html`'s default variant as a `<button>`. Children of a `flex flex-col gap-4 p-6` column: 1 the default media with the action; 2 the icon media with the action; 3 the icon media without it. The block is `shadcn.empty` (looks `default`, `icon`; settings `title`, `description`, `icon`, `actionLabel`, `actionLink`, `showAction`): 0 px over in all 18 cells (3 compositions x 3 widths x 2 schemes). The action is a clone of `shadcn.button`'s default (R6). One gap, `empty-md-breakpoint`.
- `item.html`: `apps/v4/registry/new-york-v4/ui/item.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/item.tsx`): the class strings of `Item` (the `cva` base, the three variants and the two sizes), `ItemMedia` (base and three variants), `ItemContent`, `ItemTitle`, `ItemDescription` and `ItemActions`, as `cn()` (tailwind-merge) leaves them: the outline variant's `border-border` replaces the base `border-transparent` (left in, the two rules tie and the outline is not drawn: 2,600 px over at 1280 px). No `className` is passed. The icon is the svg Culm draws for the icon `mail` (width and height `1em`): `size-5` in the default media (that variant sets no size), `[&_svg:not([class*='size-'])]:size-4` in the icon media. The picture is `aspect-ratio.html`'s 400 x 200 data URI, `object-cover` in a 40 px square. The action is `button.html`'s default as a `<button>` (R6). The media's `group-has-[[data-slot=item-description]]/item:translate-y-0.5 ...:self-start` is drawn always (every Culm item has a description). Children of a `flex flex-col gap-4 p-6` column: 1 default variant; 2 outline; 3 muted (size default, icon media); 4 outline at size sm; 5 outline with the default media; 6 outline with the image media; 7 the link form (`asChild` on an `a`, outline, no action). The block is `shadcn.item` (looks `default`, `icon`, `image`; settings `variant`, `size`, `title`, `description`, `icon`, `src`, `alt`, `actionLabel`, `actionLink`, `showAction`, `linked`, `linkTo`, `linkLabel`): children 1 to 6 are 0 px over in all 36 cells (6 compositions x 3 widths x 2 schemes), the link form is 0 px over at rest and hovered (12 cells) and has a gap on focus-visible (`item-link-focus`). Round 0 added the rest of item.tsx's script-free exports, all 0 px over in 6 cells each: `ItemHeader` and `ItemFooter` (`flex basis-full items-center justify-between gap-2`: hidden rows, `slot.basis` 100% inside the wrapping item; settings `showHeader`, `showFooter`, `headerStart`, `headerEnd`, `footerStart`, `footerEnd`) and an item without a description (setting `descriptionShown` hide: the media loses its 2 px move and its `self-start`, which `group-has-[[data-slot=item-description]]` gives only with a description), both in `item-parts.html` (children: 1 outline with header and footer, 2 outline without a description and without an action; with the 48 px button the media's 2 px and self-start cancel out and nothing would show, so the sensitivity test uses no action), and `ItemGroup` (`flex flex-col`) with `ItemSeparator` (the `Separator` with `my-0`) as the companion block `shadcn.item-group` (looks `default`, `separated`; settings `variant`, `size` for the three items; ids i1, i2, i3, sep1, sep2), in `item-group.html` (children: 1 three items, 2 the same with a separator between each two). An Item's own `ItemSeparator`/`ItemGroup` have no script, so none is left out; the avatar's load-error swap stays as the inventory's design draws it (the image or the fallback, from settings).
- `typography.html`, `typography-body.html`, `typography-text.html`, `typography-run.html`: the class strings of the 14 `apps/v4/registry/new-york-v4/examples/typography-*.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/examples/typography-<name>.tsx`; the docs page `typography.mdx` holds only previews), verbatim, each as the child of a plain `div` (the element an example sits in, so a paragraph is the first child, as in the docs preview): h1, h2, h3, h4 (`typography.html`), p, blockquote, list, inline code (`typography-body.html`), lead, large, small, muted, table and a second paragraph after a first (`typography-text.html`), and the inline code inside the words of a paragraph (`typography-run.html`). Split in four files because the gate refuses a clip outside the 900 px viewport and the pages are tall at 390 px. `typography-demo.tsx` is the same parts in one article (with `mt-10` on h2, `mt-8` on h3 and the margin collapsing of block flow): not a part, not built. The block is `shadcn.typography` (looks h1, h2, h3, h4, p, blockquote, list, code, p-with-code, lead, large, small, muted, table; settings `text`, `spaced`): every look, `p-with-code` included, is 0 px over in all 6 cells (3 widths x 2 schemes). Each look is a box (the `div` of the example) with the element in it. Core has no `blockquote` or `small` element (`document/kinds.ts`: a text's `level` is h1 to h6, p, span or code, and `code` is a block `pre`): the blockquote is a `p` and small a `span` carrying shadcn's classes; the screen reader hears a paragraph, not a quotation (not a pixel gap, as FieldSet and FieldLegend). The list: core's `marker: 'disc'` draws a `::before` glyph (U+2022 scaled 1.45, `compile/stylesRules.ts` `markerRules`) and `list-style: none` on the list (`stylesRules.ts`), a node has no `list-style` decl; measured with it the list is 96 px over at every width (the glyph sits 1 px right and 1.5 px lower than the browser's disc). Closest exact form, shipped: no `marker` and a 5 px circle box per item, absolutely placed 17 px left of the text (0 px over). `[&>li]:mt-2` on the first item collapses into the list's `my-6` in block flow and core's list is a flex column that does not collapse (194,064 px over at 1280 px with the 8 px on every item, 0 with it on the last two). Inline code in a paragraph (`p-with-code`): a text run's style has no `padding` (`document/types.ts` `Run.style`), and as a run the code is 3,956 and 3,940 px over (light, dark) at 1280 and 834 px and 3,825 and 3,811 at 390 px (the words after it sit 9.6 px early); a row of three spans with the padding on the middle one is 0 over at 1280 and 834 px and 32,214 over at 390 px (flex items wrap apart); three `span` texts in a box (inline, the padding on the middle one, the paragraph's 28 px line on the box) is 0 over in every cell and is shipped, so there is no gap. `scroll-m-20`, `transition-colors` (h2, demo only) and `first:mt-0` (h2 has no margin to take off) draw nothing; `[&:not(:first-child)]:mt-6` (p) is the `spaced` setting (a margin on the box).
- `bubble.html`, `bubble-link.html`, `bubble-reactions.html`, `bubble-group.html`: `apps/v4/registry/new-york-v4/ui/bubble.tsx` at the commit (fetched from `https://raw.githubusercontent.com/shadcn-ui/ui/c666d3cf934de461faf5ebfb24717cf06ab3bbd5/apps/v4/registry/new-york-v4/ui/bubble.tsx`) and the compositions of `apps/v4/examples/radix/bubble-{variants,link-button,reactions,group-demo}.tsx` (the example files are not part of the class strings: they give the arrangements), the class strings of BubbleGroup, Bubble (the `cva` base and each variant string), BubbleContent and BubbleReactions (base, side and align) verbatim, `cn()` dropping nothing. `bubble.html`: the seven variants at align start, then default, outline and ghost at align end, each a BubbleGroup holding a Bubble holding a content `div`; `bubble-link.html`: the same variants with the content as an `a` (`asChild`), align start and one default at align end; `bubble-reactions.html`: reactions at top start, top end, bottom start, bottom end and bottom end on an end bubble, each in a `py-6` div so the overhang is inside the clip (the reactions are `translate-y-3/4`); `bubble-group.html`: a BubbleGroup of three end-aligned bubbles, the last with one reaction at the start, and a destructive bubble whose reactions hold shadcn's ghost xs `Button` (the button's class strings are `button.tsx`'s base, ghost and xs). The block is `shadcn.bubble` (looks default, link, group, confirm; settings text, linkLabel, link, variant, align, reactions, reaction, reaction2, moreReactions, side, reactionAlign, actionLabel, actionLink). Every cell is 0 px over (3 widths x 2 schemes, rest, hover and focus-visible on the link) except the destructive link's dark hover (gap dark-after-state below). The three markdown, collapsible, popover and tooltip demos are not built: they need a markdown renderer, a disclosure, a popover and a tooltip around the bubble, none of which is the bubble.


## Gaps

Beta.9 cannot express the cells below. Each keeps the block at its closest form, has a `test.todo` named `gap <name>` in its `packages/shadcn/__browser__/exact-<component>.spec.ts` (`kit.spec.ts` for tap-floor, `weight.spec.ts` for page-css-ceiling), and a line under "Core next steps carried from the UI kit" in the stable plan. Counts are pixels over the noise floor (Δ > 2) at 1280, 834 and 390 px alike, `shadcn.button` at size default.

- **dark-after-state.** A node's `dark` layer is written after its `hover` and `focus` layers at the same weight (`compile/styles.js`), so a property set in `dark` cannot also change on hover or focus in dark. shadcn writes `dark:bg-input/30` with `dark:hover:bg-input/50`, `hover:bg-accent` with `dark:hover:bg-accent/50`, and `focus-visible:ring-destructive/20` with `dark:focus-visible:ring-destructive/40`. Closest form: the dark rest is exact (the `dark` layer holds the dark background) and the hover layer holds the light hover. The failed control of the form look `with-error` (`exact-form-error.spec.ts`) has it: 7,653, 4,977 and 2,313 px over in dark focus-visible at 1280, 834 and 390 px.
  - outline, dark, hover: 2562 px over (dark hover shows no change).
  - ghost, dark, hover: 2534 px over.
  - destructive, dark, focus-visible (ring only, outline removed): 721 px over (the ring is the light one, `destructive/20`).
  - badge, destructive as an `<a>`, dark, hover: 1048 px over (dark hover shows no change). In shadcn `[a&]:hover:bg-destructive/90` is an element selector (`a.cls:hover`) and outweighs `dark:bg-destructive/60` (`.cls:is(.dark *)`), so a link badge shows the 90% fill in dark; as a `<span>` it never hovers. Unlike the button, whose dark `bg-destructive/60` is written after its hover class. A dark layer is written after the hover layer here.
  - badge, destructive as an `<a>`, dark, focus-visible (ring only, outline removed): 495 px over (the ring is the light one, `destructive/20`, not `destructive/40`).
  - bubble, destructive as a link (`shadcn.bubble` look `link`), dark, hover: 8,574 px over at 1280, 834 and 390 px (a mean of 2.6 levels too dim in red; light is exact). shadcn's hover is `destructive/20` over `/10` in light and `dark:hover:bg-destructive/30` over `dark:bg-destructive/20` in dark. Culm writes it as a flat gradient of `destructive` in the hover layer over the rest fill (`#e7000b1a`, and `#ff646733` in the `dark` layer): one alpha serves both schemes, the two want 11.1% and 12.5% (the layers compose, so the alphas differ); at 11.1% light is exact and dark is over, at 11.8% both are 95 to 178 px over, and no single value passes both. Other designs tried (modelled over every palette fill, veil colour and 8-bit alpha): a hover fill with a veil (palette fills at 80% to 90% with a veil of the same colours: 8 levels off or worse), a veil of the text colours or of `background` (the colour is wrong in one scheme), and the literal `DESTRUCTIVE_TINT` values as the hover fill (the light hex is used in both schemes, so dark has a light red under it). Core: `compile/styles.js` writes the `dark` layer after `hover`, and `dark` has no state sub-layer. (`exact-bubble.spec.ts`: `test.todo('gap dark-after-state ...')`.)
  - destructive, dark, hover is not a gap: in shadcn `dark:bg-destructive/60` also comes after `hover:bg-destructive/90` at the same weight (measured in Chrome on the reference page: rest and hover are both `oklab(0.704 0.177 0.072 / 0.6)`), and Culm shows the same.
  - The border of outline needs no dark layer: light `--border` and `--input` are one value, so `shadcn-input` is `border` in light and `dark:border-input` in dark. Its focus border is `shadcn-ring` in light; in dark shadcn's `dark:border-input` comes after `focus-visible:border-ring` at the same weight, so the border stays `input`, which the `dark` layer (written after `focus`) does too (`borderColor`). Both are exact.
- **bubble-hover-bases.** The bubble's hover colours are `color-mix(in oklch, var(--secondary), var(--foreground) 5%)` (secondary, muted), `oklch(from var(--primary) 0.88 calc(c*0.5) h)` (tinted, 0.35 in dark), `bg-muted` and `dark:bg-input/30` (outline), `bg-muted` and `dark:bg-muted/50` (ghost). Core's colours are tokens (the palette, 32 of 32 with `tinted`) and flat gradients with an alpha, and a hover layer is one value for both schemes, so each is a fit: a hover fill from the palette (`secondary-80` or `input-30`) and a flat gradient veil (`primary`, `border` or `foreground` at an alpha) over it, found by searching every palette fill and veil colour and every 8-bit alpha against the browser's own hover colour on the neutral base, then confirmed in the gate (`exact-bubble.spec.ts`, every link variant but the destructive dark hover is 0 to 2 px over). Rest is exact in every cell. A single veil over the rest fill is not enough: in light secondary needs 5.9% and in dark 4.3%, and a gradient's alpha is 8 bits (the tinted hover at 7.45% is 0 px over in light and 585 in dark, at 7.06% 5,390 in light and 4 in dark). The fits are tied to the neutral base: modelled on the other four (the page background under an 8-bit alpha composite, the largest channel difference over the four fits, light and dark, in levels of 255): stone 3, zinc 4, gray 15 and slate 18, the tinted hover in dark most (`bubble.spec.ts` recomputes it from this file's copied CSS). The gate theme is neutral, so these are not gate cells. Core change: a colour computed from another (`color-mix`, relative colour) or an opacity modifier on a colour reference, as the stable plan lists. (`test.todo('gap bubble-hover-bases ...')` and its pin are in `__tests__/bubble.spec.ts`.)
- **bubble content (not a gap).** shadcn's `[button,a]:focus-visible` rules and `:is(button,a):hover` rules act on a content element that is a `button` or `a`: the block's `link` look is a `button` node (an `<a>`), the others are `text` nodes with no hover or focus layer. `border border-transparent` is a real 1 px transparent border on both, so the focus border changes the colour only. `max-w-[80%]` is `maxWidth` 80% on the bubble column, `self-end` is `place: end` (`margin-inline-start: auto`), `group-data-[align=end]/message:self-end` is the message block's (below). The `outline-none` gap applies to the link look's focus-visible cells, compared with the browser's outline removed on both pages. Per-instance css over an empty page: default 1,494 B, link 2,054 B, group 1,494 B, confirm 2,143 B (`weight.spec.ts`).
- **outline-none.** A node has no `outline` decl. On `:focus-visible` the browser draws its focus outline over shadcn's ring: an `<a>` gets the UA `auto` outline, a `<button>` gets core's `outline: 2px solid var(--s-brand); outline-offset: 2px`. Measured as pixels over on the real page (light and dark, 1280): default 704 and 701, secondary 704 and 702, outline 714 and 714, ghost 704 and 702, destructive 708 and 726, link 704 and 702; a linkless default button 536 and 536. The gate measures every button focus-visible cell on a page where a test stylesheet sets `*:focus-visible { outline: none !important }` (right for the button, which has `outline-none`; not for the badge or the marker, see badge-focus-outline): there every focus cell passes except the destructive dark ring above (the test `focus ring and border match shadcn with the browser outline removed`). The ring, the xs shadow under it (the ring is listed first, as Tailwind orders `ring-[3px] shadow-xs`; the other order is 75 px over on outline in light) and the border colour are therefore exact. `shadcn.input` has `outline-none` as well: as rendered (outline kept) its focus-visible cells are 7613 px over at 1280, 4937 at 834 and 2272 at 390 px, the same in light and dark; with the outline removed they pass (`exact-input.spec.ts`). `shadcn.form`'s submit (a `shadcn.button`) has it too: with the outline removed on both pages its 36 cells are exact. `shadcn.input-group` has it on the input and the button: with the outline removed its cells are exact. shadcn's checkbox has `outline-none` too: its cells are measured with the outline removed on both pages.
- **badge-focus-outline.** The outline gap again, with the opposite cause: shadcn's badge has no `outline-none`. Its `<a>` keeps the browser's `:focus-visible` outline, drawn in the colour of the base rule `* { @apply border-border outline-ring/50 }` (`theme.css`, as in `globals.css`), so shadcn shows the ring (`ring-[3px] ring-ring/50`) and a `ring/50` outline together. Culm's `<a>` draws the same outline in the browser's default colour, and a node has no `outline` decl to set it. Measured with the outline kept on both pages (`exact-badge.spec.ts`, the test "focus-visible as rendered"), pixels over, light then dark, the same at 1280, 834 and 390 px: default 346 and 491, secondary 348 and 496, destructive 348 and 646 (the dark figure includes the dark-after-state ring), outline 348 and 496, ghost 348 and 496, link 348 and 496. For reference, shadcn against itself with the outline removed is 315 and 414 on the default badge, so the outline is real. The focus cells with the outline removed from both pages (the other test, titled so) prove the ring, border and background only: they pass in every variant except the destructive dark ring above. The same holds for the marker as an `<a>` (no `outline-none`, no focus classes; `marker-focus-outline`): as rendered, 1280 px 5032 and 7556, 834 px 3248 and 4880, 390 px 1472 and 2216 (light and dark; the link is full width). Its outline-removed cell is 0 but shows nothing, so it is not tested. What it needs from core is in the stable plan, "Outline control on a node": an outline colour (`ring/50`), not only `outline-none`.
- **has-[>svg].** shadcn's `has-[>svg]:px-3`, `[&_svg]:size-4` and `gap-2` mean a button holding an icon and a label has `px-3`, a 16 px icon and 8 px between. A beta.9 button draws its icon at `1em`, with its own `0.5em` margin besides the node's `gap`, and its padding does not follow a child. A default button with an icon and a label differs from shadcn's by the whole clip (5328 px: the widths differ). The icon sizes (`icon`, `icon-xs`, `icon-sm`, `icon-lg`) are exact because they hold only the svg: the block sets the font size to the icon's size (16, or 12 for `icon-xs`).
- **form submit.** Not a gap: core's base rule `form button[type=submit]` gives a form's submit a 44 px minimum height and a `currentColor` border, which the button's class does not unset. `shadcn.form` sets `minHeight` 0 and `borderWidth` 0 on its submit, so it is 36 px like the button (tested at 390).
- **tap-floor.** The badge as an `<a>` is 22 px tall (`text-xs` line 16, `py-0.5` 2, border 1, shadcn's own numbers): measured at 38 to 83 px wide, 22 px tall. Core's `tap-target` allow covers a target only when its smaller side is 24 px or more (`measure/checks.js`: `FLOOR.tapSide`, WCAG 2.2 AA), so the allow entry the plug-in declares for `shadcn.badge` part `link` has no effect and `culm check` reports each link badge ("Button \"Badge link\" is 59 x 22 px on phone; a tap target needs 44 x 44"). Not a pixel gap: every link-badge cell passes except the two dark ones above. Pinned by `packages/shadcn/__browser__/kit.spec.ts` (the display page: six findings, all of one kind) with a `test.todo('gap tap-floor ...')`. Closest form: the exact 22 px badge. Core change: an allow that can go below 24 px for a plug-in's own drawn size, or a link badge with an invisible larger hit area (a `hit` decl).
  - marker, as an `<a>`: 20 px tall (`text-sm` line 20; `min-h-4` is a minimum), the same under-the-floor case; the allow entry for `shadcn.marker` part `link` has no effect. Every link-marker cell passes; the fixture pages hold no link marker, so `culm check` is not pinned by a test (the gap `tap-floor` todo in `exact-marker.spec.ts` names it).
- **input aria-invalid, dark, focus-visible.** The dark-after-state gap again: `dark:aria-invalid:ring-destructive/40` is the focus ring in dark, and a `dark` layer is written after the `focus` layer, so it would show at rest. The ring stays the light `destructive/20`. Measured 7653 (1280), 4977 (834) and 2313 (390) px over, both with the outline removed.
- **field-font-floor.** A core field's control has `font-size: max(16px, 1em)` and a node's `size` goes on the label, not the control. shadcn's input is `text-base md:text-sm`: 14 px from 768 px. Nothing differs on an empty control, so every `shadcn.input` rest cell passes; the control's own parts and text do. Measured on a number input, light: hover 44 and focus-visible 44 at 1280 and 834 px (the spin buttons scale with the font), 0 at 390 px; on the placeholder composition ("Email"): light 306 at 1280 and 834, dark 308, 0 and 248 at 390 px.
- **placeholder-colour.** A node has no `::placeholder` decl, so the placeholder draws in the browser's colour where shadcn has `placeholder:text-muted-foreground`. In light Chrome's is within the noise floor of `muted-foreground` (the "Email" composition is 0 over at 390 px); in dark it is not (248 px over at 390 px). An empty date input draws "mm/dd/yyyy" in the same pseudo-element colour in shadcn and in the control's own colour here: the date composition is over the gate in every cell, 919 (light rest) and 922 (dark rest) at 1280 and 834 px, 571 and 644 at 390 px.
- **color-scheme.** `.s-scheme-dark` sets `color-scheme: dark`, so the UA's own parts (the number spin buttons) are drawn dark; shadcn's page keeps them light. Measured on a number input, dark hover and focus-visible: 270 px over at 1280, 834 and 390 px.
- **disabled-attribute.** Core has no `disabled` prop on a field, so the `disabled` setting of `shadcn.input` draws shadcn's 50% opacity and nothing else: the control stays editable and focusable, and shadcn's `pointer-events-none` and `cursor-not-allowed` are not drawn. The disabled composition is exact at rest (6 of 6 cells). Culm's contrast check counts the opacity: a disabled label is 3.3:1 on a white page, under the 4.5:1 body-text floor, and `culm check` reports it. The tick controls have the same gap: `shadcn.checkbox`'s `disabled` setting draws the 50% opacity on the row and the box stays clickable and focusable.
- **textarea-rows.** shadcn's textarea is `field-sizing-content min-h-16`: an empty one is 64 px and it grows with its text. Core writes `rows="3"` on a field's textarea and has no `field-sizing` decl, so the control is as tall as three lines of its own plus its padding, at least the node's `minHeight` 64: 90 px at the kit's 24 px line (`shadcn.textarea`, `shadcn.field` message, the `textarea` look of `shadcn.input-group`; measured in Chrome), and it scrolls past that. Sized by `minHeight`, never `height` (a `height` goes to the label without `centreMaxWidth` and the control spills out of it: Fix round 1). As rendered every cell of the textarea is over the gate (the clips differ in size, so every pixel counts); with the test page pinning `height: 64px` on the Culm textarea every cell is exact, so the rows are the whole difference. The textarea gate pages carry that pin (`exact-textarea.spec.ts`, `exact-input-group-blocks.spec.ts`).
- **textarea gaps shared with input.** dark-after-state: aria-invalid dark focus-visible is 7821 (1280), 5145 (834) and 2481 (390) px over with the browser outline removed in both pages (the dark rest and hover cells carry 9 px). field-font-floor and placeholder-colour: the "Message" composition is over the gate at 1280 and 834 px in both schemes and in dark at 390 px (471 to 482), and exact in light at 390 px. outline-none, as rendered: 7785, 5109 and 2440 px over at 1280, 834 and 390 px, light and dark. disabled-attribute: as for the input.
- **select-chevron.** A node has no `appearance` decl and a field draws no icon, so `shadcn.native-select` keeps the browser's arrow where shadcn has `appearance-none` and a 16 px lucide `chevron-down` at `right-3.5`, `text-muted-foreground opacity-50`. Measured as rendered (arrow kept, chevron kept, outline removed), pixels over: rest 70 (light and dark) at every width. With the chevron hidden on the reference and `appearance: none` injected on Culm's page, every rest cell is exact. The control still pads 36 px on the right for the chevron (`pr-9`), so the browser arrow sits left of where shadcn's chevron is.
- **native-select dark hover.** `dark:hover:bg-input/50` over `dark:bg-input/30`: the dark-after-state gap on a fill. The dark hover fill stays `input/30`. Measured on every composition with a fill (default, `sm`, aria-invalid): 44304 (1280), 28248 (834) and 12264 (390) px over for the default, 39376, 25104 and 10896 for `sm`, 41793, 26629 and 11533 for aria-invalid. The aria-invalid dark focus ring is the same gap as the input's: 7653, 4977 and 2313 px over. Disabled has no hover (`pointer-events-none`) and is exact.
- **native-select text.** The selected text (the "Choose one" composition) is over the gate in every cell, 757 px at every width in light and 752 in dark (753 on focus): shadcn's select is `text-sm` (14 px) at every width, a core control is at least 16 px (field-font-floor). The outline-none and disabled-attribute numbers are the input's: 7682, 5006 and 2342 px over as rendered.
- **centre-sizing.** Core moves a field's `height`, `minHeight` and `padding` from the label to the control only under `site.centreMaxWidth` (every `culm init` site has it; `emptySite` and a surface whose site lacks it do not). Without it the node's `minHeight` and padding size the `<label>` and the control keeps core's own 44 px minimum height and `.6em .8em` padding, so a field is not shadcn's 36 px and its padding is the label's. Nothing overlaps: every kit text control is sized by `minHeight`, which only makes the label at least that tall and lets it grow to hold the 44 px control, where a `height` on the label (the first 7a build) left the control spilling out of it into the next field (probed in Chrome: labels 36, 36 and 64 px holding 44 px controls). `__browser__/no-centre.spec.ts` builds a form of every kit text control on a site without `centreMaxWidth` and asserts each control sits inside its label and no field overlaps the next (it fails with `height` on the input). Measured on `shadcn.field` text, the control against shadcn's input, rest: 69540 px over at 1280, 44118 at 834 and 18810 at 390 (the first build's figures, a 44 px control against 36), the same in light and dark. The gate pages set `centreMaxWidth`; the guides say "sized on a site with centreMaxWidth".
- **field-label-gap.** A core field draws its label and its control with a fixed 4 px between them (the field kind's own CSS, no `gap` decl); shadcn's Field is `flex-col gap-3`, 12 px. As rendered, the whole field (label and control) is over the gate in every cell: 99520 px (1280), 63840 (834) and 28320 (390), the same in light and dark; the field is 8 px shorter, so every element below it moves up. The control alone is exact (0 px over: the clip is the control). Closing it would need a `gap` decl on a field, or the label as a separate node, which would no longer be the `<label>` a screen reader ties to the control. The form look `with-error` has it: its column of a field and its error is compared with the reference's label gap set to 4 px, and is exact (the error's 12 px below the control is shadcn's).
- **field-parts (built; not a gap).** FieldSet, FieldLegend, FieldGroup, FieldDescription, FieldError, FieldSeparator, FieldContent, FieldTitle and the three Field orientations are `shadcn.field-text`, `shadcn.field-separator` and `shadcn.field-layout`, and every one of them is exact in every cell except the responsive Field in a narrow group (gap container-query): see the `field-parts.html` and `field-orientations.html` references above. Two things are not like shadcn and are not pixels: core has no `<fieldset>` or `<legend>` element (a FieldSet is a `column` and a legend a `text` paragraph, so a screen reader hears paragraphs and no group name) and no `role="alert"` on a text node (a FieldError is a paragraph, not a live region). The FieldSet's legend is no flex item in shadcn, so its 24 px gap does not follow it: the legend's bottom margin is 12 - 24 = -12 and the description under it -6 (the `[[data-variant=legend]+&]:-mt-1.5`), which measures exact. Tailwind's `text-sm` brings its own 20 px line height, so the label legend, FieldError and a separator's words are 14 px over 20 and not over the page's 1.5 (21 px: 1 px taller, every cell over). A FieldError list's bullet is the browser's own disc in shadcn (`list-disc`) and core's list marker is a scaled `::before` glyph, 54 px over, so the look draws it as a 5 px circle in a row beside the words, measured exact (4 px: 42 px over).
- **group-focus.** shadcn rings the group, not the input, when its input has focus: `has-[[data-slot=input-group-control]:focus-visible]:border-ring ring-[3px] ring-ring/50`. A node cannot style a parent by its child's focus (no `:has`), so the group does not change; the input draws nothing either (`focus-visible:ring-0`). Measured by `exact-input-group.spec.ts` ("with the input focused"), which focuses the input and clips the group, because the gate focuses the element it clips: light 10168 px over at 1280 px, 6600 at 834 and 3048 at 390; dark 10164, 6596 and 3044.
- **has-child-layout.** shadcn's input pads by its siblings (`has-[>[data-align=inline-start]]:[&>input]:pl-2`, `pr-2` at the end) and the button takes a negative margin (`has-[>button]:mr-[-0.45rem]`). Core has no style that follows a child, so each look sets the padding (8 px next to an addon, 12 px otherwise) and the button's margin (4.8 px, the sum of `pr-3` and `-0.45rem`) itself: removing the addon or the button leaves the input's padding as it was. Not measured separately: the looks are exact in light.
- **textarea-resize.** shadcn's InputGroupTextarea is `resize-none`; a node has no `resize` decl, so the browser draws its resize grip in the corner of a core textarea. Measured on the `textarea` look of `shadcn.input-group`: 10 px over in light (the gate's limit, so the cell passes) and 18 in dark at every width. With `resize: none` injected on Culm's page every cell is exact. Closest form: the exact box and the grip. Core change: a `resize` decl (`none`, `vertical`) on a field.
- **addon-focus.** shadcn's InputGroupAddon focuses the group's input on a click (`cursor-text` and an `onClick`). A native `<label>` wrap would do it without script, but core's field kind draws its label as a column above the control (no layout key reaches a field) with its padding moved to the control, so the addon text cannot be the input's own `<label>` and sit beside it. A click on the addon text does nothing; a click on the input focuses it. Not measured by pixels. Closest form: the addon beside the input, as in `start`. Core change: a field whose label sits beside or inside its control (a `direction` on a field), or a click that focuses another node without a state.
- **input-group-submit.** The `end` look's button is a `<button type="submit">` because core makes every link-less button in a form a submit; shadcn's InputGroupButton is `type="button"`. Clicking "Search" posts the form. Kept script-free by ruling. A `state` with a click trigger gives `type="button"`, measured, at the cost of a script and probably of the surface tier: the owner chooses. Core change: a way to write `type="button"` on a button in a form.
- **select-optgroup.** shadcn's NativeSelectOptGroup is an `<optgroup label>`. Core's select options are a flat `props.options` list of `{ value, label }` and its compiler writes no `<optgroup>` (no source in core mentions it), so a grouped list cannot be drawn: the options of every group are one list. Closest form: a flat list with the group name in each label. Core change: an `optgroup` (a `group` key on an option).
- **animate-pulse.** Core has no keyframes, `animation`, `opacity` animation or any way to pulse, so `shadcn.skeleton` is drawn still, at opacity 1 (its `pulse` kinds are `ping` and `beat`, which are a ring and a heartbeat on a node, not an opacity fade). Measured at 1000 ms into the cycle (`pause: 1000`, the reference at opacity 0.5), pixels over the noise floor, the same at 1280, 834 and 390 px: line 3944 (light) and 3960 (dark), circle 1797 and 1845, card 31081 and 31112. The first frame (`pause: 0`) is exact in every cell of all three looks, so shape, size and colour are right and only the motion is missing.
- **animate-spin.** Core has no keyframes, so `shadcn.spinner` is drawn still, at 0 degrees (a full turn per second, linear, in shadcn). Measured at 250 ms into the cycle (`pause: 250`, the reference a quarter turn on), pixels over the noise floor, the same at 1280, 834 and 390 px: default 86 (light and dark), muted 80 (light) and 82 (dark). The first frame (`pause: 0`) is within the gate in every cell: 5 to 6 pixels over (the butt caps above). The clip is 16 x 16 px, so a quarter turn moves only about 80 pixels: the count is small because the glyph is small, not because the gap is.
- **page-css-ceiling.** Core refuses a page whose css is over 16,000 bytes (`RESOURCE_LIMIT_EXCEEDED`). Not a pixel gap: the cards are exact. The kit's folder-site page with two cards (`shadcn.card` with-card-action and with-action) and the small button, plus the kit's other blocks, is 18,521 bytes, 2,521 over (Task 8a: the table rebuild took it from 17,939 to 18,521; 17,991 before the progress `default` look, which has no label row; Fix round 1: 18,143 before the controls took a minimum height and a clear fill; Task 7a: it was 16,990 until the field form moved to the controls page, `fixture.ts` `controlsChildren`, which lowered it to 16,688, and the contact form's three fields took the input's full control style, 1,455 bytes more; a card, the dialog, the contact form and 15 buttons on one page is 16,538 bytes, 538 over, and one page holding every block is 22,703 bytes, 6,703 over (Task 8b: the typography's table look added 533 to 22,703; Round 0: the item's hidden header and footer and the item group took it from 21,975 to 22,170; Task 8a: the progress rebuild took it from 17,289 to 17,483, the aspect ratio with a picture to 17,895, the avatar's fallback with a badge and the avatar group to 19,210, the table rebuild to 19,703, the empty state to 20,742, the item to 21,975; Task 7b: the checkbox and the radio group on the tick style lowered it from 16,061 to 15,955, the switch added no byte, and the three Field blocks, 1,334 B with the button of the horizontal and responsive Field, took it over again; the input group is about 1,400 of it), both pinned over in `weight.spec.ts`, each with its own todo; Task 6: it was 16,933 until the extra badges and the default alert moved to the display page, which lowers the page; `shadcn.alert` and `shadcn.badge` in palette colours add back what it saved); it does not build. The shadcn palette adds about 90 to 100 bytes per colour used (once in each of the light, dark and auto-scheme blocks), and a card uses four colours and a two-layer shadow. Closest form: the default fixture page (`kitSite()`) holds one card and no small button. Trims measured and kept out: `line-height` rounded to 4 places saved 84 bytes, and dropping the card's own `color` (it would inherit the page ink, equal to `foreground` in all five bases) saved 151 more; the page still needs 1,991, and the second would tie card text to the site's ink. The size is pinned by `weight.spec.ts` with a `test.todo('gap page-css-ceiling ...')`; the stable plan lists a higher ceiling or rule dedupe across instances under "Core next steps".
- **native-appearance.** Core's field draws a checkbox or radio as the native `<input>`, sized `1.25em` with `accent-color` (`compile/stylesRules.js` `field-check`), and a tick field's control takes only the `input` decl (`compile/styles.js`: `ctlKeys = ['input']` when ticked), whose `bg`, `border` and `radius` the browser ignores on a native box. There is no `appearance` decl, so the browser paints the box, its edge (`#767676`, not `input`), its corners (not `rounded-[4px]`) and its check mark (thicker than lucide's `check` at `size-3.5`); `shadow-xs` and the focus ring cannot reach the input (the wrapper takes them, around the whole row); and a field is a leaf, so there is no child to draw the indicator in. Measured on `shadcn.checkbox` (`exact-checkbox.spec.ts`): all six compositions are over the gate in every cell, 76 to 460 px over (the figures are in the `checkbox.html` entry above). The box is also tied to its label's font: it is `1.25em` of the row, so 16 px (`size-4`) is a 12.8 px font on the row and on the words beside it (shadcn's FieldLabel is `text-sm`, 14 px), and the gap between the box and its words is core's `.6em` (7.7 px), where shadcn's Field has `gap-3`, 12 px; a field takes no `gap` decl. The radio group and the switch have the same gap. The radio group (`exact-radio-group.spec.ts`) has it on every cell too, 89 to 412 px over, and fixes the gap between its options at 6 px (a field takes no `gap`) where shadcn's RadioGroup is `grid gap-3`, 12 px. The switch (`exact-switch.spec.ts`) has it as a different widget: a native checkbox cannot be drawn as a 32 x 18.4 px track with a 16 px thumb, so `shadcn.switch` is 16 x 16 px with no `sm` size, and all of its cells are 972 to 1,408 px over by clip size alone.
- **checked-attribute.** Core's field has no `checked` or default-checked prop, so no block setting can draw a checkbox, radio or switch that starts checked; the checked compositions (`exact-checkbox.spec.ts`) add the `checked` attribute to the compiled Culm page, a test-only change. The radio group has it too: no prop chooses an option, so its checked compositions add `checked` to the first radio of the compiled page.
- **range-input.** Core's field takes no `range` input type (`input` is one of text, email, password, search, number, date, select, checkbox and radio in `document/kinds.js`: validation answers "Its input is not one of the choices" for `range`, measured on beta.9 with `validateSite`), so a block cannot draw a slider. The nearest field is a number input with `min`, `max` and `step`, which is a typed box with spinner arrows and no track or thumb: not a slider, so the kit ships no `shadcn.slider` rather than one that looks nothing like shadcn's. shadcn's Slider is a 6 px track (`bg-muted`), a `bg-primary` range and a 16 px `border-primary bg-white` thumb with a `ring-ring/50` hover and focus ring (`slider.html`, which pins the reference; `slider.spec.ts` pins that core refuses `range`). Fixed by an input type `range` on the field, with `min`, `max`, `step`, a value and `accent-color`, and a way to style its track and thumb (pseudo-elements: no decl reaches them).
- **container-query.** shadcn's responsive Field is `flex-col @md/field-group:flex-row ...` in a `@container/field-group` FieldGroup: it is a column until its group is 448 px wide, then a row. Core has no author container query (`container-type: inline-size` is written only to measure a fitted line, `compile/styles.js`) and its only conditional layers are the viewport's `tablet` and `phone` (a `max-width: 600px` media rule), so `shadcn.field-layout` responsive is a row from 601 px and a column on a phone. That is the same layout as shadcn's when the group is the full page width, at 1280 (a row), 834 (a row) and 390 px (a column), all 0 px over. It differs in a group narrower than 448 px on a page wider than a phone (a column in shadcn, a row here: the group at 400 px is 44,084 px over at 1280 and 834 px, `exact-field-parts.spec.ts`), and for a page 496 to 600 px wide, where the group is 448 px or more and shadcn has a row and the phone layer a column. Fixed by a container-query condition on a layer (a width of the parent, not the viewport) or a `container` decl on a column and a `container` condition on a child's layers.
- **empty-md-breakpoint.** shadcn's Empty is `p-6` (24 px) and `md:p-12` (48 px) from 768 px (Tailwind's `md`). Core's only width layers are `tablet` (`max-width: 1024px`) and `phone` (`max-width: 600px`, `compile/styles.ts`), so a padding can change at 600 or at 1024 px and not at 768: `shadcn.empty` is 24 px to 600 px and 48 px above, which matches at the gate's widths (1280 and 834 px: 48, 390 px: 24; 0 px over in all cells) and differs from 601 to 767 px. Ruled out from core source (`compile/styles.ts` layers): the padding on the `tablet` layer (changes at 1024 px, wrong at 834 px), two copies of the block shown by layer (a layer reaches 1024 px or 600 px, never 768 px) and a percentage or a step for the padding (core has no `clamp` or `calc`). Measured at 700 px (`exact-empty.spec.ts`): the padding is 24 px in shadcn and 48 px here on every side, so the Culm empty is 48 px taller (the test reads both from the browser; the gate shoots only 1280, 834 and 390 px). Needs a breakpoint layer between `phone` and `tablet`, or a custom width for a layer (stable plan, "Core next steps").
- **item-link-focus.** shadcn's link form is the Item itself as an `a` (`asChild`): `[a]:hover:bg-accent/50` on hover and `focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50` on focus. Core's containers take no link (only `button`, `image`, `icon` and a text run do; a button is a leaf with no children, and the image's `a` takes no part in layout), so the plain item is not a link. Designs tried (read from `document/kinds.ts`, `style/decl.ts`, `compile/stylesRules.ts`, and measured): (1) a transparent `button` laid over the whole item (inset -1 px, so it is the border box) with the hover fill on the link itself: the fill is painted over the text, 6,307 px over at 1280 px (4,087 at 390 px) hovered; (2) the same link under the content: not possible, a node has no `pointer-events` decl, so the content would take the hover at the middle of the item; (3) the hover fill on the item itself (`hover` is a layer every kind has) and the link transparent above it: the pointer over the link is over the item, so the fill shows under the text: 0 px over hovered and at rest in all 12 cells. That is the shipped design (`linked`: the link is shown, the item takes `hover.bg` `accent-50`). Its focus ring is on the link (`focus` is `:focus-visible` of the node itself, and a container is never focused): `border-ring` and the 3 px `ring-ring/50` drawn over the item's own 1 px border, whose antialiased corners are painted twice: 58 px over in light and 52 in dark at 1280, 834 and 390 px alike (the gate allows 10). Not closed by painting the border on the link only (the item's border would then differ at rest, and the `variant` setting and the link would both write it). Pinned in `exact-item.spec.ts` with `test.todo('gap item-link-focus ...')`. Needs a `link` prop on the container kinds (then the item is the `a` and the ring is its own), or an inset shadow layer. With the link on, the action is hidden in the same block (the link covers it).
