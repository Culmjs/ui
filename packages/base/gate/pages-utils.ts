// The page recipes of shadcn.scroll-fade and shadcn.shimmer: the docs' own examples (no cn-* name in them, so one markup for every style).
// The utilities' css is reference/shadcn/attachment-utilities.css (shadcn's tailwind.css, verbatim).
import type { PageEntry } from './build-style-reference.ts'

const CHIPS = ['Design', 'Engineering', 'Marketing', 'Product', 'Research', 'Sales', 'Support', 'Operations', 'Finance', 'Legal', 'People', 'Security']
// rounded-2xl is 18 px on shadcn.com; the New York theme of these pages has no --radius-2xl (Tailwind's own would draw 16)
const box = (inner: string) => `<div class="mx-auto w-full max-w-xs overflow-hidden rounded-[18px] border">${inner}</div>`

export const scrollFade: PageEntry = {
  from: "shadcn-ui/ui apps/v4/examples: scroll-fade-demo.tsx and scroll-fade-horizontal.tsx, the classes read from the live page (https://ui.shadcn.com/docs/utils/scroll-fade, 2026-12-29).",
  note: 'Children of the column: 1 the demo (a 288 px list, at its start); 2 the horizontal one.',
  css: 'attachment-utilities.css',
  page: (_of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <div class="w-80">${box(`<div class="h-72 scroll-fade scrollbar-none overflow-y-auto"><div class="flex flex-col gap-1.5 p-1.5">${Array.from({ length: 12 }, (_, i) => `<div class="rounded-lg bg-muted px-3 py-2.5 text-sm">Item ${i + 1}</div>`).join('')}</div></div>`)}</div>
    <div class="w-80">${box(`<div class="scroll-fade-x scrollbar-none overflow-x-auto"><div class="flex w-max gap-1.5 p-1.5">${CHIPS.map((c) => `<div class="shrink-0 rounded-lg bg-muted px-3 py-2.5 text-sm">${c}</div>`).join('')}</div></div>`)}</div>
  </div>
</main>
`,
}

export const shimmer: PageEntry = {
  from: "shadcn-ui/ui apps/v4/examples: shimmer-demo.tsx, the classes read from the live page (https://ui.shadcn.com/docs/utils/shimmer, 2026-12-29).",
  note: 'One child: the demo line, its sweep held at a quarter of the way (animation paused 500 ms in), so that the picture is the same each time.',
  css: 'attachment-utilities.css',
  page: (_of, head) => `${head}
<main>
  <div class="flex flex-col items-start gap-4 p-6">
    <p class="shimmer text-sm text-muted-foreground" style="animation-delay:-500ms;animation-play-state:paused">Generating response…</p>
  </div>
</main>
`,
}
