// reads, on ui.shadcn.com, which axis labels recharts draws at each card width (300..690)
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url) // PLAYWRIGHT_FROM: a package.json whose project has playwright-core
const { chromium } = require('playwright-core')
const names = process.argv[2].split(',')
const widths = [300, 342, 370, 392, 420, 448, 498, 570, 690]
const out = {}
const b = await chromium.launch()
const one = async (name, w) => {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(`https://ui.shadcn.com/view/new-york-v4/${name}`, { waitUntil: 'networkidle' })
  await p.waitForTimeout(1800)
  out[`${name}@${w}`] = await p.evaluate(() => {
    const tx = (sel) => [...document.querySelectorAll(sel + ' .recharts-cartesian-axis-tick-value')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, +(r.left + r.width / 2).toFixed(1), +(r.top).toFixed(2), +r.width.toFixed(1)] })
    const card = document.querySelector('[data-slot=card]').getBoundingClientRect()
    return { card: card.width, x: tx('.recharts-xAxis-tick-labels'), y: tx('.recharts-yAxis-tick-labels') }
  })
  await ctx.close()
}
const jobs = names.flatMap((n) => widths.map((w) => [n, w]))
let i = 0
await Promise.all([0, 1, 2, 3].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { await one(...j) } catch (e) { out[`${j[0]}@${j[1]}`] = { err: String(e).slice(0, 100) } } } }))
await b.close()
writeFileSync(process.argv[3], JSON.stringify(out))
