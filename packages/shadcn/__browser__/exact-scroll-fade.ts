import type { StyleName } from '../src/styles/index.ts'
import { MODULES } from '../src/islands/generated.ts'
import { nth, popupSuite } from './exact-anchored.ts'

/** the module run on each of its places with that place's settings, as the page's loader does */
const run = (page: string) => {
  const code = MODULES['scroll-fade']!.replace(/export\{(\w+) as default\};?$/, `for (const e of document.querySelectorAll("[data-i=shadcn-scroll-fade]")) $1(e, JSON.parse(e.dataset.iC || "{}"))`)
  return page.replace(/<meta[^>]*Content-Security-Policy[^>]*>/, '').replace('</body>', () => `<script type="module">${code}</script></body>`)
}

// shadcn.scroll-fade against packages/base/gate/reference/shadcn[-<style>]/scroll-fade.html: the list and the row of chips at their start.

export function scrollFadeSuite(style: StyleName) {
  popupSuite(style, {
    block: 'shadcn.scroll-fade',
    page: 'scroll-fade',
    css: 'attachment-utilities.css',
    html: run,
    blocks: [{ look: 'demo' }, { look: 'horizontal' }],
    cells: [{ name: 'vertical', selector: nth(1) }, { name: 'horizontal', selector: nth(2) }],
  })
}
