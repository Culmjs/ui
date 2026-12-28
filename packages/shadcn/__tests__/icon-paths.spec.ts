import test from 'node:test'
import assert from 'node:assert/strict'
import { makePlugin } from '../src/index.ts'
import { LUCIDE_SVG, toPath } from '../src/blocks/lucide.ts'
import { STYLES } from '../src/styles/index.ts'

// A `d` the browser cannot parse is cut off at the fault and reported on the console: the icon loses its tail and nothing else says so.
// The grammar is SVG's path data, read command by command: how many numbers each takes, the two arc flags as single digits, and a moveto first.
const ARGS: Record<string, string> = { m: 'nn', l: 'nn', h: 'n', v: 'n', c: 'nnnnnn', s: 'nnnn', q: 'nnnn', t: 'nn', a: 'nnnffnn', z: '' }
// SVG's grammar: no number ends in a point, one comma at most between two numbers and none after a command
const NUMBER = /\s*(?:,\s*)?([-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?)/iy
const FIRST = /\s*([-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?)/iy
const FLAG = /\s*(?:,\s*)?([01])/y
const COMMAND = /\s*([mlhvcsqtaz])/iy

/** where the path stops being readable, or -1 */
function fault(d: string): number {
  let at = 0
  const read = (re: RegExp) => {
    re.lastIndex = at
    const m = re.exec(d)
    if (m) at = re.lastIndex
    return m?.[1]
  }
  if (!/^\s*m/i.test(d)) return 0
  while (d.slice(at).trim()) {
    const cmd = read(COMMAND)?.toLowerCase()
    if (cmd === undefined) return at
    const args = ARGS[cmd]
    // a command repeats as long as numbers follow
    let first = true
    do {
      for (const a of args) {
        if (read(a === 'f' ? FLAG : first ? FIRST : NUMBER) === undefined) return at
        first = false
      }
      NUMBER.lastIndex = at
    } while (args && NUMBER.test(d))
  }
  return -1
}

const report = (from: string, d: string) => {
  const at = fault(d)
  return at < 0 ? [] : [`${from}: at ${at} of "${d.slice(Math.max(0, at - 20), at + 20)}"`]
}

test('the reader of path data finds the faults a browser finds', () => {
  for (const good of ['M0 0l1 1z', 'M17.945 17.945l.43 2.505', 'm1-1.5.5.5a2 2 0 011 1', 'M2 2L1e-3 4h5v-5']) assert.equal(fault(good), -1, good)
  for (const bad of ['M17.945 17.945.43l 2.505', 'M2 2la1 1 0 0 1 1 1', 'L1 1', 'M1', 'M0 0a1 1 0 2 0 1 1', 'M1. 2L3 4', 'M,1 1', 'M1,,1']) assert.notEqual(fault(bad), -1, bad)
})

test('every lucide drawing the kit ships parses as a path', () => {
  assert.deepEqual(Object.entries(LUCIDE_SVG).flatMap(([name, svg]) => report(name, toPath(svg))), [])
})

test('every path shape in every block, look and style parses', () => {
  const bad: string[] = []
  let paths = 0
  const walk = (from: string, v: unknown) => {
    if (!v || typeof v !== 'object') return
    const o = v as { type?: unknown; d?: unknown }
    if (o.type === 'path' && typeof o.d === 'string') {
      paths++
      bad.push(...report(from, o.d))
    }
    for (const [k, child] of Object.entries(v)) walk(`${from}/${(child as { id?: string } | null)?.id ?? k}`, child)
  }
  for (const style of STYLES) for (const block of makePlugin(style).blocks!) walk(`${style} ${block.id}`, block.looks)
  console.log(`${paths} path shapes read`)
  assert.ok(paths > 0)
  assert.deepEqual([...new Set(bad)].slice(0, 20), [], `${bad.length} faults`)
})
