import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import type { Node } from '@culmjs/core'
import { gate, MAX_OVER } from '@culmjs/ui-base'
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
  for (const [name, look, n] of [['rtl', 'rtl', OTPS.length + 1], ['form', 'form', OTPS.length + 2]] as const) {
    const cell = `[data-cell="${n}"]`
    test(`${style} input-otp: the ${name} look matches shadcn`, { timeout: 240_000 }, async () => {
      const html = popupPage(style, { block: 'shadcn.input-otp', blocks: [{ look }] }, look === 'form' ? ready : inForm, look === 'rtl' ? 'rtl' : undefined)
      const cells = await gate({
        reference: reference.replace('</head>', `<style>main > div > :not(${cell}){display:none!important}</style></head>`),
        culm: html.replace('</head>', '<style>[data-s-ready] label:has(input){position:absolute!important;opacity:0!important}</style></head>'),
        selector: look === 'form' ? `${cell} > div, main form` : `${cell} > div, main [data-s-ready]`,
        states: ['rest'],
      })
      assert.equal(cells.length, 6)
      // the form's pixels over are the 12 px refresh icon alone: a shape's stroke has no round caps (shape-stroke-caps).
      // At 390 px New York's and Rhea's cards are narrower than the row: ours shrinks its slots to fit, shadcn's passes the padding (our choice)
      if (look === 'form') figures(cells, style === 'nova' ? [33, 31, 33, 31, 33, 31] : [88, 87, 88, 87, ...(style === 'rhea' ? [823, 874] : [1585, 1868])])
      else assert.deepEqual(cells.filter((c) => c.over > MAX_OVER), [])
    })
  }
}
