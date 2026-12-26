// chart-bar-interactive: choosing the other series (round 7). Measured live (probe of the 91 bars' heights each frame after a click on Mobile, 1280 and 390 px): the fill changes in the first frame, and over the next 400 ms (CSS `ease`, the bar's own 0.4 s) every bar moves from its old height to its new one; no bar leaves or appears. The kit draws each series in a panel that is `display: none` until chosen, so the chosen panel plays the bars' rise again from the baseline over 400 ms on the same curve (the morph from the old heights is not drawn: gap chart-interactive-morph). Asserted here: at once the old panel is gone and the new one is shown; its animation lasts 400 ms; part-way (200 ms) it has risen as `ease` has it (within 13 px of the 220 px, the 2-step plan's error); at the end it is in place; and the tabs say which is chosen.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openPage } from '@culmjs/ui-base'
import { interactivePage } from './chart-interactive.ts'
import { ease } from '../src/blocks/chart-motion.ts'

test('chart-bar-interactive: a click on the other series swaps the panels and plays the rise again in 400 ms on ease', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-interactive-motion-'))
  writeFileSync(join(dir, 'p.html'), interactivePage('first'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 900))
    const read = (js: string) => page.eval<string>(`(() => { const ps = [...document.querySelectorAll('[role=tabpanel]')]; const tabs = [...document.querySelectorAll('[role=tab]')]; ${js} })()`)
    const before = JSON.parse(await read(`return JSON.stringify({ shown: ps.map((p) => getComputedStyle(p).display), sel: tabs.map((t) => t.getAttribute('aria-selected')), names: tabs.map((t) => t.textContent), anim: ps[1].getAnimations().length })`))
    assert.deepEqual(before, { shown: ['block', 'none'], sel: ['true', 'false'], names: ['Desktop', 'Mobile'], anim: 0 })
    await page.eval(`document.querySelectorAll('[role=tab]')[1].click()`)
    const at = async (t: number) => JSON.parse(await read(`const an = ps[1].getAnimations(); an.forEach((a) => { a.pause(); a.currentTime = ${t} }); return JSON.stringify({ shown: ps.map((p) => getComputedStyle(p).display), sel: tabs.map((t) => t.getAttribute('aria-selected')), end: Math.max(...an.map((a) => a.effect.getComputedTiming().endTime)), ty: parseFloat(getComputedStyle(ps[1]).translate.split(' ')[1] || '0') })`)) as { shown: string[]; sel: string[]; end: number; ty: number }
    const mid = await at(200)
    assert.deepEqual(mid.shown, ['none', 'block'])
    assert.deepEqual(mid.sel, ['false', 'true'])
    assert.equal(mid.end, 400, 'the rise lasts 0.4 s')
    const want = 220 * (1 - ease(0.5))
    assert.ok(Math.abs(mid.ty - want) <= 13, `at 200 ms the bars are ${mid.ty.toFixed(1)} px down, ease has ${want.toFixed(1)}`)
    const done = await at(400)
    assert.ok(Math.abs(done.ty) < 0.5, `at 400 ms the bars are in place (${done.ty})`)
  } finally {
    await page.close()
  }
})

test('chart-bar-interactive: the two buttons are a tab list the keyboard reaches: one tab stop, the arrow keys, Home and End choose, each tab is named by its series and the chosen one is announced selected', { timeout: 60_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-interactive-keys-'))
  writeFileSync(join(dir, 'p.html'), interactivePage('first'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 600))
    const state = async () => JSON.parse(await page.eval<string>(`JSON.stringify({ list: document.querySelector('[role=tablist]').tagName, tabs: [...document.querySelectorAll('[role=tab]')].map((t) => [t.textContent, t.getAttribute('aria-selected'), t.tabIndex, !!t.getAttribute('aria-controls')]), focus: document.activeElement.textContent, panel: [...document.querySelectorAll('[role=tabpanel]')].map((p) => [getComputedStyle(p).display, !!p.getAttribute('aria-labelledby')]) })`)) as { tabs: [string, string, number, boolean][]; focus: string; panel: [string, boolean][] }
    const s0 = await state()
    assert.deepEqual(s0.tabs, [['Desktop', 'true', 0, true], ['Mobile', 'false', -1, true]], 'named by the series, the first selected and the only tab stop')
    assert.deepEqual(s0.panel, [['block', true], ['none', true]])
    const key = async (k: string) => { await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k }); await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k }); await new Promise((r) => setTimeout(r, 120)) }
    await page.eval(`document.querySelectorAll('[role=tab]')[0].focus()`)
    await key('ArrowRight')
    let s = await state()
    assert.deepEqual([s.tabs.map((t) => t[1]), s.focus, s.panel.map((p) => p[0])], [['false', 'true'], 'Mobile', ['none', 'block']], 'ArrowRight chooses Mobile and moves the focus to it')
    await key('Home')
    s = await state()
    assert.deepEqual([s.tabs.map((t) => t[1]), s.focus], [['true', 'false'], 'Desktop'], 'Home chooses the first')
    await key('End')
    s = await state()
    assert.deepEqual([s.tabs.map((t) => t[1]), s.focus], [['false', 'true'], 'Mobile'], 'End chooses the last')
  } finally {
    await page.close()
  }
})

test('chart-line-interactive: a click on the other series swaps the panels and the curve is revealed again from the left in 1.5 s on ease', { timeout: 120_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chart-line-motion-'))
  writeFileSync(join(dir, 'p.html'), interactivePage('first', undefined, 'line'))
  const page = await openPage('about:blank', 1280, 900)
  try {
    await page.send('Page.navigate', { url: pathToFileURL(join(dir, 'p.html')).href })
    await new Promise((r) => setTimeout(r, 900))
    await page.eval(`document.querySelectorAll('[role=tab]')[1].click()`)
    const r = JSON.parse(await page.eval<string>(`(() => { const ps = [...document.querySelectorAll('[role=tabpanel]')]; const an = ps[1].getAnimations({ subtree: true }); an.forEach((a) => { a.pause(); a.currentTime = 750 }); const x = an.map((a) => { const t = a.effect.target; return [a.effect.getComputedTiming().endTime, parseFloat(getComputedStyle(t).translate.split(' ')[0]) ] }); return JSON.stringify({ shown: ps.map((p) => getComputedStyle(p).display), n: an.length, x }) })()`)) as { shown: string[]; n: number; x: [number, number][] }
    assert.deepEqual(r.shown, ['none', 'block'])
    assert.ok(r.n >= 2, 'the reveal is two moving boxes')
    assert.equal(Math.max(...r.x.map(([end]) => end)), 1500, 'the reveal lasts 1.5 s')
    // the clip moves in and its content out on CSS ease, as every area and line does (percent of the box, read as chart-motion.spec reads it)
    const p = ease(750 / 1500)
    assert.ok(r.x.some(([, v]) => Math.abs(v + 100 * (1 - p)) <= 2.5), `no box at ${(-100 * (1 - p)).toFixed(1)} % at 750 ms: ${r.x.map((q) => q[1].toFixed(1))}`)
    assert.ok(r.x.some(([, v]) => Math.abs(v - 100 * (1 - p)) <= 2.5), `no box at ${(100 * (1 - p)).toFixed(1)} %: ${r.x.map((q) => q[1].toFixed(1))}`)
  } finally {
    await page.close()
  }
})

test.todo('gap chart-interactive-morph: on a click recharts moves each of the 91 bars from its old height to its new one over 400 ms (ease) and changes the fill at once; the kit swaps to the other series\' panel and its bars rise from the baseline over 400 ms on the same curve: core has no morph between two drawings')
