import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, readSettings, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { COMPOSED, makePlugin } from '../src/index.ts'
import { LOOK } from './fixture.ts'
import { COMPOSED_DEFINITIONS, COMPOSED_TREES, sha, treeDigest } from './style-digests.ts'

const flat = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(flat)]
const STYLES = ['new-york', 'nova', 'rhea'] as const
const IDS = ['shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.reasoning', 'shadcn.ai.sources', 'shadcn.ai.suggestion', 'shadcn.ai.tool', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat']

test('the AI elements are the composed blocks (the pilot of six and the nine after it)', () => assert.deepEqual([...COMPOSED].sort(), [...IDS].sort()))

for (const style of STYLES) {
  test(`${style}: the AI blocks' trees and definitions match their recorded digests (one version for every style)`, () => {
    assert.deepEqual(Object.keys(COMPOSED_TREES[style]).sort(), [...IDS].sort())
    for (const id of IDS) {
      assert.equal(treeDigest(style, id), COMPOSED_TREES[style][id], `${id} in ${style}: the inserted tree changed: bump its version, add a README Migration line, re-record (style-digests.ts)`)
      assert.equal(sha(makePlugin(style).blocks!.find((b) => b.id === id)), COMPOSED_DEFINITIONS[style][id], `${id} in ${style}: the definition changed: re-record it`)
    }
  })
}

for (const style of STYLES) {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const insert = (block: string, look: string): Node => {
    const r = insertBlock(registry, block, look, 'b1')
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    return r.root
  }
  test(`${style}: every look of every AI element validates and compiles`, () => {
    for (const block of IDS)
      for (const look of registry.block(block)!.looks) {
        const site = emptySite('Ada', LOOK)
        site.pages[0].root.children = [insert(block, look.id)]
        assert.deepEqual(validateSite(site, registry), [], `${block} ${look.id}`)
        const page = compilePage(site, 'home', { registry })
        assert.ok(page.ok, page.ok ? '' : JSON.stringify(page.problems))
        // every shape here is decoration, as shadcn's `aria-hidden` icons: a labelled one is read out as an image
        assert.deepEqual(page.html!.match(/<svg[^>]*role="img"[^>]*>/g) ?? [], [], `${block} ${look.id}`)
      }
  })
  test(`${style}: a button that has no link does nothing as inserted (type button), in every look`, () => {
    for (const block of IDS)
      for (const look of registry.block(block)!.looks)
        for (const n of flat(insert(block, look.id)).filter((x) => x.kind === 'button' && !(x.props as { link?: unknown }).link))
          if (!n.on) assert.equal((n.props as { type?: string }).type, 'button', `${block} ${look.id} ${n.id}`)
  })
  test(`${style}: File in view marks the named file and no other row`, () => {
    const rows = (value: string) => {
      const s = applySetting(registry, insert('shadcn.ai.file-tree', 'open'), 'selected', value)
      assert.ok(s.ok, value)
      return flat(s.root).filter((n) => n.kind === 'button')
    }
    const plain = rows('none')
    for (const file of ['layout.tsx', 'page.tsx', 'button.tsx', 'login-form.tsx']) {
      const marked = rows(file).filter((n, i) => JSON.stringify(n.style) !== JSON.stringify(plain[i].style))
      assert.deepEqual(marked.map((n) => (n.props as { label: string }).label), [file])
      assert.ok(marked[0].style?.base?.bg, file)
    }
  })
  test(`${style}: every setting writes a node the block has (some look has it) and reads back`, () => {
    for (const block of IDS) {
      const def = registry.block(block)!
      for (const setting of def.settings) {
        const value = setting.type === 'link' ? { page: '/' } : setting.type === 'select' ? setting.options![1].value : setting.type === 'number' ? 50 : 'Words here'
        // a setting reads back in the look that has its node (a look skips what it has no node for)
        const back = def.looks.some((l) => {
          const s = applySetting(registry, insert(block, l.id), setting.key, value)
          return s.ok && JSON.stringify(readSettings(registry, s.root)[setting.key]) === JSON.stringify(value)
        })
        assert.ok(back, `${block}: setting ${setting.key} reads back in no look`)
      }
    }
  })
  test(`${style}: every visible word of every look, and every accessible name, has a setting`, () => {
    for (const block of IDS) {
      const def = registry.block(block)!
      const targets = new Set(def.settings.flatMap((s) => (s.actions ?? []).flatMap((a) => (a as { path?: string | string[] }).path ?? [])).flat())
      for (const look of def.looks)
        for (const n of flat(insert(block, look.id))) {
          const id = n.id.replace(/^b1\./, '')
          const p = n.props as { runs?: unknown; label?: unknown; name?: unknown }
          // the icon names of shapes and the check that stays in a hidden look are no words
          if (n.kind === 'text' && p.runs) assert.ok(targets.has(`${id}.props.runs`), `${block} ${look.id}: the words of ${id} have no setting`)
          if (n.kind === 'button' && typeof p.label === 'string') assert.ok(targets.has(`${id}.props.label`), `${block} ${look.id}: the label of ${id} has no setting`)
        }
    }
  })
  test(`${style}: the collapsible AI elements start closed, toggle \`expanded\` from a button over the row, and open to their content`, () => {
    for (const [block, look] of [['shadcn.ai.reasoning', 'thought'], ['shadcn.ai.reasoning', 'duration'], ['shadcn.ai.tool', 'ran'], ['shadcn.ai.tool', 'failed'], ['shadcn.ai.sources', 'sources']]) {
      const root = insert(block, look)
      assert.deepEqual(root.state, [{ name: 'expanded', values: 'on-off', initial: 'off' }], `${block} ${look}`)
      const trigger = flat(root).find((n) => n.id === 'b1.trigger')!
      assert.deepEqual(trigger.on, [{ on: 'click', do: { toggle: 'expanded' } }])
      assert.equal(flat(root).find((n) => n.id === 'b1.content')!.style?.base?.hidden, true)
    }
    // the running reasoning row is open as inserted, and its title shimmers
    const thinking = insert('shadcn.ai.reasoning', 'thinking')
    assert.equal(thinking.state![0].initial, 'on')
    assert.equal(flat(thinking).find((n) => n.id === 'b1.title')!.style?.base?.animate, 'shimmer')
    for (const look of ['running']) assert.equal(flat(insert('shadcn.ai.tool', look)).find((n) => n.id === 'b1.title')!.style?.base?.animate, 'shimmer')
  })
  test(`${style}: the failed tool row is destructive on its head, its line and under the pointer; ran is not`, () => {
    const head = (look: string) => flat(insert('shadcn.ai.tool', look)).find((n) => n.id === 'b1.head')!
    assert.ok(head('failed').style?.base?.color)
    assert.deepEqual(head('failed').style?.hover?.color, head('failed').style?.base?.color)
    assert.notDeepEqual(head('ran').style?.base?.color, head('failed').style?.base?.color)
  })
  test(`${style}: the suggestion row scrolls sideways and its buttons do not shrink; the checkpoint's button is the outline xs`, () => {
    const row = insert('shadcn.ai.suggestion', 'row')
    assert.equal(row.style?.base?.overflow, 'scroll-x')
    assert.equal(flat(row).filter((n) => n.kind === 'button').length, 6)
    for (const n of flat(row).filter((x) => x.kind === 'button')) assert.equal(n.style?.base?.minWidth, 'fit')
    const restore = flat(insert('shadcn.ai.checkpoint', 'checkpoint')).find((n) => n.id === 'b1.restore')!
    assert.deepEqual(restore.style?.base?.height, { n: 24, unit: 'px' })
  })
}

// Named gaps of the AI elements that no pixel can hold (README, Gaps).
test.todo('gap ai-inline-flow: no citation chip inside running text: a button cannot sit in a line and a text run opens no card (shadcn.ai.inline-citation is the chip and its card)')
test.todo('gap ai-model-filter: the model menu has no search field and the button\'s words do not follow the chosen item: core has no filter of a list as the visitor types')
test.todo('gap prompt-attach: the attach button opens no file picker and lists nothing: core has no file field')
test.todo('gap prompt-can-send: Send does not enable itself when the text area holds text: core has no form state for a field with a value')
test.todo('gap prompt-enter-send: Enter adds a line and does not send: core has no key trigger on a field')
test.todo('gap ai-composer-field-sizing: in a browser without `field-sizing` the composers\' text area does not grow and a long text runs under the buttons')
