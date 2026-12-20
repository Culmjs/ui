// A manual probe, not a spec: chart-bar-interactive in WebKit (Safari's engine) through the `wk` tool (see webkit-chart-motion.mts). At 390, 834 and 1280 px (the card at that pixel width): the chart's width, the labels drawn, the first bar's left and width against what recharts drew (`interactive-widths.json`); a click on Mobile swaps the panels, flips aria-selected, and the shown panel's animation, paused at 200 ms, has moved; ArrowRight and Enter on the tabs choose by keyboard.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serveDir } from '@culmjs/ui-base'
import { interactivePage } from './chart-interactive.ts'

const WK = process.env.WK ?? 'wk'
const dir = mkdtempSync(join(tmpdir(), 'wk-'))
const live = (f: string) => JSON.parse(readFileSync(new URL(`../../base/gate/reference/charts/${f}`, import.meta.url), 'utf8')).widths as Record<string, { chart: number[]; bars: number[][]; ticks: unknown[] }>
const LIVE = { bar: live('interactive-widths.json'), line: live('interactive-line-widths.json') }
const run = async (srv: { port: number }, page: string, js: string) => {
  writeFileSync(join(dir, 'probe.js'), js)
  return (await promisify(execFile)(WK, [`http://127.0.0.1:${srv.port}/${page}`, join(dir, 'probe.js')], { timeout: 90_000 })).stdout.trim().split('\n').pop()!
}
const W = { 390: 390, 834: 834, 1280: 1280 }
for (const name of ['bar', 'line'] as const) for (const w of Object.values(W)) writeFileSync(join(dir, `${name}${w}.html`), interactivePage('first', w, name))
const srv = await serveDir(dir)
const probe = `
const ps = () => [...document.querySelectorAll('[role=tabpanel]')], tabs = () => [...document.querySelectorAll('[role=tab]')];
const sel = () => tabs().map((t) => t.getAttribute('aria-selected')).join('/') + ' ' + ps().map((p) => getComputedStyle(p).display).join('/');
const box = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).height === '250px' && d.querySelector('svg')).at(-1), b = box.getBoundingClientRect();
const svg = [...box.querySelectorAll('svg')].filter((s) => s.getBoundingClientRect().width > 0 && s.querySelector('path')).at(-1), sr = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
const dd = svg.querySelector('path').getAttribute('d'), m = dd.match(/M([\\d.]+),[\\d.]+L([\\d.]+),/) || [0, dd.match(/^M([\\d.]+),/)[1], dd.match(/^M([\\d.]+),/)[1]];
const labels = [...box.querySelectorAll('p')].filter((e) => /^[A-Z][a-z]{2} \\d+$/.test(e.textContent) && e.getBoundingClientRect().width > 0).map((e) => e.textContent);
const out = { ua: navigator.userAgent.slice(-24), chart: b.width, bar0: [sr.left - b.left + m[1] * sr.width / vb.width, (m[2] - m[1]) * sr.width / vb.width], labels: labels.length, start: sel() };
tabs()[1].click();
const an = ps()[1].getAnimations({ subtree: true }); out.anims = an.length; an.forEach((a) => { a.pause(); a.currentTime = 200 }); out.at200 = getComputedStyle(an[0] ? an[0].effect.target : ps()[1]).translate; out.afterClick = sel();
an.forEach((a) => a.finish()); tabs()[0].focus(); tabs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); out.arrow = sel();
return JSON.stringify(out);`
// the Select cards: the popover opens from the button, a choice shows its panel (pie: the month's number in the centre's shape is not text, so the trigger's words; area: the first x label)
for (const name of ['pie', 'area'] as const) writeFileSync(join(dir, `${name}.html`), interactivePage(name === 'area' ? 'r1' : 'row1', 1280, name))
const selectProbe = (item: string) => `
const btn = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Select a value'); btn.click();
await new Promise((r) => setTimeout(r, 400));
const open = !!document.querySelector(':popover-open'), items = [...document.querySelectorAll(':popover-open button')].map((b) => b.textContent);
[...document.querySelectorAll(':popover-open button')].find((b) => b.textContent === ${JSON.stringify(item)}).click();
await new Promise((r) => setTimeout(r, 400));
const words = [...document.querySelectorAll('main p')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent).filter((t) => /^(January|February|March|April|May|Last .*|[A-Z][a-z]{2} \\d+)$/.test(t));
return JSON.stringify({ ua: navigator.userAgent.slice(-24), open, items, closed: !document.querySelector(':popover-open'), words: words.slice(0, 3) });`
try {
  for (const [name, item] of [['pie', 'March'], ['area', 'Last 7 days']] as const) console.log(`WEBKIT ${name} select: ${await run(srv, `${name}.html`, selectProbe(item))}`)
  for (const name of ['bar', 'line'] as const) for (const w of Object.values(W)) {
    const j = JSON.parse(await run(srv, `${name}${w}.html`, probe))
    const live = LIVE[name][String(w)]
    console.log(`WEBKIT ${name} ${w}: ${j.ua} chart ${j.chart} (recharts ${live.chart[0]}), bar 0 at ${j.bar0.map((v: number) => v.toFixed(2)).join(' wide ')} (recharts ${(live.bars[0] ?? ['none']).join(' wide ')}), ${j.labels} labels (recharts ${live.ticks.length}), ${j.anims} animations, translate at 200 ms ${j.at200}; ${j.start} -> click ${j.afterClick} -> ArrowRight ${j.arrow}`)
  }
} finally {
  await srv.close()
}
