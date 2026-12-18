import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, resolve, sep } from 'node:path'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** Serve the files under `root` over http, on 127.0.0.1 and a free port. A path that leaves `root` is a 403 (symlinks are followed: serve a folder you made). It returns the port and the address it is bound to. */
export async function serveDir(root: string): Promise<{ port: number; address: string; close: () => Promise<void> }> {
  const rootAbs = resolve(root)
  const server = createServer(async (req, res) => {
    let path: string
    try {
      path = decodeURIComponent((req.url ?? '/').split('?')[0].split('#')[0])
    } catch {
      return void res.writeHead(400).end('bad path')
    }
    if (path.includes('\0')) return void res.writeHead(400).end('bad path')
    if (path.endsWith('/')) path += 'index.html'
    const file = resolve(rootAbs, '.' + path)
    if (file !== rootAbs && !file.startsWith(rootAbs + sep)) return void res.writeHead(403).end('forbidden')
    try {
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch {
      res.writeHead(404).end('not found')
    }
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  const bound = server.address() as AddressInfo
  return { port: bound.port, address: bound.address, close: () => new Promise<void>((ok) => (server.closeAllConnections(), server.close(() => ok()))) }
}
