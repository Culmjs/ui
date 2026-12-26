import { spawnSync } from 'node:child_process'
import { blocksSite, CULM, removeSite } from '../__tests__/fixture.ts'
const block = process.argv[2]
const site = await blocksSite([{ block, id: 'c1' }] as never)
const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 300_000 })
console.log(r.stdout.slice(0, 300)); console.log(r.stderr.split('\n').filter((l) => l.startsWith('pages/')).slice(0, 12).join('\n'))
await removeSite(site)
