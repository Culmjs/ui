import { writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { compilePage, createRegistry, emptySite, insertBlock, applySetting } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { SCREEN_KITS } from '../src/blocks/screens.ts'
import { openPage } from '@culmjs/ui-base'
const out = '/private/tmp/claude-501/s/226711410322/scratchpad/screens/shots'
mkdirSync(out, { recursive: true })
const [style, scheme] = [process.argv[2] ?? 'new-york', process.argv[3] ?? 'light']
const widths = (process.argv[4] ?? '1280,834,390').split(',').map(Number)
const photo = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iMjAwIiB2aWV3Qm94PSIwIDAgNDAwIDIwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNlMTFkNDgiLz48cmVjdCB4PSIxMDAiIHdpZHRoPSIxMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjMTZhMzRhIi8+PHJlY3QgeD0iMjAwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzI1NjNlYiIvPjxyZWN0IHg9IjMwMCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiNlYWIzMDgiLz48Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMDAiIHI9IjYwIiBmaWxsPSIjZmZmZmZmIi8+PC9zdmc+'
const page: any = await openPage('about:blank', 1280, 900)
for (const name of Object.keys(SCREEN_KITS)) {
  const reg: any = createRegistry(); const plugin = makePlugin(style as any); reg.use(plugin)
  const site: any = emptySite('Ada', plugin.looks!.find((l: any) => l.id === 'shadcn-neutral')!)
  let root: any = (insertBlock(reg, `shadcn.${name}`, 'default', 'x1') as any).root
  if (name.match(/-0[24]$/) ) { const s: any = applySetting(reg, root, 'image', 'https://photo.test/p.png'); root = s.root }
  site.pages[0].root.style = { base: {} }; site.pages[0].root.children = [root]
  const html = (compilePage(site, 'home', { registry: reg }) as any).html.replaceAll('https://photo.test/p.png', photo)
  const srv = createServer((_q, r) => r.writeHead(200, { 'content-type': 'text/html' }).end(html))
  await new Promise<void>((d) => srv.listen(0, '127.0.0.1', d))
  const port = (srv.address() as any).port
  for (const width of widths) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
    await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/` })
    await new Promise((r) => setTimeout(r, 700))
    await page.setScheme(scheme as any)
    await new Promise((r) => setTimeout(r, 300))
    const shot: any = await page.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(`${out}/${style}-${scheme}-${name}-${width}.png`, Buffer.from(shot.data, 'base64'))
  }
  srv.close()
}
await page.close()
