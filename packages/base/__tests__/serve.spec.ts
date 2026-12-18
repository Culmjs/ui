import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serveDir } from '../src/serve.ts'

/** A raw path, sent as it is: `fetch` and `new URL` remove `..` before they send. */
const get = (port: number, path: string) =>
  new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method: 'GET' }, (res) => {
      let body = ''
      res.on('data', (c) => (body += c))
      res.on('end', () => resolve({ status: res.statusCode!, body }))
    })
    req.on('error', reject)
    req.end()
  })

test('serveDir: serves files under the root, and nothing from outside it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'culm-serve-'))
  const root = join(dir, 'root')
  const secret = 'OUTSIDE-THE-ROOT'
  await mkdir(join(root, 'a'), { recursive: true })
  await writeFile(join(root, 'index.html'), '<p>home</p>')
  await writeFile(join(root, 'a/index.html'), '<p>a</p>')
  await writeFile(join(root, 'a/x.js'), 'x')
  await writeFile(join(dir, 'package.json'), secret) // beside the root, one level up
  const server = await serveDir(root)
  try {
    assert.equal((await get(server.port, '/a/x.js')).body, 'x')
    assert.equal((await get(server.port, '/')).body, '<p>home</p>')
    assert.equal((await get(server.port, '/a/')).body, '<p>a</p>')
    assert.equal((await get(server.port, '/a/x.js?v=1')).body, 'x')
    assert.equal((await get(server.port, '/nope.html')).status, 404)
    // the address the server listens on, not the one the client dialled (that is 127.0.0.1 even when the server listens on every interface)
    assert.equal(server.address, '127.0.0.1', 'the server listens on the loopback address only')
    for (const path of ['/../package.json', '/%2e%2e/package.json', '/a/../../package.json', '/%2e%2e%2fpackage.json', '/a/%2e%2e/%2e%2e/package.json']) {
      const res = await get(server.port, path)
      assert.ok(res.status === 403 || res.status === 404, `${path}: status ${res.status}`)
      assert.notEqual(res.status, 200, path)
      assert.ok(!res.body.includes(secret), `${path} returned a file from outside the root`)
    }
    assert.equal((await get(server.port, '/../package.json')).status, 403)
    assert.equal((await get(server.port, '/%zz')).status, 400, 'a path that does not decode')
  } finally {
    await server.close()
    await rm(dir, { recursive: true, force: true })
  }
})
