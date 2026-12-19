// The reference pages of the shadcn charts (new-york-v4/charts/*.tsx): the demo cards exactly as ui.shadcn.com drew them (React + recharts, read in a browser, `reference/charts/live-capture.json`), in the kit's neutral theme with the site's chart colours. recharts is not installed and never run: a page is the captured card, wrapped so the gate can load it at its three widths.
// A cartesian chart re-lays out with its width, so the page holds both captured cards (a 448 px and a 342 px one) and shows the one that fits: the column is 448 px wide at most and the viewport less 48 px of page padding.
// Usage: node --import tsx gate/build-chart-reference.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { buildReference } from './build-reference.ts'

const here = new URL('./reference/', import.meta.url)
const capture = JSON.parse(readFileSync(new URL('charts/live-capture.json', here), 'utf8')) as { charts: Record<string, { card: string }> }
const theme = readFileSync(new URL('shadcn/theme.css', here), 'utf8')

/** The site's chart colours as read live (the same in light and dark). Appended after the kit's neutral theme, which has chart-1..5 greys. */
const CHART_COLOURS = ':root,.dark{--chart-1:#8ec5ff;--chart-2:#2b7fff;--chart-3:#155dfc;--chart-4:#1447e6;--chart-5:#193cb8}\n'

/** Every demo in the capture (a name with `-448` and `-342`). */
export const PILOTS = [...new Set(Object.keys(capture.charts).map((k) => k.replace(/-(448|342)$/, '')))]

/** outerHTML writes `&` in a class value as `&amp;` (and `>` as `&gt;`): Tailwind scans the text, so a variant such as `[&_.recharts-layer]:outline-hidden` is only found with the characters the browser reads. */
const decode = (html: string) => html.replace(/class="([^"]*)"/g, (_, v: string) => `class="${v.replaceAll('&amp;', '&').replaceAll('&gt;', '>')}"`)

/** The two cards share a document, and an id (a gradient, a clip) may only be defined once: the wide card's ids and their references get a suffix, or the phone card's, in a `display: none` box, would be the one a `url(#id)` finds. */
const suffixIds = (html: string, sfx: string) => {
  const ids = [...new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))]
  let out = html
  for (const id of ids) out = out.replaceAll(`id="${id}"`, `id="${id}${sfx}"`).replaceAll(`url(#${id})`, `url(#${id}${sfx})`).replaceAll(`href="#${id}"`, `href="#${id}${sfx}"`)
  return out
}

export function chartPage(name: string): string {
  const wide = decode(capture.charts[`${name}-448`].card)
  const phone = decode(capture.charts[`${name}-342`].card)
  const same = wide === phone
  const wideUnique = same ? wide : suffixIds(wide, '-w') // pie, radar and radial: the chart is 250 px square at both widths and the card text does not wrap
  return `<!-- ${name}: shadcn-ui/ui apps/v4/registry/new-york-v4/charts/${name}.tsx as ui.shadcn.com renders it (recharts), captured by reference/charts/live-capture.json (SOURCE.md, Charts); the card is the site's DOM unedited. Chart colours: the site's blue ramp over the kit's neutral theme. -->
<main>
  <div class="flex flex-col gap-4 p-6">
    <div class="w-full max-w-md">
      ${same ? wide : `<div class="min-[496px]:hidden">${phone}</div><div class="max-[495px]:hidden">${wideUnique}</div>`}
    </div>
  </div>
</main>`
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  for (const name of PILOTS) writeFileSync(new URL(`shadcn/${name}.html`, here), await buildReference(chartPage(name), theme + '\n' + CHART_COLOURS))
  console.log(`wrote ${PILOTS.length} pages`)
}
