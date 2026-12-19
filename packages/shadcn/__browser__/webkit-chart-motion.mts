// A manual probe, not a spec (no `.spec.ts`, so no suite runs it): the charts' motion in WebKit, Safari's engine, through the `wk` tool of the SDD's safari/ folder (`swiftc -O safari/wk.swift -o wk`; set WK). It pauses every animation of the area, bar, pie and radial pages at 0, half-way and the end and prints the values: the translate, the turn and the stroke-dashoffset. Measured 2026-12-19 on WebKit 605.1.15: all run, with core's curve; half-way is 75% of a translate, 47.25 px of 189, a turn of 22 of 88 degrees and a dash offset at 25%.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serveDir } from '@culmjs/ui-base'
import { chartPage } from './exact-chart.ts'
const WK = process.env.WK ?? 'wk'
const dir = mkdtempSync(join(tmpdir(), 'wk-'))
const pages: [string, string, string][] = [['area', 'shadcn.chart-area', 'default'], ['bar', 'shadcn.chart-bar', 'multiple'], ['pie', 'shadcn.chart-pie', 'donut-text'], ['radial', 'shadcn.chart-radial', 'simple']]
for (const [n, b, l] of pages) writeFileSync(join(dir, `${n}.html`), chartPage(b, l))
const js = `
const out = { ua: navigator.userAgent.slice(-40), anims: [] };
const all = document.getAnimations();
out.count = all.length;
for (const a of all) {
  const t = a.effect.target, tim = a.effect.getTiming(); a.pause();
  const row = { tag: t.tagName.toLowerCase(), ms: tim.duration, delay: tim.delay, fill: tim.fill, ease: a.effect.getKeyframes()[0].easing };
  for (const at of [0, 750 > tim.duration ? tim.duration / 2 : 750, tim.duration]) { a.currentTime = at; const cs = getComputedStyle(t); row['t' + Math.round(at)] = [cs.translate, cs.rotate, cs.strokeDashoffset, cs.strokeDasharray].join(' | ') }
  out.anims.push(row);
}
return JSON.stringify(out);`
writeFileSync(join(dir, 'probe.js'), js)
const srv = await serveDir(dir)
try {
  for (const [n] of pages) { const r = (await promisify(execFile)(WK, [`http://127.0.0.1:${srv.port}/${n}.html`, join(dir, 'probe.js')], { timeout: 90_000 })).stdout; console.log('==', n); const j = JSON.parse(r.trim().split('\n').pop()!); console.log(j.ua, 'animations', j.count); for (const a of j.anims.slice(0, 3)) console.log(JSON.stringify(a)) }
} finally { await srv.close() }
