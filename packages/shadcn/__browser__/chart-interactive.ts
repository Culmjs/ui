// The kit's page for chart-bar-interactive and chart-line-interactive: no padding, the card as wide as the viewport; `active` is the series chosen at first.
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)
const look = ui.looks!.find((l) => l.id === 'shadcn-blue')!

export function interactivePage(active: string, width?: number, name: 'bar' | 'line' | 'pie' | 'area' = 'bar'): string {
  const site = emptySite('Ada', look)
  const root = site.pages[0].root
  root.style = { base: { padding: 0, gap: 0 } }
  const r = insertBlock(registry, `shadcn.chart-${name}-interactive`, 'default', 'c1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  const a = applySetting(registry, r.root, 'active', active)
  assert.ok(a.ok, JSON.stringify(a))
  a.root.style = { ...a.root.style, base: { ...a.root.style!.base, width: width ? { n: width, unit: 'px' } : 'fill' } }
  root.children = [a.root]
  const compiled = compilePage(site, 'home', { registry })
  assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
  return compiled.html
}

