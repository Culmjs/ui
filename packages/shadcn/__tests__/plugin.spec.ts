import test from 'node:test'
import assert from 'node:assert/strict'
import { checkDeclaration, createRegistry } from '@culmjs/core'
import ui from '../src/index.ts'

test('the declaration is accepted and the registry takes it', () => {
  assert.deepEqual(checkDeclaration(ui), [])
  createRegistry().use(ui)
})

test('the plug-in is @culmjs/ui-shadcn with exactly these block ids', () => {
  assert.equal(ui.name, '@culmjs/ui-shadcn')
  const registry = createRegistry()
  registry.use(ui)
  const ids = registry.blocks().map(b => b.id)
  assert.deepEqual([...ids].sort(), ['shadcn.accordion', 'shadcn.alert', 'shadcn.alert-dialog', 'shadcn.aspect-ratio', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.badge', 'shadcn.breadcrumb', 'shadcn.bubble', 'shadcn.button', 'shadcn.button-group', 'shadcn.card', 'shadcn.carousel', 'shadcn.checkbox', 'shadcn.code-block', 'shadcn.collapsible', 'shadcn.dialog', 'shadcn.drawer', 'shadcn.dropdown-menu', 'shadcn.empty', 'shadcn.field', 'shadcn.field-layout', 'shadcn.field-separator', 'shadcn.field-text', 'shadcn.form', 'shadcn.hover-card', 'shadcn.input', 'shadcn.input-group', 'shadcn.item', 'shadcn.item-group', 'shadcn.kbd', 'shadcn.label', 'shadcn.login-01', 'shadcn.login-02', 'shadcn.login-03', 'shadcn.login-04', 'shadcn.login-05', 'shadcn.marker', 'shadcn.menubar', 'shadcn.message', 'shadcn.native-select', 'shadcn.navigation-menu', 'shadcn.pagination', 'shadcn.popover', 'shadcn.progress', 'shadcn.questionnaire', 'shadcn.radio-group', 'shadcn.separator', 'shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-04', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-07', 'shadcn.sidebar-08', 'shadcn.sidebar-09', 'shadcn.sidebar-10', 'shadcn.sidebar-11', 'shadcn.sidebar-13', 'shadcn.sidebar-14', 'shadcn.sidebar-16', 'shadcn.signup-01', 'shadcn.signup-02', 'shadcn.signup-03', 'shadcn.signup-04', 'shadcn.signup-05', 'shadcn.skeleton', 'shadcn.slider', 'shadcn.sonner', 'shadcn.spinner', 'shadcn.switch', 'shadcn.table', 'shadcn.tabs', 'shadcn.textarea', 'shadcn.toast', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.tooltip', 'shadcn.trace', 'shadcn.typography'])
  assert.ok(ids.every(id => !/^ui\./.test(id)))
})
