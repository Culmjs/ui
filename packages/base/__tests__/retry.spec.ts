import test from 'node:test'
import assert from 'node:assert/strict'
import { retryUntil } from '../src/chrome.ts'

test('retryUntil asks again after a failure and returns the first answer', async () => {
  let calls = 0
  const got = await retryUntil(async () => {
    if (++calls <= 2) throw new Error('fetch failed')
    return 'ok'
  }, Date.now() + 5_000, 1)
  assert.deepEqual([got, calls], ['ok', 3])
})

test('retryUntil gives up at the deadline and throws the last failure as it was', async () => {
  let calls = 0
  await assert.rejects(
    retryUntil(async () => { throw new Error(`DevTools socket failed ${++calls}`) }, Date.now() + 50, 10),
    (e: Error) => e.message === `DevTools socket failed ${calls}` && calls > 1,
  )
})
