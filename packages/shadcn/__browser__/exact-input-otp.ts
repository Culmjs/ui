import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Node } from '@culmjs/core'
import { gate, MAX_OVER, openPage } from '@culmjs/ui-base'
import type { StyleName } from '../src/styles/index.ts'
import { figures } from './pins.ts'
import { popupPage, refPage } from './exact-anchored.ts'
import { OTPS } from '../../base/gate/pages-small.ts'

// shadcn.input-otp against packages/base/gate/reference/shadcn[-<style>]/input-otp.html: each look at 1280, 834 and 390 px, light and dark. The slots are drawn as the module shows them (ready, the field out of sight); the active ring and caret are input-otp-behaviour.spec.ts's.
const ready = (node: Node) => {
  for (const s of node.state ?? []) if (s.name === 'ready') s.initial = 'yes'
  for (const child of node.children ?? []) ready(child)
}

/** A field stands in a form: the block's root moves into one. */
const inForm = (root: Node) => {
  ready(root)
  const inner = structuredClone(root)
  Object.assign(root, { id: `f${inner.id}`, kind: 'form', name: 'F', props: { formId: `f${inner.id}` }, style: {}, state: undefined, children: [inner] })
}

// the form's two groups and dash at 390 px: left edge in the card, width, height (shadcn's groups are 132 wide in all three, and pass New York's and Rhea's padding)
const ROW_390: Record<StyleName, number[][]> = {
  'new-york': [[25, 126, 48], [159, 24, 24], [191, 126, 48]],
  nova: [[16, 132, 48], [156, 24, 24], [188, 132, 48]],
  rhea: [[20, 131, 48], [159, 24, 24], [191, 131, 48]],
}

const PINS: Record<string, number[]> = {
  pattern: [6, 38, 6, 38, 6, 38],
  disabled: [0, 17, 1, 17, 1, 17],
  invalid: [84, 103, 84, 103, 84, 103],
}

export function inputOtpSuite(style: StyleName) {
  let reference = ''
  before(async () => void (reference = await refPage(style, 'input-otp')))
  OTPS.forEach(([look], i) => {
    const cell = `[data-cell="${i + 1}"]`
    test(`${style} input-otp: the ${look} look matches shadcn`, { timeout: 240_000 }, async () => {
      const cells = await gate({
        reference: reference.replace('</head>', `<style>main > div > :not(${cell}){display:none!important}</style></head>`),
        culm: popupPage(style, { block: 'shadcn.input-otp', blocks: [{ look }] }, inForm).replace('</head>', '<style>[data-s-ready] label{position:absolute!important;opacity:0!important}</style></head>'),
        selector: `${cell} > div, main [data-s-ready]`,
        states: ['rest'],
      })
      assert.equal(cells.length, 6)
      // rhea's anti-aliasing at the 16 px corners: the red ring of the invalid groups, and a few pixels of the two groups of three under opacity
      const pinned = style === 'rhea' ? PINS[look] : undefined
      if (pinned) figures(cells, pinned)
      else assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
    })
  })
  // the docs' Arabic preview (on a right-to-left page, which core mirrors) and the form preview
  const off = (cell: string) => `<style>main > div > :not(${cell}){display:none!important}</style></head>`
  const unseen = '<style>[data-s-ready] label:has(input){position:absolute!important;opacity:0!important}</style></head>'
  test(`${style} input-otp: the rtl look matches shadcn`, { timeout: 240_000 }, async () => {
    const cell = `[data-cell="${OTPS.length + 1}"]`
    const html = popupPage(style, { block: 'shadcn.input-otp', blocks: [{ look: 'rtl' }] }, inForm, 'rtl')
    const cells = await gate({ reference: reference.replace('</head>', off(cell)), culm: html.replace('</head>', unseen), selector: `${cell} > div, main [data-s-ready]`, states: ['rest'] })
    assert.equal(cells.length, 6)
    assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
  })
  // The form's pixels over are the 12 px refresh icon alone: a shape's stroke has no round caps (shape-stroke-caps).
  // At 390 px New York's and Rhea's cards are narrower than the row: ours shrinks its slots to fit, shadcn's passes the padding (our choice).
  // So at 390 the two cards are compared with the row unseen, and the row's boxes are pinned below.
  const icon = style === 'nova' ? [33, 31] : [88, 87]
  test(`${style} input-otp: the form look matches shadcn`, { timeout: 240_000 }, async () => {
    const cell = `[data-cell="${OTPS.length + 2}"]`
    const html = popupPage(style, { block: 'shadcn.input-otp', blocks: [{ look: 'form' }] }, ready).replace('</head>', unseen)
    const compared = (widths: (1280 | 834 | 390)[], extra = '') => gate({ reference: reference.replace('</head>', extra + off(cell)), culm: html.replace('</head>', extra + '</head>'), selector: `${cell} > div, main form`, states: ['rest'], widths })
    const wide = await compared([1280, 834])
    figures(wide, [...icon, ...icon])
    // the rows of the two pages: the one element that holds the groups
    const narrow = await compared([390], '<style>div:has(> [data-slot=input-otp-group]), div:has(> div > [data-s-at]){visibility:hidden}</style>')
    figures(narrow, icon)
  })
  test(`${style} input-otp: the form's row at 390 px`, { timeout: 120_000 }, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'otp-'))
    await writeFile(join(dir, 'form.html'), popupPage(style, { block: 'shadcn.input-otp', blocks: [{ look: 'form' }] }, ready))
    const page = await openPage(`file://${join(dir, 'form.html')}`, 390, 800)
    try {
      // the groups and the dash, from the card's left edge
      const seen = await page.eval(`(() => { const card = document.querySelector('main form').getBoundingClientRect(); const row = document.querySelector('[data-s-at]').parentElement.parentElement; return [...row.children].filter((e) => e.getBoundingClientRect().width).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x - card.x), Math.round(r.width), Math.round(r.height)] }) })()`)
      assert.deepEqual(seen, ROW_390[style])
    } finally {
      await page.close()
      await rm(dir, { recursive: true, force: true })
    }
  })
}
