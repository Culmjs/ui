// Where a frame puts its block: shadcn's preview box (apps/v4/components/component-preview-tabs.tsx: `flex h-72 w-full justify-center p-10`, centred vertically unless align="start" or "end"),
// with each preview's own previewClassName (parity/preview-boxes.json, read from the pinned mdx by parity/build-boxes.mjs). The window is taken as wide, so every sm:, md: and min-[..]: class applies.
// Only the place: the top and bottom room is shadcn's, the side room stays the frame's own (shadcn's p-10 in a 334 px cell would narrow every full-width block), and a frame grows where a fixed height would cut its content.

import { createHash } from 'node:crypto'

export type Tag = { previewClassName?: string; align?: string; type?: string }
export type Box = { height: number; top: number; bottom: number; justify: 'center' | 'flex-start' | 'flex-end'; cap?: number }

const length = (v: string) => (v === 'auto' ? 0 : v.startsWith('[') ? Number.parseFloat(v.slice(1)) * (v.endsWith('rem]') ? 16 : 1) : Number(v) * 4)
const AT: Record<string, number> = { sm: 640, md: 768 }
const CAPS: Record<string, number> = { 'max-w-xs': 320, 'max-w-sm': 384 }

export function boxOf(tag: Tag = {}): Box {
  let h = 288, min = 0, top = 40, bottom = 40, cap: number | undefined
  let align = tag.align ?? 'center'
  const classes = (tag.previewClassName ?? '').split(' ').filter(Boolean).map((c) => {
    const m = /^(?:(sm|md)|min-\[(\d+)px\]):(.+)$/.exec(c)
    return m ? { at: m[1] ? AT[m[1]] : Number(m[2]), c: m[3] } : { at: 0, c }
  }).sort((a, b) => a.at - b.at)
  for (const { c } of classes) {
    let m
    if (/^(theme-blue|bg-surface|dark:bg-background|px-\d+)$/.test(c)) continue // a colour, or side room
    else if ((m = /^h-(auto|\d+(?:\.\d+)?|\[[\d.]+(?:px|rem)\])$/.exec(c))) h = length(m[1])
    else if ((m = /^min-h-(\[[\d.]+(?:px|rem)\])$/.exec(c))) min = length(m[1])
    else if ((m = /^(p|py|pt|pb)-(\d+)$/.exec(c))) {
      if (m[1] !== 'pb') top = length(m[2])
      if (m[1] !== 'pt') bottom = length(m[2])
    } else if (c === 'items-start') align = 'start'
    else if ((m = /^\*:(?:data-\[slot=[\w-]+\]:)?(max-w-\w+)$/.exec(c)) && CAPS[m[1]]) cap = CAPS[m[1]]
    else throw new Error(`previewClassName "${tag.previewClassName}": the frame's box does not know "${c}"`)
  }
  return { height: Math.max(h, min), top, bottom, justify: align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : 'center', ...(cap ? { cap } : {}) }
}

// A capped arrangement is a box, and CSS centres it as shadcn centres its `max-w-*` child. Any other fills the frame's width, so:
// justify-center: what is drawn is moved to the middle of the frame and no box changes width. A flex parent cannot do it: it would shrink every full-width part to its words.
// shortcut: one shift for the whole arrangement (parts of a column keep their common left edge); centre part by part only if a preview shows they differ.
const CENTRE = `(() => {
  const box = document.querySelector('main>div>*')
  const place = () => {
    // a part that needs no move is not touched: position alone changes how Chrome rasters its text
    box.style.position = box.style.left = ''
    const edge = box.getBoundingClientRect()
    let l = Infinity, r = -Infinity
    const add = (q) => { const a = Math.max(q.left, edge.left), b = Math.min(q.right, edge.right); if (q.height && b - a > 1) { l = Math.min(l, a); r = Math.max(r, b) } }
    for (const e of box.querySelectorAll('*')) {
      if (e.closest('[popover],dialog') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      if (e.getBoundingClientRect().width <= 1) continue // words for a screen reader, or a hairline
      const s = getComputedStyle(e)
      if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) || parseFloat(s.borderLeftWidth) || s.boxShadow !== 'none' || /^(img|svg|input|textarea|select|canvas)$/i.test(e.tagName)) add(e.getBoundingClientRect())
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); add(g.getBoundingClientRect()) }
    }
    // never leftwards: a popup frame's left room (parity-site.mts) is where a left tooltip opens
    const dx = l < r ? Math.max(0, Math.round((document.documentElement.clientWidth - l - r) / 2)) : 0
    if (dx) Object.assign(box.style, { position: 'relative', left: dx + 'px' })
  }
  place()
  addEventListener('resize', place)
  new ResizeObserver(place).observe(box)
})()`

/** A built frame's html with its box. */
export function boxed(html: string, b: Box): string {
  const css = `html{overflow-x:clip}main>div[class]{min-height:${b.height}px;padding-top:${b.top}px;padding-bottom:${b.bottom}px;justify-content:${b.justify}}${b.cap ? `main>div[class]>*{align-self:center;width:100%;max-width:${b.cap}px}` : ''}`
  if (!html.includes('</head>') || !html.includes('</body>') || !html.includes('script-src ')) throw new Error('a frame has no head, body or script policy to put its box in')
  // the page's policy allows scripts by hash only
  const hash = createHash('sha256').update(CENTRE).digest('base64')
  if (b.cap) return html.replace('</head>', () => `<style data-box>${css}</style></head>`)
  return html.replace('script-src ', () => `script-src &#39;sha256-${hash}&#39; `).replace('</head>', () => `<style data-box>${css}</style></head>`).replace('</body>', () => `<script data-box>${CENTRE}</script></body>`)
}
