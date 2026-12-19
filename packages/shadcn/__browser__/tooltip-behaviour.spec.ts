import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { rect, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.tooltip wraps its text at 320 px (`max-w-xs`) in every style and on every side, and a short text stays one line, as before (gap tooltip-wrap is closed).
const LONG = 'A tooltip with a long sentence that shadcn wraps at max-w-xs, three hundred and twenty pixels, where it used to run on in one line of six hundred pixels.'
const trigger = '[id$="b1.trigger"], main button'
const bubble = '[id$="b1.bubble"], main > div > :nth-child(1) > :nth-child(2) > :nth-child(1)'
const SIDES = ['default', 'bottom', 'left', 'right'] as const

for (const style of STYLES)
  for (const look of SIDES)
    test(`${style} tooltip ${look}: a long text wraps at 320 px beside its trigger, a short one stays on one line`, { timeout: 120_000 }, async () => {
      const gaps: number[] = []
      for (const [text, wraps] of [[LONG, true], ['Add to library', false]] as const)
        await withBlocks(style, [{ block: 'shadcn.tooltip', look, id: 'b1', set: { text, state: 'on' } }], { align: 'center', top: 160, padding: 400, width: 1000, height: 600 }, async (page) => {
          await wait(500)
          const t = await rect(page, trigger), b = await rect(page, bubble)
          const line = await page.eval<number>(`parseFloat(getComputedStyle(document.querySelector(${JSON.stringify(bubble)}).querySelector('p')).lineHeight)`)
          const lines = Math.round((await page.eval<number>(`document.querySelector(${JSON.stringify(bubble)}).querySelector('p').getBoundingClientRect().height`)) / line)
          if (wraps) {
            assert.ok(b.w <= 320 + 0.5 && b.w > 250, `the bubble is ${b.w} px wide: wrapped at 320`)
            assert.ok(lines >= 3, `${lines} lines`)
          } else {
            assert.equal(lines, 1, 'a short text is one line')
            assert.ok(b.w < 200, `${b.w}`)
          }
          if (look === 'default' || look === 'bottom') assert.ok(Math.abs(b.x + b.w / 2 - (t.x + t.w / 2)) <= 1, `centred on the trigger: bubble centre ${b.x + b.w / 2}, trigger centre ${t.x + t.w / 2}`)
          else assert.ok(Math.abs(b.y + b.h / 2 - (t.y + t.h / 2)) <= 1, `centred on the trigger's height: ${b.y + b.h / 2} against ${t.y + t.h / 2}`)
          // the gap between the bubble and its trigger is the same for a long and a short text (a box wider than its bubble would push the bubble away on the left)
          gaps.push(look === 'default' ? t.y - b.b : look === 'bottom' ? b.y - t.b : look === 'left' ? t.x - b.r : b.x - t.r)
          if (gaps.length === 2) assert.ok(Math.abs(gaps[0] - gaps[1]) <= 0.5, `the gap to the trigger: ${gaps[0]} with the long text, ${gaps[1]} with the short`)
          if (look === 'right') assert.ok(b.x >= t.r, `beside the trigger, to its right (${b.x} >= ${t.r})`)
          if (look === 'left') assert.ok(b.r <= t.x + 0.5, `beside the trigger, to its left (${b.r} <= ${t.x})`)
          if (look === 'default') assert.ok(b.b <= t.y + 0.5, 'above the trigger')
          if (look === 'bottom') assert.ok(b.y >= t.b - 0.5, 'below the trigger')
        })
    })
