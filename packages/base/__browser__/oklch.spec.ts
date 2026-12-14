import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { oklchToHex, openPage, type Page } from '../src/index.ts'

const SOURCE = readFileSync(new URL('../gate/reference/SOURCE.md', import.meta.url), 'utf8')
// every distinct oklch value of the copied CSS
const VALUES = [...new Set([...SOURCE.matchAll(/--[a-z0-9-]+: (oklch\([^)]*\));/g)].map((m) => m[1]))]

let page: Page
before(async () => {
  page = await openPage('about:blank', 100, 100)
})
after(async () => {
  await page?.close()
})

// The pixel at (2, 2): a 1x1 screenshot, decoded in the page through an <img> and a canvas, so what is read is what Chrome rendered.
async function pixel(background: string, css: string): Promise<number[]> {
  await page.eval(`document.body.style.cssText = 'margin:0;background:${background}'; document.body.innerHTML = '<div style="position:fixed;left:0;top:0;width:8px;height:8px;background:${css}"></div>'`)
  const { data } = await page.send('Page.captureScreenshot', { format: 'png', clip: { x: 2, y: 2, width: 1, height: 1, scale: 1 } })
  return page.eval<number[]>(`new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => { const cx = document.createElement('canvas'); cx.width = cx.height = 1; const g = cx.getContext('2d'); g.drawImage(img, 0, 0); res(Array.from(g.getImageData(0, 0, 1, 1).data)) }
    img.onerror = () => rej(new Error('screenshot did not decode'))
    img.src = 'data:image/png;base64,${data}'
  })`)
}

test('oklchToHex matches Chrome', async () => {
  assert.ok(VALUES.length > 50, `only ${VALUES.length} oklch values found in SOURCE.md`)
  const off: string[] = []
  for (const css of VALUES) {
    const hex = oklchToHex(css)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const a = hex.length === 9 ? parseInt(hex.slice(7, 9), 16) / 255 : 1
    // a translucent value is painted over white and over black, and compared with the hex composited the same way
    for (const [name, back] of [['white', 255], ['black', 0]] as const) {
      const want = [r, g, b].map((c) => c * a + back * (1 - a))
      const got = await pixel(name, css)
      const delta = Math.max(...want.map((w, i) => Math.abs(w - got[i])))
      if (delta > 1) off.push(`${css} over ${name}: Chrome ${got.slice(0, 3)} vs ${hex} (${want.map(Math.round)}), delta ${delta.toFixed(1)}`)
    }
  }
  assert.deepEqual(off, [])
})
