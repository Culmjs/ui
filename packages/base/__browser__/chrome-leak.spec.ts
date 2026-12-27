// A Chrome that hangs at start (no port, SIGTERM ignored) must not outlive the driver. No real Chrome runs here: a shell script stands in.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = await mkdtemp(join(tmpdir(), 'culm-leak-'))
const PIDS = join(dir, 'pids')
await writeFile(join(dir, 'chrome'), `#!/bin/sh\ntrap '' TERM\necho $$ >> '${PIDS}'\nexec sleep 60\n`, { mode: 0o755 })
process.env.CULM_CHROME = join(dir, 'chrome')
const { openPage } = await import('../src/chrome.ts')

const pids = async () => (await readFile(PIDS, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(Number)
const alive = (pid: number) => {
  try {
    return process.kill(pid, 0)
  } catch {
    return false
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
after(async () => {
  for (const p of await pids()) if (alive(p)) process.kill(p, 'SIGKILL')
  await rm(dir, { recursive: true, force: true })
})

test('both launches of a Chrome that never writes its port are stopped when openPage gives up', { timeout: 60_000 }, async () => {
  await assert.rejects(openPage('about:blank', 100, 100, 3000), /did not open a DevTools port/)
  const launched = await pids()
  assert.equal(launched.length, 2)
  assert.deepEqual(launched.filter(alive), [])
})

test('a node process that gets SIGTERM while Chrome starts takes its Chrome with it', { timeout: 60_000 }, async () => {
  await writeFile(PIDS, '')
  const src = new URL('../src/chrome.ts', import.meta.url).href
  const child = spawn(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', `await (await import('${src}')).openPage('about:blank', 100, 100)`], { stdio: 'ignore' })
  for (let i = 0; i < 300 && !(await pids()).length; i++) await wait(100)
  const [chrome] = await pids()
  assert.ok(chrome, 'the child launched its Chrome')
  child.kill('SIGTERM')
  await new Promise((r) => child.once('exit', r))
  for (let i = 0; i < 50 && alive(chrome); i++) await wait(100)
  assert.equal(alive(chrome), false)
})
