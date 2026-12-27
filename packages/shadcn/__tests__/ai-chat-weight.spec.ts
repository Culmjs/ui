import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compilePage, createRegistry, insertBlock } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import { makePlugin } from '../src/index.ts'
import { buildKit, CULM, REPO } from './fixture.ts'

// shadcn.ai.chat keeps everything shadcn shows and is over core's 16,000 B css ceiling (ruling 2026-12-22): it names the number to set. 32,000 = the thread look on a `culm init` site in Rhea (27,271 B, the largest of the three styles) plus 4,000 for the author's page, rounded up.
const LIMIT = 32000
const SAYS = `Set limits.css to ${LIMIT} in culm.json`

test('ai chat: the guide, the README and SOURCE.md name the number', async () => {
  for (const s of ['new-york', 'nova', 'rhea'] as const) {
    const guide = makePlugin(s).blocks!.find((b) => b.id === 'shadcn.ai.chat')!.guide!
    assert.ok(guide.includes(SAYS) && guide.length <= 500, `${s}: ${guide.length}`)
  }
  for (const f of ['../README.md', '../../base/gate/reference/SOURCE.md']) assert.ok((await readFile(new URL(f, import.meta.url), 'utf8')).includes(`shadcn.ai.chat: set limits.css to ${LIMIT} in culm.json`), f)
})

// the number is measured: the largest of the three styles' thread on a `culm init` home page, plus 4,000 for the author's page, rounded up
test('ai chat: the named number is the largest of the three styles on a new site plus 4,000, rounded up', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ai-chat-size-'))
  try {
    execFileSync('node', [CULM, 'init', join(dir, 's')], { stdio: 'pipe' })
    const doc = (await openProject(join(dir, 's'))).loaded.doc!
    const sizes = (['new-york', 'nova', 'rhea'] as const).map((s) => {
      const reg = createRegistry()
      reg.use(makePlugin(s))
      const chat = insertBlock(reg, 'shadcn.ai.chat', 'thread', 'c1')
      assert.ok(chat.ok)
      const site = structuredClone(doc)
      const home = site.pages.find((p) => p.id === 'home')!
      home.root.children = [...(home.root.children ?? []), chat.root]
      const page = compilePage(site, 'home', { registry: reg })
      assert.ok(page.ok)
      return page.css.length
    })
    assert.equal(Math.ceil((Math.max(...sizes) + 4000) / 1000) * 1000, LIMIT, sizes.join(', '))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// the real build of a new site with the thread on its home page, in Rhea (the largest, and the one style shadcn shows the chat in)
test('gap ai-chat-css-ceiling: a new site with the thread builds with the named limits.css and is refused without', async () => {
  buildKit()
  const dir = await mkdtemp(join(tmpdir(), 'ai-chat-fit-'))
  try {
    const site = join(dir, 'site')
    execFileSync('node', [CULM, 'init', site], { stdio: 'pipe' })
    await mkdir(join(site, 'node_modules/@culmjs'), { recursive: true })
    await symlink(REPO, join(site, 'node_modules/@culmjs/ui-shadcn'))
    const reg = createRegistry()
    reg.use(makePlugin('rhea'))
    const chat = insertBlock(reg, 'shadcn.ai.chat', 'thread', 'c1')
    assert.ok(chat.ok)
    const file = join(site, 'pages/home.json')
    // `culm init` writes commented json: the comment lines go
    const json = async (f: string) => JSON.parse((await readFile(f, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
    const home = await json(file)
    home.root.children.push(chat.root)
    await writeFile(file, JSON.stringify(home))
    const config = await json(join(site, 'culm.json'))
    const build = async (limits?: { css: number }) => {
      await writeFile(join(site, 'culm.json'), JSON.stringify({ ...config, plugins: ['@culmjs/ui-shadcn/rhea'], ...(limits ? { limits } : {}) }))
      return spawnSync('node', [CULM, 'build'], { cwd: site, encoding: 'utf8' })
    }
    const without = await build()
    assert.notEqual(without.status, 0)
    assert.match(without.stdout + without.stderr, /RESOURCE_LIMIT_EXCEEDED|bytes of CSS/i)
    const named = await build({ css: LIMIT })
    assert.equal(named.status, 0, named.stdout + named.stderr)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
