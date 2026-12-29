// Every look at rest against shadcn's live page (Rhea, read 2026-12-28, each preview scrolled into view): where the parts of a card stand, from the card's own top left, as [x, y, width, height].
// Boxes, not pixels; New York and Nova follow from their own tokens. A title's width is not compared (the fonts differ by a few px).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { openPage, retryUntil, serveDir } from '@culmjs/ui-base'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
import { SETTLE } from './settle.ts'

type Box = [number, number, number, number]
const LIVE: Record<string, { card: Box; title: Box; empty?: Box; desc?: Box; action?: Box; footer?: Box }> = {
  'demo': {card: [0,0,384,560],title: [20,20,308,24],empty: [124,251,136,28],desc: [48,287,288,46],action: [332,20,32,32],footer: [0,438,384,102]},
  'anchoring': {card: [0,0,384,560],title: [20,20,306,24],empty: [83,287,217,28],desc: [48,323,288,46],action: [332,20,32,32],footer: [0,508,384,32]},
  'group-chat': {card: [0,0,384,560],title: [20,20,308,24],action: [332,20,32,32],footer: [0,463,384,77]},
  'previous-context': {card: [0,0,384,560],title: [20,20,308,24],action: [332,20,32,32],footer: [0,438,384,102]},
  'streaming': {card: [0,0,384,560],title: [20,20,308,24],empty: [125,261,134,28],desc: [48,297,288,46],action: [332,20,32,32],footer: [0,438,384,102]},
  'opening-position': {card: [0,0,384,560],title: [20,20,344,24],footer: [0,487,384,53]},
  'load-history': {card: [0,0,384,560],title: [20,20,308,24],action: [332,20,32,32],footer: [0,463,384,77]},
  'animation': {card: [0,0,384,560],title: [20,20,306,24],empty: [123,286,138,28],desc: [48,322,288,46],action: [332,20,32,32],footer: [0,487,384,53]},
  'commands': {card: [0,0,384,560],title: [20,20,251,24],action: [275,20,89,32]},
  'visibility': {card: [0,0,384,560],title: [20,20,344,24]},
  'scrollable': {card: [0,0,384,560],title: [20,20,344,24],footer: [0,499,384,41]},
}

test('every look at rest stands as on shadcn’s live page', { timeout: 120_000 }, async () => {
  const site = await blocksSite(Object.keys(LIVE).map((look) => ({ block: 'shadcn.message-scroller', id: look.replace('-', ''), look })), { css: false, appScripts: 48_000 })
  await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn/rhea'], out: 'dist', limits: { css: false, appScripts: 48_000 } }))
  execFileSync('node', [CULM, 'build'], { cwd: site, stdio: 'pipe' })
  const server = await serveDir(join(site, 'dist'))
  const page = await openPage(`http://127.0.0.1:${server.port}/`, 1280, 900)
  try {
    await retryUntil(async () => assert.ok(await page.eval(`document.querySelector('[id$="-scrollable.body"]')?.getAttribute('role') === 'log'`)), Date.now() + 10_000, 50)
    await page.eval(SETTLE)
    const off: string[] = []
    for (const [look, want] of Object.entries(LIVE)) {
      const got = await page.eval<Record<string, Box>>(`(()=>{const $=s=>document.querySelector('[id$="-${look.replace('-', '')}.'+s+'"]'),o=$('card').getBoundingClientRect(),rel=e=>{if(!e)return;const r=e.getBoundingClientRect();return[r.x-o.x,r.y-o.y,r.width,r.height].map(Math.round)};const act=[$('reload'),$('jump')].find(Boolean);return{card:rel($('card')),title:rel($('title')),empty:rel($('emptyt')),desc:rel($('emptyd')),action:rel(act),footer:rel($('foot')??$('compose'))}})()`)
      for (const [part, box] of Object.entries(want)) {
        // the composer is the footer's inside: compare where it starts and how tall it is
        const skip = part === 'footer' && box[3] === 102 ? [0, 2] : part === 'title' || part === 'empty' ? [2] : []
        const bad = box.some((n, i) => !skip.includes(i) && !(part === 'empty' && i === 0) && Math.abs(n - (got[part]?.[i] ?? NaN)) > 3)
        if (bad) off.push(`${look} ${part}: ${got[part]} for ${box}`)
      }
    }
    assert.deepEqual(off, [])
  } finally {
    await page.close()
    await server.close()
    await removeSite(site)
  }
})
