// review I1, C3: "fits" is measured on a new site (`culm init`: its header, footer and text styles), not on a bare page, and the `limits.css` numbers the guides name come from here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildSite, openProject } from '@culmjs/tools'
import ui from '../src/index.ts'
import { buildKit, CULM, REPO } from './fixture.ts'

const jsonc = async (f: string) => JSON.parse((await readFile(f, 'utf8')).replace(/^\s*\/\/.*$/gm, ''))

type Block = string | { block: string; data: string }
async function problems(blocks: Block[], limit: number, look?: string): Promise<unknown[]> {
  buildKit()
  const dir = await mkdtemp(join(tmpdir(), 'chart-fit-'))
  try {
    execFileSync('node', [CULM, 'init', join(dir, 's')], { stdio: 'pipe' })
    const site = join(dir, 's')
    await mkdir(join(site, 'node_modules/@culmjs'), { recursive: true })
    await symlink(REPO, join(site, 'node_modules/@culmjs/ui-shadcn'))
    for (const n of ['core', 'tools']) await symlink(join(REPO, '../../node_modules/@culmjs', n), join(site, 'node_modules/@culmjs', n))
    await writeFile(join(site, 'culm.json'), JSON.stringify({ ...(await jsonc(join(site, 'culm.json'))), plugins: ['@culmjs/ui-shadcn'], limits: { css: limit } }))
    if (look) await writeFile(join(site, 'site.json'), JSON.stringify({ ...(await jsonc(join(site, 'site.json'))), look: ui.looks!.find((l) => l.id === look) }))
    const home = await jsonc(join(site, 'pages/home.json'))
    home.root.children.push(...blocks.map((b, i) => ({ id: `c${i + 1}`, ...(typeof b === 'string' ? { block: `shadcn.${b}` } : b) })))
    await writeFile(join(site, 'pages/home.json'), JSON.stringify(home))
    const built = await buildSite(await openProject(site))
    return built.ok ? [] : built.problems
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const PIE6: Block = { block: 'shadcn.chart-pie-interactive', data: 'Jan,1\nFeb,2\nMar,3\nApr,4\nMay,5\nJun,6' }
// the gray Look weighs the most
for (const b of [PIE6, 'chart-area-interactive', 'chart-bar-interactive', 'chart-line-interactive'] as Block[]) {
  test(`${typeof b === 'string' ? b : `${b.block} with 6 rows`} alone builds on a new site at limits.css 22000`, async () => assert.deepEqual(await problems([b], 22000, 'shadcn-gray'), []))
}
test('the two heaviest charts build together at limits.css 32000', async () => assert.deepEqual(await problems([PIE6, 'chart-area-interactive'], 32000, 'shadcn-gray'), []))
test('three ordinary charts, the heaviest, build at limits.css 22000', async () => assert.deepEqual(await problems(['chart-area-legend', 'chart-line-dots-colors', 'chart-line-label-custom'], 22000, 'shadcn-gray'), []))
// the gap behind those numbers (review I1): at core's own 16,000 B the pie and area cards do not build on a new site; when one does, its guide asks for too much
for (const b of [PIE6, 'chart-area-interactive'] as Block[]) {
  test(`gap page-css-ceiling: ${typeof b === 'string' ? b : `${b.block} with 6 rows`} alone is refused on a new site at core's 16000`, async () => assert.notDeepEqual(await problems([b], 16000), []))
}
// the bar and line cards build alone at core's own limit, in the heaviest Look; beside the heaviest chart they need 32000 at most
for (const b of ['chart-bar-interactive', 'chart-line-interactive']) {
  test(`${b} alone builds on a new site at core's 16000, and with chart-pie-interactive at 32000`, async () => {
    assert.deepEqual(await problems([b], 16000, 'shadcn-gray'), [])
    assert.deepEqual(await problems([b, PIE6], 32000, 'shadcn-gray'), [])
  })
}
