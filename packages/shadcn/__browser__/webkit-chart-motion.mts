// A manual probe, not a spec (no `.spec.ts`, so no suite runs it): the charts in WebKit, Safari's engine, through the `wk` tool of the SDD's safari/ folder (`swiftc -O safari/wk.swift -o wk`; set WK=/path/to/wk). Two things: (1) chart-widths' DOM check (labels on their points and bands, nothing cut, grid and plot on the same edges, 12 px text) at every width, run in WebKit; (2) the animations of the area, bar, pie and radial pages paused at 0, half-way and the end, with their values (translate, turn, stroke-dashoffset). Run: `WK=... node --import tsx __browser__/webkit-chart-motion.mts`.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serveDir } from '@culmjs/ui-base'
import { CONTENT_WIDTHS, KINDS, PROBE, pageAt, problems } from './chart-widths.ts'
import { chartPage } from './exact-chart.ts'
import { RADAR_PROBE, expected, expectedRadial, problems as radarProblems, type Got } from './chart-radar-capture.ts'
import { RADAR_ROWS } from '../src/blocks/chart-radar-rows.ts'
import { RADIAL_ROWS } from '../src/blocks/chart-radial-rows.ts'

const WK = process.env.WK ?? 'wk'
const dir = mkdtempSync(join(tmpdir(), 'wk-'))
const run = async (srv: { port: number }, page: string, js: string) => {
  writeFileSync(join(dir, 'probe.js'), js)
  const out = (await promisify(execFile)(WK, [`http://127.0.0.1:${srv.port}/${page}`, join(dir, 'probe.js')], { timeout: 90_000 })).stdout
  return out.trim().split('\n').pop()!
}
const anim = `
const out = { ua: navigator.userAgent.slice(-30), anims: [] };
for (const a of document.getAnimations()) {
  const t = a.effect.target, tim = a.effect.getTiming(); a.pause();
  const val = (at) => { a.currentTime = at; const cs = getComputedStyle(t); return [cs.translate, cs.scale, cs.rotate, cs.opacity].join(' | ') };
  const row = { tag: t.tagName.toLowerCase(), ms: tim.duration, bg: getComputedStyle(t).backgroundColor, v0: val(tim.delay), vm: val(tim.delay + tim.duration / 2), v1: val(tim.delay + tim.duration) };
  out.anims.push(row);
}
return JSON.stringify(out);`

const pages: [string, string, string][] = [['area', 'shadcn.chart-area-default', 'default'], ['bar', 'shadcn.chart-bar-multiple', 'default'], ['radar', 'shadcn.chart-radar-default', 'default'], ['pie', 'shadcn.chart-pie-donut-text', 'default'], ['radial', 'shadcn.chart-radial-simple', 'default'], ['hbar', 'shadcn.chart-bar-horizontal', 'default'], ['active', 'shadcn.chart-bar-active', 'default'], ['icons', 'shadcn.chart-area-icons', 'default'], ['dotsc', 'shadcn.chart-line-dots-custom', 'default'], ['donutactive', 'shadcn.chart-pie-donut-active', 'default'], ['pstacked', 'shadcn.chart-pie-stacked', 'default'], ['ticons', 'shadcn.chart-tooltip-icons', 'default'], ['negative', 'shadcn.chart-bar-negative', 'default'], ['stacked-area', 'shadcn.chart-area-axes', 'default'], ['dots', 'shadcn.chart-line-dots-colors', 'default'], ['pielabel', 'shadcn.chart-pie-label', 'default'], ['radardots', 'shadcn.chart-radar-dots', 'default'], ['radarlines', 'shadcn.chart-radar-lines-only', 'default'], ['radarfill', 'shadcn.chart-radar-grid-circle-fill', 'default'], ['radiallabel', 'shadcn.chart-radial-label', 'default'], ['radialstacked', 'shadcn.chart-radial-stacked', 'default'], ['radialtext', 'shadcn.chart-radial-text', 'default']]
for (const r of [...RADAR_ROWS, ...RADIAL_ROWS]) for (const w of CONTENT_WIDTHS) writeFileSync(join(dir, `${r.name}-${w}.html`), pageAt(`shadcn.${r.name}`, 'default', w))
for (const [n, b, l] of pages) writeFileSync(join(dir, `${n}.html`), chartPage(b, l))
for (const [name, k] of Object.entries(KINDS)) for (const w of CONTENT_WIDTHS) writeFileSync(join(dir, `${name}-${w}.html`), pageAt(k.block, k.look, w))
const srv = await serveDir(dir)
try {
  for (const [name, k] of process.env.WK_ONLY === 'radar' ? [] : Object.entries(KINDS)) {
    const wrong: string[] = []
    for (const w of CONTENT_WIDTHS) for (const m of problems(k, JSON.parse(await run(srv, `${name}-${w}.html`, `document.getAnimations().forEach((a) => a.finish()); return ${PROBE(k)}`)))) wrong.push(`${w}px: ${m}`)
    console.log(`WEBKIT widths ${k.block}: ${wrong.length ? wrong.join('; ') : 'right at all ' + CONTENT_WIDTHS.length + ' widths'}`)
  }
  for (const r of [...RADAR_ROWS, ...RADIAL_ROWS]) {
    const want = r.type === 'radial' ? expectedRadial(r.name) : expected(r.name)
    const wrong: string[] = []
    for (const w of CONTENT_WIDTHS) wrong.push(...radarProblems(want, JSON.parse(await run(srv, `${r.name}-${w}.html`, `document.getAnimations().forEach((a) => a.finish()); return ${RADAR_PROBE}`)) as Got, `${w}px`))
    console.log(`WEBKIT widths shadcn.${r.name}: ${wrong.length ? wrong.join('; ') : 'right at all ' + CONTENT_WIDTHS.length + ' widths'}`)
  }
  for (const [n] of process.env.WK_ONLY === 'radar' ? [] : pages) {
    const j = JSON.parse(await run(srv, `${n}.html`, anim))
    const moving = j.anims.filter((x: { v0: string; vm: string; v1: string }) => x.vm !== x.v0 && x.vm !== x.v1)
    const covers = j.anims.filter((x: { bg: string }) => x.bg !== 'rgba(0, 0, 0, 0)')
    console.log('WEBKIT motion', n, j.ua.slice(-24), j.anims.length, 'animations,', moving.length, 'part-way at half time,', covers.length, 'with a background (a cover); e.g.', JSON.stringify(moving[0]))
  }
} finally {
  await srv.close()
}
