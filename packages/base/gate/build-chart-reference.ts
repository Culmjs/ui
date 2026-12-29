// The reference pages of the shadcn charts (new-york-v4/charts/*.tsx): the demo cards exactly as ui.shadcn.com drew them (React + recharts, read in a browser, `reference/charts/live-capture.json`), in the kit's neutral theme with the site's chart colours. recharts is not installed and never run: a page is the captured card, wrapped so the gate can load it at its three widths.
// A cartesian chart re-lays out with its width, so the page holds both captured cards (a 448 px and a 342 px one) and shows the one that fits: the column is 448 px wide at most and the viewport less 48 px of page padding.
// Usage: node --import tsx gate/build-chart-reference.ts [interactive | previews]
import { readFileSync, writeFileSync } from 'node:fs'
import { buildReference } from './build-reference.ts'

const here = new URL('./reference/', import.meta.url)
const capture = JSON.parse(readFileSync(new URL('charts/live-capture.json', here), 'utf8')) as { charts: Record<string, { card: string }> }
const theme = readFileSync(new URL('shadcn/theme.css', here), 'utf8')

/** The site's chart colours as read live (the same in light and dark). Appended after shadcn's neutral theme, whose chart-1..5 are greys (the kit's neutral Look takes these colours too). */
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

export function chartPage(name: string, from = capture): string {
  const wide = decode(from.charts[`${name}-448`].card)
  const phone = decode(from.charts[`${name}-342`].card)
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

/** The `chart` component page's previews (docs/components/base/chart): the chart box itself, no card (charts/page-capture.json). `rtl`'s box is under `dir="rtl"`. */
const previews = JSON.parse(readFileSync(new URL('charts/page-capture.json', here), 'utf8')) as typeof capture
export const PAGE_LOOKS = ['default', 'grid', 'axis', 'tooltip', 'legend', 'rtl']
const writePreviews = async () => { for (const look of PAGE_LOOKS) writeFileSync(new URL(`shadcn/chart-page-${look}.html`, here), await buildReference(chartPage(look, previews).replace(/^<!--.*-->/, `<!-- chart page, ${look}: ui.shadcn.com/docs/components/base/chart, the preview's chart box as the site drew it at 448 and 342 px (reference/charts/page-capture.json) -->`), theme + '\n' + CHART_COLOURS)) }

/** The interactive bar chart (round 7): the card as wide as the viewport (the site's /view page has no padding), so the page holds the three captured cards (1280, 834 and 390 px) and shows the one the viewport is nearest, `state` being the series chosen. Between the widths a card is shown at the nearest, not re-laid out. */
const interactive = JSON.parse(readFileSync(new URL('charts/interactive-capture.json', here), 'utf8')) as { cards: Record<string, { card: string }> }
export function interactivePage(state: string, name: 'bar' | 'line' | 'pie' | 'area' = 'bar'): string {
  if (name === 'pie') return `<!-- chart-pie-interactive (${state}): shadcn-ui/ui apps/v4/registry/new-york-v4/charts/chart-pie-interactive.tsx as ui.shadcn.com renders it (the card is the same at every width) -->\n<main>\n  <div class="flex flex-col">\n    <div class="w-full">${decode(interactive.cards[`pie-${state}`].card)}</div>\n  </div>\n</main>`
  const key = (w: number) => `${name === 'bar' ? '' : `${name}-`}${name === 'area' ? `${w}-${state}` : `${w}-${state}`}`
  const card = (w: number, hide: string) => (interactive.cards[key(w)] ? `<div class="${hide}">${suffixIds(decode(interactive.cards[key(w)].card), `-${w}`)}</div>` : '')
  return `<!-- chart-${name}-interactive (${state}): shadcn-ui/ui apps/v4/registry/new-york-v4/charts/chart-${name}-interactive.tsx as ui.shadcn.com renders it at 1280, 834 and 390 px (reference/charts/interactive-capture.json, SOURCE.md, Charts). -->
<main>
  <div class="flex flex-col">
    <div class="w-full">
      ${card(390, 'min-[600px]:hidden')}${card(834, `${interactive.cards[key(390)] ? 'max-[599px]:hidden ' : ''}min-[1060px]:hidden`)}${card(1280, 'max-[1059px]:hidden')}
    </div>
  </div>
</main>`
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  if (process.argv[2] === 'previews') { await writePreviews(); process.exit(0) }
  const only = process.argv[2] === 'interactive' // the other pages are left as they are (Tailwind's output moves between installs)
  if (!only) for (const name of PILOTS) writeFileSync(new URL(`shadcn/${name}.html`, here), await buildReference(chartPage(name), theme + '\n' + CHART_COLOURS))
  for (const name of ['bar', 'line'] as const) for (const state of ['desktop', 'mobile'] as const) writeFileSync(new URL(`shadcn/chart-${name}-interactive${state === 'mobile' ? '-mobile' : ''}.html`, here), await buildReference(interactivePage(state, name), theme + '\n' + CHART_COLOURS))
  for (const month of ['january', 'february', 'march', 'april', 'may']) writeFileSync(new URL(`shadcn/chart-pie-interactive${month === 'january' ? '' : `-${month}`}.html`, here), await buildReference(interactivePage(month, 'pie'), theme + '\n' + CHART_COLOURS))
  for (const r of ['r90', 'r30', 'r7']) writeFileSync(new URL(`shadcn/chart-area-interactive${r === 'r90' ? '' : `-${r}`}.html`, here), await buildReference(interactivePage(r, 'area'), theme + '\n' + CHART_COLOURS))
  await writePreviews()
  console.log(`wrote ${only ? 0 : PILOTS.length} + 12 pages`)
}
