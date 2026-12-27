import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, validateSite } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { LOOK } from './fixture.ts'

// Every setting of every look of these blocks, applied with a sample value in every style, leaves a page that validates and compiles (a text setting writes runs to every path it has: a button label is a plain string, and core refuses runs there).
// shadcn.trace's `title` on its collapsible and link looks once wrote runs into the trigger's label: the page did not compile.
const BLOCKS = ['shadcn.trace', 'shadcn.ai.checkpoint', 'shadcn.ai.confirmation', 'shadcn.ai.reasoning', 'shadcn.ai.sources', 'shadcn.ai.suggestion', 'shadcn.ai.tool', 'shadcn.ai.file-tree', 'shadcn.ai.context', 'shadcn.ai.inline-citation', 'shadcn.ai.plan', 'shadcn.ai.task', 'shadcn.ai.queue', 'shadcn.ai.chain-of-thought', 'shadcn.ai.terminal', 'shadcn.ai.stack-trace', 'shadcn.ai.test-results', 'shadcn.ai.subagent', 'shadcn.ai.model-selector', 'shadcn.ai.prompt-input', 'shadcn.ai.chat']
const STYLES = ['new-york', 'nova', 'rhea'] as const
for (const style of STYLES) {
  test(`${style}: every setting of every look of trace and the AI elements applies and the page compiles`, () => {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const id of BLOCKS) {
      const def = registry.block(id)!
      for (const look of def.looks)
        for (const setting of def.settings) {
          const values: unknown[] = setting.type === 'link' ? [{ page: '/' }] : setting.type === 'select' ? setting.options!.map((o) => o.value) : setting.type === 'number' ? [0, 50, 100] : ['Some words']
          for (const value of values) {
            const r = insertBlock(registry, id, look.id, 'b1')
            assert.ok(r.ok, `${id} ${look.id}`)
            const s = applySetting(registry, r.root as Node, setting.key, value as never)
            assert.ok(s.ok, `${id} ${look.id} ${setting.key}=${JSON.stringify(value)}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
            const site = emptySite('Ada', LOOK)
            site.pages[0].root.children = [s.root as Node]
            assert.deepEqual(validateSite(site, registry), [], `${id} ${look.id} ${setting.key}`)
            const page = compilePage(site, 'home', { registry })
            assert.ok(page.ok, `${id} ${look.id} ${setting.key}=${JSON.stringify(value)}: ${page.ok ? '' : JSON.stringify(page.problems)}`)
          }
        }
    }
  })
}
