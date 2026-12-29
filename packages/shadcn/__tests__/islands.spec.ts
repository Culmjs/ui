// The kit's in-page modules (src/islands/): the committed text is the one the entries build, each is pinned to its bytes, and listing them
// (`trust: 'in-page'`) changes nothing for a block that draws none: the same page, byte for byte, the same scripts and the same surface verdict.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compilePage, createRegistry, emptySite, insertBlock, islandProblems, walk, type Node, type Plugin } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import { entries, generated } from '../../../scripts/gen-islands.mts'
import { ISLANDS } from '../src/islands/index.ts'
import ui from '../src/index.ts'
import { messageScrollerKit } from '../src/blocks/message-scroller.ts'
import { LOOK } from './fixture.ts'

test('generated.ts is what the entries build: run node --import tsx scripts/gen-islands.mts', () => {
  assert.equal(readFileSync(new URL('../src/islands/generated.ts', import.meta.url), 'utf8'), generated())
})

test('every entry is an island and every island is held to its bytes', () => {
  assert.deepEqual(ISLANDS.map((i) => i.name).sort(), entries().map((f) => `shadcn-${f.slice(0, -3)}`))
  for (const i of ISLANDS) {
    assert.equal(Buffer.byteLength(i.module), i.budget, `${i.name}: re-pin its bytes in islands/index.ts`)
    assert.equal(i.keep, true, i.name)
    assert.deepEqual(islandProblems(i), [], i.name)
  }
})

const drawsIsland = (tree: Node) => {
  let found = false
  walk(tree, (n) => void (found ||= n.kind === 'island'))
  return found
}

const registryOf = (plugin: Plugin) => {
  const r = createRegistry()
  r.use(plugin)
  return r
}
const inPage = registryOf(ui)
const declarative = registryOf({ ...ui, trust: 'declarative', islands: [] })
const plain = ui.blocks!.filter((b) => !b.looks.some((l) => drawsIsland(l.tree)))

test('the kit is in-page, and a plain block keeps its surface verdict', () => {
  assert.equal(ui.trust, 'in-page')
  let taken = 0
  for (const b of plain) {
    for (const look of b.looks) {
      const kinds = new Set<string>(['column'])
      walk(look.tree, (n) => void kinds.add(n.kind))
      const verdict = (registry: ReturnType<typeof registryOf>) => {
        const made = createSurface({ registry, profile: { kinds: [...kinds] as never, blocks: [b.id], layout: 'desktop', elements: 160, depth: 8 }, look: LOOK })
        if (!made.ok) return made.problems.map((p) => p.rule ?? p.code)
        const site = made.surface
        const r = site.apply([{ op: 'insertBlock', tree: { page: 'home' }, parent: 'homeroot', index: 0, block: b.id, look: look.id, id: 'x1' } as never])
        return r.ok ? 'ok' : [...new Set(r.problems.map((p) => p.rule ?? p.code))].sort()
      }
      const got = verdict(inPage)
      if (got === 'ok') taken++
      assert.deepEqual(got, verdict(declarative), `${b.id} ${look.id}`)
    }
  }
  // a profile core refused would make both sides alike for every block
  assert.ok(taken > 40, `only ${taken} looks are taken by a surface`)
})

// one page a block and look: what trust could change does not hang on a setting, and every composition twice took a minute
test('a page without an island block is the same bytes and loads no island script', () => {
  for (const b of plain) {
    for (const look of b.looks) {
      const page = (registry: ReturnType<typeof registryOf>) => {
        const r = insertBlock(registry, b.id, look.id, 'x1')
        assert.ok(r.ok, b.id)
        const site = emptySite('Ada', LOOK)
        // a field outside its own form needs one
        let needsForm = false
        walk(r.root, (n) => void (needsForm ||= n.kind === 'field'))
        walk(r.root, (n) => void (needsForm &&= n.kind !== 'form'))
        site.pages[0].root.children = [needsForm ? ({ id: 'fm1', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f1' }, children: [r.root] } as Node) : r.root]
        const out = compilePage(site, 'home', { registry, limits: { css: false } } as never)
        return out.ok ? { html: out.html, scripts: out.scripts } : { problems: out.problems }
      }
      const a = page(inPage)
      assert.deepEqual(a, page(declarative), `${b.id} ${look.id}`)
      assert.ok(!JSON.stringify(a).includes('_culm/islands'), `${b.id} ${look.id}`)
    }
  }
})

// gap message-scroller-first-paint: shadcn keeps the transcript unseen until it is placed, and a block cannot say "unseen until the script has run"
test('a block still cannot hide the transcript until its module has placed it', () => {
  const registry = createRegistry()
  registry.use(ui)
  const site = emptySite('Ada', LOOK)
  const made = insertBlock(registry, 'shadcn.message-scroller', 'commands', 's')
  assert.ok(made.ok)
  site.pages[0].root.children = [made.root]
  const refused = (decl: object) => {
    const s = structuredClone(site)
    Object.assign(s.pages[0].root.children![0].style!.base!, decl)
    return !compilePage(s, 'home', { registry, limits: { css: false } }).ok
  }
  assert.ok(!refused({}))
  assert.ok(refused({ visibility: 'hidden' }), 'the gap has closed: hide the transcript until it is placed')
  // nor can the tree draw it from the end
  assert.ok(refused({ direction: 'column-reverse' }), 'the gap has closed: draw the transcript from its end')
})

// gap message-scroller-no-island-inside: the module's parts need ids, which core writes only inside its island, so the island holds the card and its messages
test('a scripted block inside a message of the message scroller is still refused', () => {
  const registry = createRegistry()
  registry.use(ui)
  const site = emptySite('Ada', LOOK)
  const made = insertBlock(registry, 'shadcn.message-scroller', 'group-chat', 's')
  assert.ok(made.ok)
  let message: Node | undefined
  walk(made.root, (n) => void (message ??= n.name === 'Message 1' ? n : undefined))
  message!.children!.push({ id: 'x', kind: 'island', name: 'Inner', slot: {}, props: { island: 'shadcn-message-scroller' }, style: { base: {} }, children: [] } as Node)
  site.pages[0].root.children = [made.root]
  const c = compilePage(site, 'home', { registry, limits: { css: false } })
  assert.ok(!c.ok, 'the gap has closed: hold only the module’s own parts')
  assert.match(JSON.stringify(c.problems), /island/)
})

// a chat stands in a section and often in a box: with core's 12 levels a look keeps one to spare
test('every look of the message scroller builds inside page > section > box, in three styles', () => {
  for (const style of ['new-york', 'nova', 'rhea'] as const) {
    const kit = messageScrollerKit(style)
    const registry = registryOf({ ...ui, blocks: ui.blocks!.map((b) => (b.id === kit.id ? kit : b)) })
    for (const { id } of kit.looks!) {
      const made = insertBlock(registry, kit.id, id, 's')
      assert.ok(made.ok)
      const deep = (n: Node): number => 1 + Math.max(0, ...(n.children ?? []).map(deep))
      assert.ok(deep(made.root) <= 8, `${style} ${id}: ${deep(made.root)} deep`)
      const site = emptySite('Ada', LOOK)
      const box = (name: string, child: Node): Node => ({ id: name, kind: 'column', name, slot: {}, style: { base: {} }, children: [child] })
      site.pages[0].root.children = [box('section', box('box', made.root))]
      const c = compilePage(site, 'home', { registry, limits: { css: false } })
      assert.ok(c.ok, `${style} ${id}: ${JSON.stringify(!c.ok && c.problems[0])}`)
    }
  }
})
