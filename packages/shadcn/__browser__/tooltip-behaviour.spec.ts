import test from 'node:test'
import assert from 'node:assert/strict'
import { STYLES } from '../src/styles/index.ts'
import { isOpen, rect, until, wait, withBlocks } from './popup-behaviour.ts'

// shadcn.tooltip wraps its text at 320 px (`max-w-xs`) in every style and on every side, and a short text stays one line; the bubble is core's anchored layer, so it sits the style's offset from its trigger, centred on it (gap tooltip-wrap is closed).
const LONG = 'A tooltip with a long sentence that shadcn wraps at max-w-xs, three hundred and twenty pixels, where it used to run on in one line of six hundred pixels.'
const trigger = '[commandfor$="b1.panel"]'
const bubble = '[id$="b1.panel"]'
const SIDES = ['default', 'bottom', 'left', 'right'] as const
const OFFSET = { 'new-york': 0, nova: 4, rhea: 4 } as const

for (const style of STYLES)
  for (const look of SIDES)
    test(`${style} tooltip ${look}: a long text wraps at 320 px beside its trigger, a short one stays on one line`, { timeout: 120_000 }, async () => {
      const gaps: number[] = []
      for (const [text, wraps] of [[LONG, true], ['Add to library', false]] as const)
        await withBlocks(style, [{ block: 'shadcn.tooltip', look, id: 'b1', set: { text } }], { align: 'center', top: 160, padding: 400, width: 1000, height: 600 }, async (page) => {
          const t0 = await rect(page, trigger)
          await page.hover(t0.x + t0.w / 2, t0.y + t0.h / 2)
          await until(() => isOpen(page, bubble), 'the tooltip opens')
          await wait(400)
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
          // the gap between the bubble and its trigger is the style's offset, the same for a long and a short text
          const gap = look === 'default' ? t.y - b.b : look === 'bottom' ? b.y - t.b : look === 'left' ? t.x - b.r : b.x - t.r
          gaps.push(gap)
          assert.ok(Math.abs(gap - OFFSET[style]) <= 0.5, `the gap to the trigger is ${gap}, the style's offset is ${OFFSET[style]}`)
          if (gaps.length === 2) assert.ok(Math.abs(gaps[0] - gaps[1]) <= 0.5, `the gap to the trigger: ${gaps[0]} with the long text, ${gaps[1]} with the short`)
        })
    })
