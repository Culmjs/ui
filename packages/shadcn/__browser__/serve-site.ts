// A host that serves `/two` as `/two/index.html`, as a site's host does: a change of page in place fetches the address as linked.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'

export async function serveSite(dist: string) {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname
    const js = path.endsWith('.js')
    try {
      const body = await readFile(join(dist, js ? path : join(path, 'index.html')))
      res.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html; charset=utf-8' }).end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  return { port: (server.address() as AddressInfo).port, close: () => new Promise((r) => (server.closeAllConnections(), server.close(r))) }
}
