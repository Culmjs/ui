import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Classes } from './build-style-reference.ts'

// A page of a style made from the New York page of the same name: the markup, the text and the order of the cells are the New York page's, and the class string of
// every part with a `data-slot` is read from the style's component instead. A part's New York class string is `cn(<its source's classes>, <what the example passes>)`:
// what the example passes (w-full, w-64, a margin) is what the page has and the New York source does not, and the style's page gets the same addition, merged as cn() does.
const NY_DIR = join(dirname(fileURLToPath(import.meta.url)), 'reference/shadcn')

/** The slots whose classes depend on a cva: the cva's name, and the data attributes that pick its groups. */
const CVA: Record<string, [name: string, groups: string[]]> = {
  attachment: ['attachmentVariants', ['size', 'orientation']],
  'attachment-media': ['attachmentMediaVariants', ['variant']],
  bubble: ['bubbleVariants', ['variant']],
  'bubble-reactions': ['bubbleReactionsVariants', ['side', 'align']],
  item: ['itemVariants', ['variant', 'size']],
  'item-media': ['itemMediaVariants', ['variant']],
}
export type Restyle = {
  /** the components whose sources hold the page's parts, searched in this order */
  uses: string[]
  /** the variant and size of each `data-slot="button"` on the page, in order */
  buttons?: [string, string][]
  /** parts the New York source has no data-slot for (the spinner): the page's class string is theirs, and the style's source gives the rest */
  plain?: string[]
}
const tokens = (s: string) => s.split(/\s+/).filter(Boolean)
const TAG = /<([a-zA-Z][\w-]*)((?:\s+[\w:@.-]+(?:="[^"]*")?)*)\s*\/?>/g
const ATTR = /([\w:@.-]+)(?:="([^"]*)")?/g

/** `extras`: told the extra classes of each part (page, slot, extras), so a review can read them. */
export function restyle(page: string, opts: Restyle, of: (c: string) => Classes, nyOf: (c: string) => Classes, extras: (slot: string, tokens: string[]) => void = () => {}): string {
  const html = readFileSync(join(NY_DIR, `${page}.html`), 'utf8')
  const comment = /^<!--[\s\S]*?-->\n/.exec(html)![0]
  const buttons = [...(opts.buttons ?? [])]
  const classOf = (src: (c: string) => Classes, slot: string, attrs: Record<string, string>, button?: [string, string]): string => {
    if (slot === 'button') return src('button').variant(button![0], button![1])
    // AttachmentAction is a Button (ghost, icon-xs) with the attachment's own class on top
    if (slot === 'attachment-action') return src('button').merge(src('button').variant('ghost', 'icon-xs'), src('attachment').slot(slot))
    for (const comp of opts.uses) {
      const c = src(comp)
      try {
        const cva = CVA[slot]
        return cva ? c.cva(cva[0], Object.fromEntries(cva[1].map((g) => [g, attrs[`data-${g}`]]))) : c.slot(slot)
      } catch (e) {
        if (!String((e as Error).message).includes('no part with data-slot') && !String((e as Error).message).includes('no cva named')) throw e
      }
    }
    throw new Error(`restyle ${page}: no component of ${opts.uses.join(', ')} has the part "${slot}"`)
  }
  const body = html.slice(comment.length).replace(TAG, (tag, name: string, raw: string) => {
    const attrs: Record<string, string> = {}
    for (const m of raw.matchAll(ATTR)) attrs[m[1]] = m[2] ?? ''
    const slot = attrs['data-slot']
    if (slot === undefined || attrs.class === undefined) return tag
    const button = slot === 'button' ? buttons.shift() : undefined
    if (slot === 'button' && !button) throw new Error(`restyle ${page}: more buttons than the page lists`)
    const ny = new Set(tokens(opts.plain?.includes(slot) ? attrs.class : classOf(nyOf, slot, attrs, button)))
    const extra = tokens(attrs.class).filter((t) => !ny.has(t))
    extras(slot, extra)
    const made = of('button').merge(classOf(of, slot, attrs, button), extra.join(' '))
    return tag.replace(/ class="[^"]*"/, ` class="${made}"`)
  })
  if (buttons.length) throw new Error(`restyle ${page}: ${buttons.length} buttons listed and not on the page`)
  return body
}
