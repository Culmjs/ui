// A dashboard of four mixed charts with plausible data of our own (not shadcn's), at 1280, 834 and 390 px, light and dark, in the neutral and the blue Look: the pictures for charts-sheets/real-data/. Run: `node --import tsx __browser__/real-dashboard.mts <outDir>`; prints what each chart refused or took.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, type Node } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const out = process.argv[2]
mkdirSync(out, { recursive: true })
const sessions = Array.from({ length: 31 }, (_, i) => `2025-03-${String(i + 1).padStart(2, '0')},${Math.round(1800 + 400 * Math.sin(i / 4.5) + (i % 7 > 4 ? -350 : 120) + i * 9)},${Math.round(900 + 260 * Math.cos(i / 5) + (i % 7 > 4 ? 200 : 0) + i * 12)}`).join('\n')
const CARDS: { block: string; title: string; description: string; data: string; names?: string }[] = [
  { block: 'shadcn.chart-area-stacked', title: 'Sessions by platform', description: 'March 2025, one row a day', data: `Date\tWeb\tApp\n${sessions.replace(/,/g, '\t')}` },
  { block: 'shadcn.chart-bar-multiple', title: 'Revenue and cost', description: 'Monthly, in dollars', data: 'Month;Revenue;Cost\nJan;$12 400;$9 150\nFeb;$13 950;$9 800\nMar;$15 100;$10 420\nApr;$14 700;$10 900\nMay;$16 850;$11 300\nJun;$18 200;$12 050\nJul;$17 900;$12 400\nAug;$19 300;$12 950' },
  { block: 'shadcn.chart-pie-donut-text', title: 'Seats by plan', description: 'Active subscriptions', data: 'Plan,Seats\nFree,"1,240"\nStarter,860\nTeam,455\nBusiness,212\nEnterprise,96' },
  { block: 'shadcn.chart-line-multiple', title: 'Response time', description: 'Median and 95th percentile, ms', data: 'Day,Median,P95\nMon,182,640\nTue,175,598\nWed,190,702\nThu,168,571\nFri,201,745\nSat,143,430\nSun,138,415' },
]
function page(lookId: string, vw: number): string {
  const look = ui.looks!.find((l) => l.id === lookId)!
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 24, gap: 16 } }
  const w = vw >= 1000 ? 590 : vw >= 700 ? 375 : 342
  const nodes: Node[] = CARDS.map((c, i) => {
    const r = insertBlock(registry, c.block, 'default', `c${i + 1}`)
    if (!r.ok) throw new Error(JSON.stringify(r))
    let root1 = r.root
    for (const [k, v] of [['title', c.title], ['description', c.description], ['data', c.data]] as const) {
      try { const a = applySetting(registry, root1, k, v); if (!a.ok) throw new Error(JSON.stringify(a)); root1 = a.root } catch (e) { console.log(`${c.block} ${k}: REFUSED ${(e as Error).message}`) }
    }
    root1.style = { ...root1.style, base: { ...root1.style!.base, width: { n: w, unit: 'px' } } }
    return root1
  })
  root.children = [{ id: 'grid', kind: 'row', name: 'Dashboard', slot: {}, style: { base: { wrap: true, gap: 16 }, phone: { direction: 'row' } }, children: nodes } as Node]
  const c = compilePage(site, 'home', { registry })
  if (!c.ok) throw new Error(JSON.stringify(c.problems).slice(0, 600))
  return c.html
}
const dir = mkdtempSync(join(tmpdir(), 'real-'))
for (const lookId of ['shadcn-neutral', 'shadcn-blue']) for (const vw of [1280, 834, 390]) {
  writeFileSync(join(dir, `${lookId}-${vw}.html`), page(lookId, vw))
  for (const scheme of ['light', 'dark']) {
    const p = await openPage('about:blank', vw, 900)
    try {
      await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
      await p.send('Page.navigate', { url: pathToFileURL(join(dir, `${lookId}-${vw}.html`)).href })
      await new Promise((r) => setTimeout(r, 2200))
      const h = await p.eval<number>('document.documentElement.scrollHeight')
      await p.send('Emulation.setDeviceMetricsOverride', { width: vw, height: h, deviceScaleFactor: 1, mobile: false })
      await new Promise((r) => setTimeout(r, 400))
      const shot = (await p.send('Page.captureScreenshot', { format: 'png' })).data as string
      writeFileSync(join(out, `dashboard-${lookId.replace('shadcn-', '')}-${vw}-${scheme}.png`), Buffer.from(shot, 'base64'))
    } finally { await p.close() }
  }
}
console.log('done')
