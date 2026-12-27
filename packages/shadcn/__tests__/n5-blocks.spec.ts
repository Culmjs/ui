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
  test(`${style} code-block: the floating actions are shown by the block's hover trigger through the state \`reveal\``, () => {
    const root = insert('shadcn.code-block', 'actions')
    assert.deepEqual(root.on, [{ on: 'hover', do: { set: 'reveal', to: 'on' } }])
    assert.deepEqual(root.state, [{ name: 'reveal', values: 'on-off', initial: 'off' }])
    const actions = walk(root).find((n) => n.id.endsWith('actions'))!
    assert.equal(actions.style?.base?.opacity, 0)
    assert.deepEqual(actions.style?.when, [{ state: 'reveal', is: 'on', decl: { opacity: 1 } }])
  })
  test(`${style} code-block: a diff marks its added and removed lines and numbers every line`, () => {
    const root = insert('shadcn.code-block', 'diff')
    const all = walk(root)
    assert.deepEqual(all.filter((n) => /\.mark\d$/.test(n.id)).map((n) => (n.props as { runs: { text: string }[] }).runs[0].text).sort(), ['+', '−'])
    assert.equal(all.filter((n) => /\.num\d+$/.test(n.id)).length, 4)
  })
  test(`${style} questionnaire: one Previous and one Next step by one, a single choice sets its state, a multiple one toggles, two when nodes a choice`, () => {
    const root = insert('shadcn.questionnaire', 'steps')
    const by = (id: string) => walk(root).find((n) => n.id === 'b1.' + id)!
    assert.deepEqual(by('next').on, [{ on: 'click', do: { step: 'step', by: 1, over: ['1', '2', '3'] } }])
    assert.deepEqual(by('prev').on, [{ on: 'click', do: { step: 'step', by: -1, over: ['1', '2', '3'] } }])
    // Previous gives way on the first question, Next and Submit swap on the last
    assert.deepEqual(by('prevw').style?.when, [{ state: 'step', is: '1', decl: { hidden: true } }])
    assert.deepEqual(by('nextw').style?.when, [{ state: 'step', is: '3', decl: { hidden: true } }])
    assert.deepEqual(by('submitw').style?.when, [{ state: 'step', is: '3', decl: { hidden: false } }])
    assert.deepEqual(by('c11b').on, [{ on: 'click', do: { set: 'q1', to: 'delegation' } }])
    assert.deepEqual(by('c21b').on, [{ on: 'click', do: { toggle: 'm1' } }])
    assert.equal(by('submit').props?.link !== undefined, true)
    assert.equal(by('panel2').style?.base?.hidden, true)
    for (const id of ['c11', 'c12', 'c13', 'c21', 'c22', 'c23', 'c31', 'c32', 'c33']) {
      const withWhen = walk(by(id)).filter((n) => n.style?.when?.length)
      assert.deepEqual(withWhen.map((n) => n.id), ['b1.' + id + 'o', 'b1.' + id + 'f'], id) // the fading layer and the disc that shows at once
    }
  })
  test(`${style} questionnaire: the animated look enters each question on its step, and the default look has no motion`, () => {
    const motions = (look: string) => walk(insert('shadcn.questionnaire', look)).filter((n) => n.motion).map((n) => [n.id, n.motion])
    assert.deepEqual(motions('steps'), [])
    assert.deepEqual(motions('animated'), [1, 2, 3].map((n) => [`b1.item${n}`, { trigger: { state: 'step', is: String(n) }, steps: [{ target: 'self', from: { opacity: 0, yPx: 8 }, to: { opacity: 1, yPx: 0 }, durationMs: 300, ease: 'ease-out' }] }]))
  })
}
