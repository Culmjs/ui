// Named gaps of the charts that are core's to close (SOURCE.md): each test fails when it does.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import ui from '../src/index.ts'
// core does not export it: what `culm check` asks before it lets an allow cover a finding
import { isAsInserted } from '../../../node_modules/@culmjs/core/dist/registry/block.js'
import { buildKit, CULM, LOOK, REPO } from './fixture.ts'

test('gap chart-table-name: the data table has no caption and no row headers', () => {
  const registry = createRegistry()
  registry.use(ui)
  const r = insertBlock(registry, 'shadcn.chart-bar-multiple', 'default', 'c1')
  assert.ok(r.ok)
  const site = emptySite('Ada', LOOK)
  site.pages[0].root.children = [r.root]
  const c = compilePage(site, 'home', { registry })
  assert.ok(c.ok)
  const html = JSON.stringify(c)
  assert.ok(html.includes('<table'))
  assert.ok(!html.includes('<caption') && (html.match(/<th[ >]/g) ?? []).length === 3, 'only the three cells of the head row are headers')
})

test('gap chart-data-page-file: unreadable data in a page file stops the project from opening', async () => {
  buildKit()
  const dir = await mkdtemp(join(tmpdir(), 'chart-gap-'))
  try {
    const site = join(dir, 's')
    execFileSync('node', [CULM, 'init', site], { stdio: 'pipe' })
    await mkdir(join(site, 'node_modules/@culmjs'), { recursive: true })
    await symlink(REPO, join(site, 'node_modules/@culmjs/ui-shadcn'))
    for (const n of ['core', 'tools']) await symlink(join(REPO, '../../node_modules/@culmjs', n), join(site, 'node_modules/@culmjs', n))
    const jsonc = async (f: string) => JSON.parse((await readFile(f, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))
    await writeFile(join(site, 'culm.json'), JSON.stringify({ ...(await jsonc(join(site, 'culm.json'))), plugins: ['@culmjs/ui-shadcn'] }))
    const home = await jsonc(join(site, 'pages/home.json'))
    home.root.children.push({ id: 'c1', block: 'shadcn.chart-bar-multiple', data: 'A,1\nB,x y' })
    await writeFile(join(site, 'pages/home.json'), JSON.stringify(home))
    await assert.rejects(openProject(site), /Line 2.*"x y" is not a number/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('gap chart-interactive-select: nothing says which item of a chart card\'s Select is chosen, only its drawn check', () => {
  const registry = createRegistry()
  registry.use(ui)
  for (const block of ['shadcn.chart-pie-interactive', 'shadcn.chart-area-interactive']) {
    const r = insertBlock(registry, block, 'default', 'c1')
    assert.ok(r.ok)
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = [r.root]
    const c = compilePage(site, 'home', { registry })
    assert.ok(c.ok)
    const markup = c.html.replace(/<(style|script)\b[\s\S]*?<\/\1>/g, '')
    assert.ok(markup.includes('popover') && !/aria-checked|aria-selected|aria-current|menuitemradio|role="option"/.test(markup), block)
  }
})

test('gap chart-edited-allows: a chart a settings function redrew is not as inserted, so `culm check` reports the findings shadcn\'s own colours and layers give', () => {
  const registry = createRegistry()
  registry.use(ui)
  // the author's own numbers, names and footer words too; a title or a shown table (core's actions) do not
  for (const [block, key, value] of [['shadcn.chart-line-dots', 'trend', 'down'], ['shadcn.chart-pie-interactive', 'active', 'row3'], ['shadcn.chart-line-dots', 'data', 'A,1\nB,2'], ['shadcn.chart-line-dots', 'names', 'Guests'], ['shadcn.chart-line-dots', 'footer1', 'Up']]) {
    const r = insertBlock(registry, block, 'default', 'c1')
    assert.ok(r.ok)
    assert.equal(isAsInserted(registry, r.root), true)
    const a = applySetting(registry, r.root, key, value)
    assert.ok(a.ok)
    assert.equal(isAsInserted(registry, a.root), false, `${block} ${key}`)
  }
  const r = insertBlock(registry, 'shadcn.chart-line-dots', 'default', 'c1')
  assert.ok(r.ok)
  for (const [key, value] of [['title', 'x'], ['table', 'show']]) {
    const a = applySetting(registry, r.root, key, value)
    assert.ok(a.ok)
    assert.equal(isAsInserted(registry, a.root), true, key)
  }
})
