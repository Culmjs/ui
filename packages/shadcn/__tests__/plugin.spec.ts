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
  assert.deepEqual([...ids].sort(), ['shadcn.accordion', 'shadcn.alert', 'shadcn.alert-dialog', 'shadcn.aspect-ratio', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.badge', 'shadcn.breadcrumb', 'shadcn.bubble', 'shadcn.button', 'shadcn.button-group', 'shadcn.card', 'shadcn.carousel', 'shadcn.chart-area-axes', 'shadcn.chart-area-default', 'shadcn.chart-area-gradient', 'shadcn.chart-area-icons', 'shadcn.chart-area-legend', 'shadcn.chart-area-linear', 'shadcn.chart-area-stacked', 'shadcn.chart-area-stacked-expand', 'shadcn.chart-area-step', 'shadcn.chart-bar-active', 'shadcn.chart-bar-default', 'shadcn.chart-bar-horizontal', 'shadcn.chart-bar-interactive', 'shadcn.chart-bar-label', 'shadcn.chart-bar-label-custom', 'shadcn.chart-bar-mixed', 'shadcn.chart-bar-multiple', 'shadcn.chart-bar-negative', 'shadcn.chart-bar-stacked', 'shadcn.chart-line-default', 'shadcn.chart-line-dots', 'shadcn.chart-line-dots-colors', 'shadcn.chart-line-dots-custom', 'shadcn.chart-line-interactive', 'shadcn.chart-line-label', 'shadcn.chart-line-label-custom', 'shadcn.chart-line-linear', 'shadcn.chart-line-multiple', 'shadcn.chart-line-step', 'shadcn.chart-pie-donut', 'shadcn.chart-pie-donut-active', 'shadcn.chart-pie-donut-text', 'shadcn.chart-pie-label', 'shadcn.chart-pie-label-custom', 'shadcn.chart-pie-label-list', 'shadcn.chart-pie-legend', 'shadcn.chart-pie-separator-none', 'shadcn.chart-pie-simple', 'shadcn.chart-pie-stacked', 'shadcn.chart-radar-default', 'shadcn.chart-radial-simple', 'shadcn.chart-tooltip-advanced', 'shadcn.chart-tooltip-default', 'shadcn.chart-tooltip-formatter', 'shadcn.chart-tooltip-icons', 'shadcn.chart-tooltip-indicator-line', 'shadcn.chart-tooltip-indicator-none', 'shadcn.chart-tooltip-label-custom', 'shadcn.chart-tooltip-label-formatter', 'shadcn.chart-tooltip-label-none', 'shadcn.checkbox', 'shadcn.code-block', 'shadcn.collapsible', 'shadcn.dialog', 'shadcn.drawer', 'shadcn.dropdown-menu', 'shadcn.empty', 'shadcn.field', 'shadcn.field-layout', 'shadcn.field-separator', 'shadcn.field-text', 'shadcn.form', 'shadcn.hover-card', 'shadcn.input', 'shadcn.input-group', 'shadcn.item', 'shadcn.item-group', 'shadcn.kbd', 'shadcn.label', 'shadcn.login-01', 'shadcn.login-02', 'shadcn.login-03', 'shadcn.login-04', 'shadcn.login-05', 'shadcn.marker', 'shadcn.menubar', 'shadcn.message', 'shadcn.native-select', 'shadcn.navigation-menu', 'shadcn.pagination', 'shadcn.popover', 'shadcn.progress', 'shadcn.questionnaire', 'shadcn.radio-group', 'shadcn.separator', 'shadcn.signup-01', 'shadcn.signup-02', 'shadcn.signup-03', 'shadcn.signup-04', 'shadcn.signup-05', 'shadcn.skeleton', 'shadcn.slider', 'shadcn.sonner', 'shadcn.spinner', 'shadcn.switch', 'shadcn.table', 'shadcn.tabs', 'shadcn.textarea', 'shadcn.toast', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.tooltip', 'shadcn.trace', 'shadcn.typography'])
  assert.ok(ids.every(id => !/^ui\./.test(id)))
})
