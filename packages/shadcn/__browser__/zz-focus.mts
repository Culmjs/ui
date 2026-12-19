import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { buildReference, openPage } from '@culmjs/ui-base'
const [name, style, sel, refSel, scheme] = [process.argv[2], process.argv[3], process.argv[4], process.argv[5], process.argv[6] ?? 'dark']
const width = Number(process.argv[7] ?? 1280)
const REF = new URL(`/Users/mehdiyazdani/dev/VsCodeProjects/Culmjs/ui-shadcn-screens/packages/base/gate/reference/${style === 'new-york' ? 'shadcn' : 'shadcn-' + style}/`, 'file://')
const ref = await buildReference(readFileSync(new URL(`${name}.html`, REF), 'utf8'), readFileSync(new URL('theme.css', REF), 'utf8'))
const reg: any = createRegistry(); const plugin = makePlugin(style as any); reg.use(plugin)
const site: any = emptySite('Ada', plugin.looks!.find((l: any) => l.id === 'shadcn-neutral')!)
site.pages[0].root.style = { base: { padding: 0, gap: 0 } }
site.pages[0].root.children = [(insertBlock(reg, `shadcn.${name}`, 'default', 'x1') as any).root]
const culm = (compilePage(site, 'home', { registry: reg }) as any).html
const out = '/private/tmp/claude-501/s/226711410322/scratchpad'
for (const [k, html, s] of [['ref', ref, refSel], ['culm', culm, sel]] as const) {
  const dir = mkdtempSync(join(tmpdir(), 'dump-')); writeFileSync(join(dir, 'index.html'), html.replace('</head>', '<style>*:focus-visible{outline:none!important}*{caret-color:transparent!important}</style></head>'))
  const page: any = await openPage(pathToFileURL(join(dir, 'index.html')).href, width, 900)
  await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
  await new Promise((r) => setTimeout(r, 300))
  if (process.argv[9] === 'hoverfirst') {
    const b = await page.eval(`JSON.stringify((()=>{const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})())`)
    const [hx, hy] = JSON.parse(b as string)
    await page.hover(hx, hy); await new Promise((r) => setTimeout(r, 500))
    await page.eval('document.activeElement && document.activeElement.blur()'); await page.hover(1, 1)
  }
  if (process.argv[8] === 'focus') await page.focusVisible(s)
  await new Promise((r) => setTimeout(r, 500))
  const r = await page.eval(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(s)})].map((e)=>{const b=e.getBoundingClientRect();return [e.tagName,Math.round(b.x*10)/10,Math.round(b.y*10)/10,Math.round(b.width*10)/10,Math.round(b.height*10)/10,getComputedStyle(e).display,getComputedStyle(e).gridTemplateColumns]}))`)
  console.log(k, r)
  const shot: any = await page.send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`${out}/f-${k}.png`, Buffer.from(shot.data, 'base64'))
  await page.close()
}
