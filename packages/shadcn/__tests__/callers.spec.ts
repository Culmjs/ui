import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { buildSite, createMcpServer, folderMcpOptions, openProject } from '@culmjs/tools'
import { createRegistry, type Node } from '@culmjs/core'
import { createSurface, describeSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { cardBlock } from '../src/blocks/card.ts'
import { kitSite, LOOK, removeSite } from './fixture.ts'

test('folder site: a project with the kit as its plug-in loads and builds', async () => {
  const site = await kitSite()
  try {
    const project = await openProject(site)
    assert.deepEqual(project.plugins.refused, [])
    assert.deepEqual(project.plugins.loaded.map((p) => p.name), ['@culmjs/ui-shadcn'])
    assert.deepEqual(project.loaded.problems, [])
    const built = await buildSite(project)
    assert.ok(built.ok, JSON.stringify(!built.ok && built.problems))
    const html = await readFile(join(site, 'dist/index.html'), 'utf8')
    for (const s of ['Get started', 'Hello', 'A card on look tokens', 'Default', '<aside', 'This is a destructive notice.']) assert.ok(html.includes(s), s)
  } finally {
    await removeSite(site)
  }
})

// An in-memory MCP client over the folder, the way `culm mcp` serves it.
async function serve(site: string, jsonOps = false) {
  const options = await folderMcpOptions(site, await openProject(site), undefined, undefined, { local: true })
  // `culm mcp` serves jsonOps unless --full is given
  const server = createMcpServer(jsonOps ? { ...options, jsonOps } : options)
  const [a, b] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'test', version: '0' })
  await Promise.all([server.connect(b), client.connect(a)])
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args })
    const text = (r.content as { text: string }[])[0].text
    return { error: r.isError === true, text, json: JSON.parse(text) }
  }
  return { call, tools: async () => (await client.listTools()).tools.map((t) => t.name), close: () => client.close() }
}

test('MCP --full: catalogue blocks lists every id in order; an insert and a setting change apply', async () => {
  const [kit, bare] = [await kitSite(), await kitSite([])]
  const withKit = await serve(kit)
  const without = await serve(bare)
  try {
    const cat = await withKit.call('catalogue', { what: 'blocks' })
    assert.equal(cat.error, false)
    const first = cat.json as { rows: { block: string }[]; cut: boolean; cursor?: string }
    // a reply is at most READ_CAP (core tools mcp/server.ts) and says so: `cut: true` and a `cursor` for the rest; the agent passes the cursor back and reads on until a reply has none
    assert.equal(first.cut, true, 'the first reply says there is more')
    assert.equal(typeof first.cursor, 'string', 'and gives the cursor')
    const rows: { block: string }[] = [...first.rows]
    let more = first
    while (more.cursor !== undefined) {
      more = (await withKit.call('catalogue', { what: 'blocks', cursor: more.cursor })).json as typeof first
      rows.push(...more.rows)
    }
    assert.equal(more.cut, false, 'the last reply says there is no more')
    assert.deepEqual(rows.filter((r) => !r.block).map((r) => (r as { island?: string }).island), ['shadcn-scrollbar', 'shadcn-calendar', 'shadcn-date-picker', 'shadcn-date-presets', 'shadcn-date-input', 'shadcn-combobox', 'shadcn-command', 'shadcn-context-menu', 'shadcn-input-otp', 'shadcn-resizable', 'shadcn-data-table', 'shadcn-message-replay', 'shadcn-message-scroller', 'shadcn-select'], 'the kit\'s modules are listed after its blocks')
    assert.deepEqual(rows.filter((r) => r.block).map((r) => r.block), ['shadcn.accordion', 'shadcn.alert', 'shadcn.alert-dialog', 'shadcn.aspect-ratio', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.badge', 'shadcn.breadcrumb', 'shadcn.bubble', 'shadcn.button', 'shadcn.button-group', 'shadcn.calendar', 'shadcn.card', 'shadcn.carousel', 'shadcn.date-picker', 'shadcn.chart', 'shadcn.chart-area-default', 'shadcn.chart-bar-multiple', 'shadcn.chart-line-dots', 'shadcn.chart-pie-donut-text', 'shadcn.chart-radar-default', 'shadcn.chart-radial-simple', 'shadcn.chart-tooltip-default', 'shadcn.chart-bar-default', 'shadcn.chart-line-default', 'shadcn.chart-pie-donut', 'shadcn.chart-pie-simple', 'shadcn.chart-pie-separator-none', 'shadcn.chart-bar-label', 'shadcn.chart-line-label', 'shadcn.chart-tooltip-indicator-line', 'shadcn.chart-tooltip-indicator-none', 'shadcn.chart-tooltip-label-none', 'shadcn.chart-tooltip-label-custom', 'shadcn.chart-tooltip-label-formatter', 'shadcn.chart-pie-legend', 'shadcn.chart-pie-label', 'shadcn.chart-pie-label-custom', 'shadcn.chart-pie-label-list', 'shadcn.chart-bar-stacked', 'shadcn.chart-line-label-custom', 'shadcn.chart-area-linear', 'shadcn.chart-area-step', 'shadcn.chart-line-linear', 'shadcn.chart-line-step', 'shadcn.chart-line-multiple', 'shadcn.chart-area-stacked', 'shadcn.chart-area-stacked-expand', 'shadcn.chart-area-gradient', 'shadcn.chart-area-legend', 'shadcn.chart-bar-active', 'shadcn.chart-bar-negative', 'shadcn.chart-line-dots-colors', 'shadcn.chart-bar-horizontal', 'shadcn.chart-bar-mixed', 'shadcn.chart-bar-label-custom', 'shadcn.chart-area-icons', 'shadcn.chart-line-dots-custom', 'shadcn.chart-pie-donut-active', 'shadcn.chart-pie-stacked', 'shadcn.chart-tooltip-icons', 'shadcn.chart-tooltip-formatter', 'shadcn.chart-tooltip-advanced', 'shadcn.chart-area-axes', 'shadcn.chart-bar-interactive', 'shadcn.chart-line-interactive', 'shadcn.chart-area-interactive', 'shadcn.chart-pie-interactive', 'shadcn.chart-radar-grid-none', 'shadcn.chart-radar-grid-circle', 'shadcn.chart-radar-grid-circle-fill', 'shadcn.chart-radar-grid-circle-no-lines', 'shadcn.chart-radar-grid-custom', 'shadcn.chart-radar-grid-fill', 'shadcn.chart-radar-dots', 'shadcn.chart-radar-lines-only', 'shadcn.chart-radar-multiple', 'shadcn.chart-radar-legend', 'shadcn.chart-radar-icons', 'shadcn.chart-radar-label-custom', 'shadcn.chart-radar-radius', 'shadcn.chart-radial-grid', 'shadcn.chart-radial-label', 'shadcn.chart-radial-text', 'shadcn.chart-radial-shape', 'shadcn.chart-radial-stacked', 'shadcn.checkbox', 'shadcn.collapsible', 'shadcn.combobox', 'shadcn.command', 'shadcn.dialog', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.empty', 'shadcn.field', 'shadcn.field-layout', 'shadcn.field-separator', 'shadcn.field-text', 'shadcn.form', 'shadcn.input', 'shadcn.input-group', 'shadcn.item', 'shadcn.item-group', 'shadcn.label', 'shadcn.kbd', 'shadcn.marker', 'shadcn.menubar', 'shadcn.message', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.spinner', 'shadcn.progress', 'shadcn.radio-group', 'shadcn.native-select', 'shadcn.scroll-area', 'shadcn.select', 'shadcn.navigation-menu', 'shadcn.pagination', 'shadcn.slider', 'shadcn.switch', 'shadcn.sonner', 'shadcn.table', 'shadcn.data-table', 'shadcn.message-scroller', 'shadcn.textarea', 'shadcn.toast', 'shadcn.typography', 'shadcn.tabs', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire', 'shadcn.dropdown-menu', 'shadcn.context-menu', 'shadcn.resizable', 'shadcn.input-otp', 'shadcn.hover-card', 'shadcn.popover', 'shadcn.tooltip', 'shadcn.login-01', 'shadcn.login-02', 'shadcn.login-03', 'shadcn.login-04', 'shadcn.login-05', 'shadcn.signup-01', 'shadcn.signup-02', 'shadcn.signup-03', 'shadcn.signup-04', 'shadcn.signup-05', 'shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-14', 'shadcn.sidebar-13', 'shadcn.sidebar-10', 'shadcn.sidebar-09', 'shadcn.sidebar-11', 'shadcn.sidebar-16', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.reasoning', 'shadcn.ai.sources', 'shadcn.ai.suggestion', 'shadcn.ai.tool', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat'])

    // unknown 3: what the kit adds to the one reply an agent reads to learn the blocks
    const bareText = (await without.call('catalogue', { what: 'blocks' })).text
    const perBlock = Object.fromEntries(rows.flatMap((r) => (r.block ? [[r.block, JSON.stringify(r).length]] : [])))
    console.log(`SPIKE catalogue blocks: ${bareText.length} chars without the kit, ${cat.text.length} with it (+${cat.text.length - bareText.length}); per block row: ${JSON.stringify(perBlock)}`)
    assert.ok(cat.text.length > bareText.length)

    const rev = (await withKit.call('describe')).json.revision as number
    const home = { page: 'home' }
    const insert = await withKit.call('apply', {
      baseRevision: rev,
      key: 'k1',
      ops: [{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 2, block: 'shadcn.card', look: 'with-footer', id: 'card2', settings: { title: 'Second' } }],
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

test('MCP default profile (what `culm mcp` serves without --full): no catalogue and no block operation, so the kit is not reachable', async () => {
  const site = await kitSite()
  const mcp = await serve(site, true)
  try {
    const tools = await mcp.tools()
    console.log(`SPIKE default MCP profile tools: ${tools.join(', ')}`)
    assert.ok(!tools.includes('catalogue') && !tools.includes('apply'))
    const cat = await mcp.call('catalogue', { what: 'blocks' })
    assert.equal(cat.error, true)
    const rev = (await mcp.call('describe')).json.revision as number
    const w = await mcp.call('write', { baseRevision: rev, page: 'home', ops: [{ op: 'insertBlock', parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'card9' }] })
    console.log(`SPIKE default MCP write insertBlock: ${w.text}`)
    assert.equal(w.error, true)
    assert.equal(w.json.problems[0].code, 'INVALID_OPERATION')
  } finally {
    await mcp.close()
    await removeSite(site)
  }
})

// The surface: a profile that lists two of the three blocks.
const registry = createRegistry()
registry.use(ui)
const profile = { kinds: ['column', 'row', 'text', 'button'], blocks: ['shadcn.button', 'shadcn.card'], layout: 'desktop' as const, elements: 40, depth: 8 }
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
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'c1' },
    { op: 'setBlockSetting', tree: home, id: 'c1', key: 'title', value: 'Plan' },
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 1, block: 'shadcn.button', look: 'default', id: 'b1' },
    { op: 'setBlockSetting', tree: home, id: 'b1', key: 'label', value: 'Choose' },
  ] as const
  for (const op of ops) {
    const r = s.apply([op as never])
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
  }
  assert.ok(texts(s).includes('Plan') && texts(s).includes('Choose'))
  // pins defect: the card's sample text is drawn in a surface (not marked `sample`); flip when Phase 2 fixes it
  assert.ok(texts(s).includes('Card description'))
})

test('surface: shadcn.dialog is refused for its layer and the commands (surface.overlay; its hidden body is an optional part, absent), and a block outside profile.blocks with surface.block', () => {
  const s = newSurface()
  const r = s.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.dialog', look: 'default', id: 'd1' } as never])
  assert.ok(!r.ok)
  console.log(`SPIKE dialog refusal: ${JSON.stringify(r.problems)}`)
  assert.ok(r.problems.length > 0)
  for (const p of r.problems) assert.equal(p.code, 'POLICY_VIOLATION')
  // the body form is an optional part, absent at first (it was a hidden `required: false` form, which a surface batch cannot make: ops/plan.ts:369), so what refuses the dialog is its layer and the commands that open and close it (dialog.spec.ts reads those on validateSite)
  assert.deepEqual(r.problems.map((p) => [p.rule, p.nodeId]), [['surface.overlay', 'd1.trigger'], ['surface.overlay', 'd1.panel'], ['surface.overlay', 'd1.cancel'], ['surface.overlay', 'd1.save'], ['surface.overlay', 'd1.close']])
  // shadcn.dialog is not in profile.blocks, and the refusal names the required rule only: no surface.block problem comes with it
  assert.ok(!profile.blocks.includes('shadcn.dialog'))
  assert.ok(r.problems.every((p) => p.rule !== 'surface.block'))
  // a block that is neither listed nor refused for its content gets surface.block
  const narrow = createSurface({ registry, profile: { ...profile, blocks: ['shadcn.button'] }, look: LOOK })
  assert.ok(narrow.ok)
  const b = narrow.surface.apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'c1' } as never])
  assert.ok(!b.ok)
  assert.equal(b.problems[0].rule, 'surface.block')
})

test('surface: the patch carries the palette colours the card uses, light and dark', () => {
  const r = newSurface().apply([{ op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'c1' } as never])
  assert.ok(r.ok)
  const css = r.patch.css ?? ''
  // the card reads shadcn palette colours, which carry a light and a dark value of their own
  for (const t of ['--s-c-shadcn-card:#ffffff', '--s-c-shadcn-card:#171717', '--s-c-shadcn-card-foreground:#0a0a0a']) assert.ok(css.includes(t), t)
  assert.ok(/\.c1\{[^}]*background-color:var\(--s-c-shadcn-card\);color:var\(--s-c-shadcn-card-foreground\)/.test(css))
  assert.ok(css.includes('.s-scheme-dark'))
})

test('surface: describeSurface lists only profile.blocks, and each block costs the model prompt these characters', () => {
  const d = describeSurface(registry, profile)
  assert.ok(d.ok)
  console.log(`SPIKE describeSurface (${d.text.length} chars):\n${d.text}`)
  assert.ok(d.text.includes('- shadcn.button (looks: default)') && d.text.includes('- shadcn.card (looks: plain, with-footer, with-action, with-card-action)'))
  assert.ok(!d.text.includes('shadcn.dialog') && !d.text.includes('shadcn.form') && !d.text.includes('shadcn.native-select') && !d.text.includes('shadcn.alert') && !d.text.includes('shadcn.badge') && !d.text.includes('shadcn.button-group') && !d.text.includes('shadcn.accordion') && !d.text.includes('shadcn.table') && !d.text.includes('shadcn.progress') && !d.text.includes('shadcn.textarea') && !d.text.includes('shadcn.input') && !d.text.includes('shadcn.label') && !d.text.includes('shadcn.kbd') && !d.text.includes('shadcn.marker') && !d.text.includes('shadcn.separator') && !d.text.includes('shadcn.skeleton') && !d.text.includes('shadcn.spinner'), 'a block outside profile.blocks is not listed')
  const bg = describeSurface(registry, { ...profile, blocks: ['shadcn.button-group'] })
  assert.ok(bg.ok)
  assert.ok(bg.text.includes('- shadcn.button-group (looks: default, vertical, separated, vertical-separated, text, vertical-text)'), bg.text)
  const ac = describeSurface(registry, { ...profile, blocks: ['shadcn.accordion'] })
  assert.ok(ac.ok)
  assert.ok(ac.text.includes('- shadcn.accordion (looks: faq)'), ac.text)
  const tb = describeSurface(registry, { ...profile, blocks: ['shadcn.table'] })
  assert.ok(tb.ok)
  assert.ok(tb.text.includes('- shadcn.table (looks: simple, full)'), tb.text)
  const pr = describeSurface(registry, { ...profile, blocks: ['shadcn.progress'] })
  assert.ok(pr.ok)
  assert.ok(pr.text.includes('- shadcn.progress (looks: default, still, static, reading)'), pr.text)
  const lens = Object.fromEntries(
    [[], ['shadcn.button'], ['shadcn.card'], ['shadcn.button', 'shadcn.card']].map((blocks) => {
      const r = describeSurface(registry, { ...profile, blocks })
      assert.ok(r.ok)
      return [blocks.join('+') || 'none', r.text.length]
    }),
  )
  console.log(`SPIKE describeSurface length by profile.blocks: ${JSON.stringify(lens)}`)
})

test('surface sample text: lines and characters to show a card with a title, a description and a button', () => {
  const kit = [
    { op: 'insertBlock', parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'c1' },
    { op: 'setBlockSetting', id: 'c1', key: 'title', value: 'Plan' },
    { op: 'setBlockSetting', id: 'c1', key: 'description', value: 'Pick one' },
    { op: 'insertBlock', parent: 'c1.content', index: 1, block: 'shadcn.button', look: 'default', id: 'b1' },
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
      { id: 'b1', kind: 'button', props: { label: 'Choose' }, ...(styled && { style: { base: { surface: 'button', width: 'fit', weight: 500, bg: 'brand', color: 'on-accent', size: 14, padding: [10, 16, 10, 16] } } }) },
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

  // the same card with `sample: true` on its texts: untouched sample text is not drawn, so no line removes the body
  const mark = (n: Node): Node => ({
    ...n,
    ...(n.kind === 'text' && { props: { ...n.props, sample: true } }),
    ...(n.children && { children: n.children.map(mark) }),
  })
  const sampled = createRegistry()
  sampled.use({ ...ui, allow: [], blocks: [ui.blocks!.find((b) => b.id === 'shadcn.button')!, { ...cardBlock, looks: cardBlock.looks.map((l) => ({ ...l, tree: mark(l.tree) })) }] })
  const m = createSurface({ registry: sampled, profile, look: LOOK })
  assert.ok(m.ok)
  write(m.surface, kit)
  console.log(`SPIKE sample text: kit with sample:true on the card texts: ${kit.length} lines, ${kit.join('\n').length} chars, shows ${JSON.stringify(texts(m.surface))}`)
  assert.deepEqual(texts(m.surface), ['Plan', 'Pick one', 'Choose'])
  const first = createSurface({ registry: sampled, profile, look: LOOK })
  assert.ok(first.ok)
  write(first.surface, kit.slice(0, 1))
  assert.deepEqual(texts(first.surface), [], 'an inserted card shows none of its sample text')

  // since beta.9 the outline `&` line places a dotted block id; a JSON line passes through it, and `%` sets a setting
  const s = newSurface()
  const stream = s.stream({ spelling: 'outline' })
  const lines = [...stream.write('&shadcn.card.c1 plain\n%c1 title=Plan\n').lines, ...stream.close().lines]
  assert.ok(lines.length > 0 && lines.every((l) => l.ok), JSON.stringify(lines))
  assert.ok(texts(s).includes('Plan'), 'the dotted-id card is placed')

  const mixed = newSurface()
  const outline = [kit[0], '%c1 title=Plan', '%c1 description="Pick one"', kit[3], '%b1 label=Choose']
  const out = mixed.stream({ spelling: 'outline' })
  const steps = [out.write(outline.join('\n') + '\n'), out.close()]
  assert.deepEqual(steps.flatMap((x) => x.lines).filter((l) => !l.ok), [])
  assert.deepEqual(texts(mixed), ['Plan', 'Pick one', 'Card content', 'Choose'])
  console.log(`SPIKE outline with JSON insert lines and % settings: ${outline.length} lines, ${outline.join('\n').length} chars`)
  const d = describeSurface(registry, profile, { spelling: 'outline' })
  assert.ok(d.ok)
  const taught = d.text.split('\n').filter((l) => /^(Other lines|- shadcn\.)/.test(l))
  console.log(`SPIKE describeSurface outline (${d.text.length} chars) block lines: ${JSON.stringify(taught)}`)
})

// Task 0.6: the same card under a hyphenated id passes the outline `&` line that refuses the dotted one
test('a block id spelled ui-card is accepted by the declaration and placed by the outline & line', () => {
  const hyphen = createRegistry()
  hyphen.use({ ...ui, allow: [], blocks: [{ ...cardBlock, id: 'ui-card' }] })
  const made = createSurface({ registry: hyphen, profile: { ...profile, blocks: ['ui-card'] }, look: LOOK })
  assert.ok(made.ok, JSON.stringify(!made.ok && made.problems))
  const stream = made.surface.stream({ spelling: 'outline' })
  const lines = [...stream.write('&ui-card.c1 plain\n%c1 title=Plan\n').lines, ...stream.close().lines]
  assert.deepEqual(lines.filter((l) => !l.ok), [])
  assert.equal(lines.length, 2)
})
