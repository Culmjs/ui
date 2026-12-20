// Review I2: with `prefers-reduced-motion: reduce` EVERY chart shows everything at once: nothing that is displayed and says something (a text, a labelled drawing) has an opacity of 0 (the radial-label words did: their base style was 0 and only the motion showed them; the growing layers of a pie hold no words and are 0 by design; the Select's transparent button laid over its drawn face is 0 too), and no animation runs. All 70 blocks, as inserted.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'
import { chartPage } from './exact-chart.ts'

const BLOCKS = (ui.blocks ?? []).filter((b) => b.id.startsWith('shadcn.chart-')).map((b) => b.id)
const PROBE = `(() => { const out = []; for (const e of document.querySelectorAll('main *')) { const cs = getComputedStyle(e); if (cs.display === 'none') continue; let o = 1; for (let p = e; p && p.tagName !== 'MAIN'; p = p.parentElement) o *= Number(getComputedStyle(p).opacity); const r = e.getBoundingClientRect(); const words = (e.textContent || '').trim() !== '' || (e.tagName === 'svg' && !!e.getAttribute('aria-label')); /* the layers a motion grows or wipes (a pie's wedges, a cover) hold no words and are 0 at rest by design: what must not be 0 is a thing that says something */ if (o < 0.01 && r.width > 0 && words && e.tagName !== 'BUTTON' && !e.closest('button') && !e.matches('[aria-hidden=true] *')) out.push(e.tagName + ' ' + (e.getAttribute('class') || '') + ' ' + (e.textContent || '').slice(0, 20)); } const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().progress < 1).length; return JSON.stringify({ invisible: out.slice(0, 5), running: run }) })()`
test(`reduced motion: ${BLOCKS.length} charts show everything at once`, { timeout: 900_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-rm-all-'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    const bad: string[] = []
    for (const block of BLOCKS) {
      writeFileSync(join(dir, 'p.html'), chartPage(block, 'default'))
      await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
      await new Promise((r) => setTimeout(r, 350))
      const r = JSON.parse(await page.eval<string>(PROBE)) as { invisible: string[]; running: number }
      if (r.invisible.length || r.running) bad.push(`${block}: ${r.running} running, invisible: ${r.invisible.join(' | ')}`)
    }
    assert.deepEqual(bad, [])
  } finally {
    await page.close()
  }
})
