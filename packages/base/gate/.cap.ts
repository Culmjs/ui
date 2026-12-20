import { openPage } from '../src/index.ts'
import { writeFileSync } from 'node:fs'
const OUT = '/private/tmp/claude-501/s/226711410322/scratchpad/ai2/cap'
import { mkdirSync } from 'node:fs'
mkdirSync(OUT, { recursive: true })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
for (const name of ['context', 'inline-citation', 'model-selector', 'test-results', 'subagent', 'prompt-input', 'chat', 'message']) {
  try {
    const p = await openPage(`https://ui.shadcn.com/docs/ai-elements/radix/${name}`, 1280, 1000)
    await sleep(6000)
    const base = await p.eval<string>(`JSON.stringify([...document.querySelectorAll('[data-slot="preview"]')].map((e) => e.innerHTML))`)
    writeFileSync(`${OUT}/${name}.json`, base)
    // a hover on the first button or link of the first preview, and what is open then (portals included)
    const pt = await p.eval<any>(`(() => { const pv = document.querySelector('[data-slot="preview"]'); const t = pv && (pv.querySelector('[data-slot=hover-card-trigger]') || pv.querySelector('button, a')); if (!t) return null; t.scrollIntoView({ block: 'center' }); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
    if (pt && (name === 'context' || name === 'inline-citation')) {
      await sleep(500)
      const pt2 = await p.eval<any>(`(() => { const pv = document.querySelector('[data-slot="preview"]'); const t = pv.querySelector('[data-slot=hover-card-trigger]') || pv.querySelector('button, a'); const b = t.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
      await p.hover(pt2.x, pt2.y)
      await sleep(2000)
      const open = await p.eval<string>(`JSON.stringify({ cards: [...document.querySelectorAll('[data-slot=hover-card-content], [data-radix-popper-content-wrapper]')].map((e) => ({ html: e.outerHTML, rect: e.getBoundingClientRect().toJSON() })), trig: (document.querySelector('[data-slot=hover-card-trigger]') || document.querySelector('[data-slot=preview] button, [data-slot=preview] a')).getBoundingClientRect().toJSON() })`)
      writeFileSync(`${OUT}/${name}-hover.json`, open)
    }
    await p.close()
    console.log('done', name)
  } catch (e) { console.log('ERR', name, String(e).slice(0, 120)) }
}
