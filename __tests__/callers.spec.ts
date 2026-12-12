import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { buildSite, createMcpServer, folderMcpOptions, openProject } from '@culmjs/tools'
import { createRegistry } from '@culmjs/core'
import { createSurface, describeSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { kitSite, LOOK, removeSite } from './fixture.ts'

test('folder site: a project with the kit as its plug-in loads and builds', async () => {
  const site = await kitSite()
  try {
    const project = await openProject(site)
    assert.deepEqual(project.plugins.refused, [])
    assert.deepEqual(project.plugins.loaded.map((p) => p.name), ['@culmjs/ui'])
    assert.deepEqual(project.loaded.problems, [])
    const built = await buildSite(project)
    assert.ok(built.ok, JSON.stringify(!built.ok && built.problems))
    const html = await readFile(join(site, 'dist/index.html'), 'utf8')
    for (const s of ['Get started', 'Hello', 'A card on look tokens']) assert.ok(html.includes(s), s)
  } finally {
    await removeSite(site)
  }
})

// An in-memory MCP client over the folder, the way `culm mcp` serves it.
async function serve(site: string) {
  const server = createMcpServer(await folderMcpOptions(site, await openProject(site), undefined, undefined, { local: true }))
  const [a, b] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'test', version: '0' })
  await Promise.all([server.connect(b), client.connect(a)])
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args })
    const text = (r.content as { text: string }[])[0].text
    return { error: r.isError === true, text, json: JSON.parse(text) }
  }
  return { call, close: () => client.close() }
}

test('MCP: catalogue blocks lists the three ids; an insert and a setting change apply', async () => {
  const [kit, bare] = [await kitSite(), await kitSite([])]
  const withKit = await serve(kit)
  const without = await serve(bare)
  try {
    const cat = await withKit.call('catalogue', { what: 'blocks' })
    assert.equal(cat.error, false)
    const rows = cat.json.rows as { block: string }[]
    assert.deepEqual(rows.map((r) => r.block), ['ui.button', 'ui.card', 'ui.dialog'])

    // unknown 3: what the kit adds to the one reply an agent reads to learn the blocks
    const bareText = (await without.call('catalogue', { what: 'blocks' })).text
    const perBlock = Object.fromEntries(rows.map((r) => [r.block, JSON.stringify(r).length]))
    console.log(`SPIKE catalogue blocks: ${bareText.length} chars without the kit, ${cat.text.length} with it (+${cat.text.length - bareText.length}); per block row: ${JSON.stringify(perBlock)}`)
    assert.ok(cat.text.length > bareText.length)

    const rev = (await withKit.call('describe')).json.revision as number
    const home = { page: 'home' }
    const insert = await withKit.call('apply', {
      baseRevision: rev,
      key: 'k1',
      ops: [{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 2, block: 'ui.card', look: 'with-footer', id: 'card2', settings: { title: 'Second' } }],
    })
    assert.equal(insert.error, false, insert.text)
    const change = await withKit.call('apply', {
      baseRevision: insert.json.revision,
      key: 'k2',
      ops: [{ op: 'setBlockSetting', tree: home, id: 'btn1', key: 'variant', value: 'destructive' }],
    })
    assert.equal(change.error, false, change.text)
    const page = await readFile(join(kit, 'pages/home.json'), 'utf8')
    console.log(`SPIKE written page tail: ${page.slice(page.indexOf('"btn1"') - 30)}`)
    assert.ok(page.includes('"card2"') && page.includes('Second'))
    assert.ok(page.includes('destructive'))
  } finally {
    await Promise.all([withKit.close(), without.close()])
    await Promise.all([removeSite(kit), removeSite(bare)])
  }
})

// The surface: a profile that lists two of the three blocks.
const registry = createRegistry()
registry.use(ui)
const profile = { kinds: ['column', 'row', 'text', 'button'], blocks: ['ui.button', 'ui.card'], layout: 'desktop' as const, elements: 40, depth: 8 }
const home = { page: 'home' } as const
const newSurface = () => {
  const made = createSurface({ registry, profile, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  return made.surface
}
const texts = (s: ReturnType<typeof newSurface>) =>
  Object.values(s.snapshot().nodes).flatMap((n) => n.content.filter((c): c is string => typeof c === 'string'))
/** Writes the lines as a stream, the way a model's reply is applied, and asserts every line was accepted. */
const write = (s: ReturnType<typeof newSurface>, lines: string[]) => {
  const stream = s.stream()
  const step = stream.write(lines.join('\n') + '\n')
  stream.close()
  assert.deepEqual(step.lines.filter((l) => !l.ok), [])
}

test('surface: insertBlock and setBlockSetting apply, and the text is drawn', () => {
  const s = newSurface()
  const ops = [
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'ui.card', look: 'plain', id: 'c1' },
    { op: 'setBlockSetting', tree: home, id: 'c1', key: 'title', value: 'Plan' },
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 1, block: 'ui.button', look: 'default', id: 'b1' },
    { op: 'setBlockSetting', tree: home, id: 'b1', key: 'label', value: 'Choose' },
  ] as const
  for (const op of ops) {
    const r = s.apply([op as never])
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  }
  assert.ok(texts(s).includes('Plan') && texts(s).includes('Choose'))
  // the card block's own sample text is not marked `sample`, so a surface draws it untouched
  assert.ok(texts(s).includes('Card description'))
})

test('surface: ui.dialog is refused with surface.overlay, and a block outside profile.blocks with surface.block', () => {
  const s = newSurface()
  const r = s.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'ui.dialog', look: 'default', id: 'd1' } as never])
  assert.ok(!r.ok)
  console.log(`SPIKE dialog refusal: ${JSON.stringify(r.problems)}`)
  assert.ok(r.problems.length > 0)
  for (const p of r.problems) {
    assert.equal(p.code, 'POLICY_VIOLATION')
    assert.equal(p.rule, 'surface.overlay')
    assert.equal(p.message, 'A surface cannot have a layer or a command that opens one.')
  }
  // the profile does not list it: the same insert on a profile with ui.dialog in blocks reaches the overlay rule, without it the block rule comes first
  const narrow = createSurface({ registry, profile: { ...profile, blocks: ['ui.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const b = narrow.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'ui.card', look: 'plain', id: 'c1' } as never])
  assert.ok(!b.ok)
  assert.equal(b.problems[0].rule, 'surface.block')
})

test('surface: the patch carries the look tokens the card uses, light and dark', () => {
  const r = newSurface().apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'ui.card', look: 'plain', id: 'c1' } as never])
  assert.ok(r.ok)
  const css = r.patch.css ?? ''
  for (const t of ['--s-bg-l:#ffffff', '--s-ink-l:#111111', '--s-bg-d:#16151b', '--s-ink-d:#ecebf0']) assert.ok(css.includes(t), t)
  assert.ok(/\.c1\{[^}]*background-color:var\(--s-bg\);color:var\(--s-ink\)/.test(css))
  assert.ok(css.includes('.s-scheme-dark'))
})

test('surface: describeSurface lists only profile.blocks, and each block costs the model prompt these characters', () => {
  const d = describeSurface(registry, profile)
  assert.ok(d.ok)
  console.log(`SPIKE describeSurface (${d.text.length} chars):\n${d.text}`)
  assert.ok(d.text.includes('- ui.button (looks: default)') && d.text.includes('- ui.card (looks: plain, with-footer)'))
  assert.ok(!d.text.includes('ui.dialog'), 'a block outside profile.blocks is not listed')
  const lens = Object.fromEntries(
    [[], ['ui.button'], ['ui.card'], ['ui.button', 'ui.card']].map((blocks) => {
      const r = describeSurface(registry, { ...profile, blocks })
      assert.ok(r.ok)
      return [blocks.join('+') || 'none', r.text.length]
    }),
  )
  console.log(`SPIKE describeSurface length by profile.blocks: ${JSON.stringify(lens)}`)
})

test('surface sample text: lines and characters to show a card with a title, a description and a button', () => {
  const kit = [
    { op: 'insertBlock', parent: 'homeroot', index: 0, block: 'ui.card', look: 'plain', id: 'c1' },
    { op: 'setBlockSetting', id: 'c1', key: 'title', value: 'Plan' },
    { op: 'setBlockSetting', id: 'c1', key: 'description', value: 'Pick one' },
    { op: 'insertBlock', parent: 'c1.content', index: 1, block: 'ui.button', look: 'default', id: 'b1' },
    { op: 'setBlockSetting', id: 'b1', key: 'label', value: 'Choose' },
  ].map((o) => JSON.stringify(o))
  // no setting reaches the card's body text, so without this line "Card content" stays in the card
  const removeBody = JSON.stringify({ op: 'remove', id: 'c1.body' })
  const card = (styled: boolean) => ({
    id: 'c1',
    kind: 'column',
    ...(styled && { style: { base: { surface: 'card', bg: 'bg', color: 'ink', padding: 24, gap: 8 } } }),
    children: [
      { id: 't1', kind: 'text', props: { level: 'h3', runs: [{ text: 'Plan' }] }, ...(styled && { style: { base: { size: 24, weight: 600 } } }) },
      { id: 'd1', kind: 'text', props: { runs: [{ text: 'Pick one' }] }, ...(styled && { style: { base: { size: 14, color: 'muted' } } }) },
      { id: 'b1', kind: 'button', props: { label: 'Choose' }, ...(styled && { style: { base: { surface: 'button', weight: 500, bg: 'brand', color: 'on-accent', size: 14, padding: [8, 16, 8, 16] } } }) },
    ],
  })
  const add = (node: object) => JSON.stringify({ op: 'add', parent: 'homeroot', index: 0, node })
  const cases: Record<string, string[]> = {
    'kit, card keeps "Card content"': kit,
    'kit, body removed': [...kit, removeBody],
    'plain add, one nested line, bare': [add(card(false))],
    'plain add, one nested line, styled like the kit': [add(card(true))],
  }
  const shown: Record<string, string[]> = {}
  for (const [name, lines] of Object.entries(cases)) {
    const s = newSurface()
    write(s, lines)
    shown[name] = texts(s)
    console.log(`SPIKE sample text: ${name}: ${lines.length} lines, ${lines.join('\n').length} chars, shows ${JSON.stringify(shown[name])}`)
    if (name === 'kit, body removed' || name.startsWith('plain')) assert.deepEqual(shown[name], ['Plan', 'Pick one', 'Choose'])
  }
  assert.ok(shown['kit, card keeps "Card content"'].includes('Card content'))
  console.log(`SPIKE kit lines:\n${[...kit, removeBody].join('\n')}\nSPIKE plain line:\n${add(card(true))}`)

  // the outline spelling cannot place a dotted block id at all
  const s = newSurface()
  const stream = s.stream({ spelling: 'outline' })
  const step = stream.write('&ui.card.c1 plain\n')
  const last = stream.close()
  const bad = [...step.lines, ...last.lines].find((l) => !l.ok)
  assert.ok(bad && !bad.ok)
  console.log(`SPIKE outline &ui.card.c1: ${JSON.stringify(bad.problems)}`)
})
