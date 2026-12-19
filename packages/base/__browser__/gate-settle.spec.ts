import test from 'node:test'
import assert from 'node:assert/strict'
import { gate } from '../src/index.ts'

// A 1 s fade stands in for a 150 ms one on a busy machine: both outlast the gate's fixed wait, and a shot taken then is mid-fade (whole cells 22,000 px over that never came back).
test('the gate waits for a running transition to end, and not for an endless animation or one a scroll drives', { timeout: 120_000 }, async () => {
  const page = (css: string) => `<!doctype html><style>@keyframes t{to{--x:1}}html{color-scheme:light dark}body{margin:40px;animation:t 2s infinite}i{display:block;width:40px;height:20px;overflow:auto;animation:t linear;animation-timeline:scroll(self)}i::after{content:'';display:block;height:99px}b{display:block;width:80px;height:40px;background:#111}${css}@media(prefers-color-scheme:dark){b{background:#eee}}b:hover{background:#c00}</style><b></b><i></i>`
  const cells = await gate({ reference: page(''), culm: page('b{transition:background 1s linear}'), selector: 'b', states: ['rest', 'hover'] })
  assert.deepEqual(cells.filter((c) => c.over), [])
})
