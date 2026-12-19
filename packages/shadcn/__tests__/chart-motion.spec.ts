// The charts' CSS `ease` as `PIECES` linear steps (chart-motion.ts): how close it is, and that it stays plain CSS.
import test from 'node:test'
import assert from 'node:assert/strict'

import { PLAN3, PLAN4, ease, easeInv, easeOut, easeSteps, planAt } from '../src/blocks/chart-motion.ts'

test('the plans follow CSS ease: PLAN3 within 2.1% of the travel, PLAN4 within 1.6%; core\'s ease-out alone is up to 9.8% off', () => {
  let w3 = 0
  let w4 = 0
  let outWorst = 0
  for (let i = 0; i <= 2000; i++) { const t = i / 2000; w3 = Math.max(w3, Math.abs(planAt(PLAN3, t) - ease(t))); w4 = Math.max(w4, Math.abs(planAt(PLAN4, t) - ease(t))); outWorst = Math.max(outWorst, Math.abs(easeOut(t) - ease(t))) }
  assert.ok(w3 < 0.021, `PLAN3 is ${w3.toFixed(4)} off`)
  assert.ok(w4 < 0.016, `PLAN4 is ${w4.toFixed(4)} off`)
  assert.ok(outWorst > 0.09 && outWorst < 0.1, `ease-out is ${outWorst.toFixed(4)} off`)
  assert.ok(Math.abs(easeInv(ease(0.37)) - 0.37) < 1e-6)
})

test('steps: linear or ease-out only (CSS, no script), at most 16, whole durations summing to the total, ending where the frame ends', () => {
  for (const [ms, plan, at] of [[1500, PLAN4, []], [400, PLAN4, []], [1500, PLAN3, [easeInv(180 / 270)]], [1500, PLAN3, [0.5, 0.7]]] as const) {
    const steps = easeSteps((p) => ({ scale: p }), ms, { plan, at: [...at] })
    assert.ok(steps.length >= plan.kinds.length && steps.length <= 16)
    assert.ok(steps.every((s) => (s.ease === 'linear' || s.ease === 'ease-out') && Number.isInteger(s.durationMs) && s.durationMs >= 1))
    assert.equal(steps.reduce((a, s) => a + s.durationMs, 0), ms)
    assert.equal((steps[0].from as { scale: number }).scale, 0)
    assert.equal((steps[steps.length - 1].to as { scale: number }).scale, 1)
  }
})
