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
  assert.deepEqual([...ids].sort(), ['shadcn.accordion', 'shadcn.alert', 'shadcn.alert-dialog', 'shadcn.aspect-ratio', 'shadcn.attachment', 'shadcn.attachment-group', 'shadcn.avatar', 'shadcn.avatar-group', 'shadcn.badge', 'shadcn.breadcrumb', 'shadcn.bubble', 'shadcn.button', 'shadcn.button-group', 'shadcn.card', 'shadcn.carousel', 'shadcn.chart-area-axes', 'shadcn.chart-area-default', 'shadcn.chart-area-gradient', 'shadcn.chart-area-legend', 'shadcn.chart-area-linear', 'shadcn.chart-area-stacked', 'shadcn.chart-area-stacked-expand', 'shadcn.chart-area-step', 'shadcn.chart-bar-active', 'shadcn.chart-bar-default', 'shadcn.chart-bar-horizontal', 'shadcn.chart-bar-label', 'shadcn.chart-bar-label-custom', 'shadcn.chart-bar-mixed', 'shadcn.chart-bar-multiple', 'shadcn.chart-bar-negative', 'shadcn.chart-bar-stacked', 'shadcn.chart-line-default', 'shadcn.chart-line-dots', 'shadcn.chart-line-dots-colors', 'shadcn.chart-line-label', 'shadcn.chart-line-label-custom', 'shadcn.chart-line-linear', 'shadcn.chart-line-multiple', 'shadcn.chart-line-step', 'shadcn.chart-pie-donut', 'shadcn.chart-pie-donut-text', 'shadcn.chart-pie-label', 'shadcn.chart-pie-label-custom', 'shadcn.chart-pie-label-list', 'shadcn.chart-pie-legend', 'shadcn.chart-pie-separator-none', 'shadcn.chart-pie-simple', 'shadcn.chart-radar-default', 'shadcn.chart-radar-dots', 'shadcn.chart-radar-grid-circle', 'shadcn.chart-radar-grid-circle-fill', 'shadcn.chart-radar-grid-circle-no-lines', 'shadcn.chart-radar-grid-custom', 'shadcn.chart-radar-grid-fill', 'shadcn.chart-radar-grid-none', 'shadcn.chart-radar-icons', 'shadcn.chart-radar-label-custom', 'shadcn.chart-radar-legend', 'shadcn.chart-radar-lines-only', 'shadcn.chart-radar-multiple', 'shadcn.chart-radar-radius', 'shadcn.chart-radial-grid', 'shadcn.chart-radial-label', 'shadcn.chart-radial-shape', 'shadcn.chart-radial-simple', 'shadcn.chart-radial-stacked', 'shadcn.chart-radial-text', 'shadcn.chart-tooltip-default', 'shadcn.chart-tooltip-indicator-line', 'shadcn.chart-tooltip-indicator-none', 'shadcn.chart-tooltip-label-custom', 'shadcn.chart-tooltip-label-formatter', 'shadcn.chart-tooltip-label-none', 'shadcn.checkbox', 'shadcn.code-block', 'shadcn.collapsible', 'shadcn.dialog', 'shadcn.drawer', 'shadcn.dropdown-menu', 'shadcn.empty', 'shadcn.field', 'shadcn.field-layout', 'shadcn.field-separator', 'shadcn.field-text', 'shadcn.form', 'shadcn.hover-card', 'shadcn.input', 'shadcn.input-group', 'shadcn.item', 'shadcn.item-group', 'shadcn.kbd', 'shadcn.label', 'shadcn.marker', 'shadcn.menubar', 'shadcn.message', 'shadcn.native-select', 'shadcn.navigation-menu', 'shadcn.pagination', 'shadcn.popover', 'shadcn.progress', 'shadcn.questionnaire', 'shadcn.radio-group', 'shadcn.separator', 'shadcn.skeleton', 'shadcn.slider', 'shadcn.sonner', 'shadcn.spinner', 'shadcn.switch', 'shadcn.table', 'shadcn.tabs', 'shadcn.textarea', 'shadcn.toast', 'shadcn.toggle', 'shadcn.toggle-group', 'shadcn.tooltip', 'shadcn.trace', 'shadcn.typography'])
  assert.ok(ids.every(id => !/^ui\./.test(id)))
})
