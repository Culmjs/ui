import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { LOOK } from './fixture.ts'

const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const walk = flat
const STYLES = ['new-york', 'nova', 'rhea'] as const

// trace, code-block and questionnaire (lane n5): every look validates and compiles in every style, and what each block promises in its guide is in the tree.
const BLOCKS = ['shadcn.trace', 'shadcn.code-block', 'shadcn.questionnaire']
for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const insert = (block: string, look: string): Node => {
    const r = insertBlock(registry, block, look, 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  const ids = (n: Node) => [...walk(n)].map((x) => x.id)
  test(`${style}: every look of trace, code-block and questionnaire validates and compiles`, () => {
    for (const block of BLOCKS)
      for (const look of registry.block(block)!.looks) {
        const site = emptySite('Ada', LOOK)
        site.pages[0].root.children = [insert(block, look.id)]
        assert.deepEqual(validateSite(site, registry), [], `${block} ${look.id}`)
        const page = compilePage(site, 'home', { registry })
        assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
      }
  })
  test(`${style} trace: the collapsible row toggles \`expanded\` from a button over the whole row and turns its chevron when open`, () => {
    const root = insert('shadcn.trace', 'collapsible')
    assert.deepEqual(root.state, [{ name: 'expanded', values: 'on-off', initial: 'off' }])
    const trigger = walk(root).find((n) => n.id === 'b1.trigger')!
    assert.deepEqual(trigger.on, [{ on: 'click', do: { toggle: 'expanded' } }])
    const chevron = walk(root).find((n) => n.id === 'b1.chevron')!
    assert.deepEqual(chevron.style?.when, [{ state: 'expanded', is: 'on', decl: { rotate: 90 } }])
    assert.equal(chevron.style?.base?.transition?.ms, 150)
    const content = walk(root).find((n) => n.id === 'b1.content')!
    assert.equal(content.style?.base?.hidden, true)
    assert.equal((content.motion as unknown as { steps: { durationMs: number }[] }).steps[0].durationMs, 200)
  })
  test(`${style} trace: each status reads back, and running shimmers the title`, () => {
    for (const status of ['none', 'running', 'error', 'pending']) {
      const s = applySetting(registry, insert('shadcn.trace', 'line'), 'status', status)
      assert.ok(s.ok)
      assert.equal(readSettings(registry, s.root).status, status)
      const title = walk(s.root).find((n) => n.id === 'b1.title')!
      assert.equal(title.style?.base?.animate, status === 'running' ? 'shimmer' : undefined)
    }
  })
  test(`${style} code-block: the copy button copies the content node, and the title and code settings write their texts`, () => {
    const root = insert('shadcn.code-block', 'header')
    const copy = walk(root).find((n) => n.id === 'b1.copy')!
    assert.deepEqual(copy.on, [{ on: 'click', do: { copy: 'b1.content' } }])
    assert.ok(ids(root).includes('b1.content'))
    let r = applySetting(registry, root, 'title', 'Shell')
    assert.ok(r.ok)
    r = applySetting(registry, r.root, 'code', 'echo hi')
    assert.ok(r.ok)
    assert.equal(readSettings(registry, r.root).title, 'Shell')
    assert.equal(readSettings(registry, r.root).code, 'echo hi')
  })
  test(`${style} code-block: a diff marks its added and removed lines and numbers every line`, () => {
    const root = insert('shadcn.code-block', 'diff')
    const all = walk(root)
    assert.deepEqual(all.filter((n) => /\.mark\d$/.test(n.id)).map((n) => (n.props as { runs: { text: string }[] }).runs[0].text).sort(), ['+', '−'])
    assert.equal(all.filter((n) => /\.num\d+$/.test(n.id)).length, 4)
  })
  test(`${style} questionnaire: a single choice sets its state, a multiple one toggles, the last has Submit and a link`, () => {
    const by = (root: Node, id: string) => walk(root).find((n) => n.id === 'b1.' + id)!
    const single = insert('shadcn.questionnaire', 'single')
    assert.deepEqual(by(single, 'c1b').on, [{ on: 'click', do: { set: 'q', to: 'delegation' } }])
    assert.equal(by(single, 'prev'), undefined)
    const multiple = insert('shadcn.questionnaire', 'multiple')
    assert.deepEqual(by(multiple, 'c1b').on, [{ on: 'click', do: { toggle: 'm1' } }])
    assert.ok(by(multiple, 'prev') && by(multiple, 'next'))
    const last = insert('shadcn.questionnaire', 'last')
    assert.equal(by(last, 'submit').props?.link !== undefined, true)
    assert.equal(by(last, 'next'), undefined)
  })
}
