import test from 'node:test'
import assert from 'node:assert/strict'
import { checkDeclaration, createRegistry } from '@culmjs/core'
import ui from '../src/index.ts'

test('the declaration is accepted and the registry takes it', () => {
  assert.deepEqual(checkDeclaration(ui), [])
  const registry = createRegistry()
  registry.use(ui)
  assert.deepEqual(registry.blocks().map(b => b.id), ['ui.accordion', 'ui.alert', 'ui.badge', 'ui.button', 'ui.button-group', 'ui.card', 'ui.checkbox', 'ui.dialog', 'ui.field', 'ui.form', 'ui.progress', 'ui.radio-group', 'ui.select', 'ui.stat', 'ui.table'])
})
