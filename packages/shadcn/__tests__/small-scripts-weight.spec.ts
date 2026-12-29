// What a page with one look alone costs on the site `culm init` makes (its header, footer and centreMaxWidth count): css bytes and elements, each under
// core's default limits. Script bytes are the modules' own (__tests__/islands.spec.ts) and core's island script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { compilePage, createRegistry, insertBlock, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { kitSite } from './fixture.ts'

/** css bytes, elements, script bytes (the module and core's island script). */
const EXPECTED: Record<string, Record<string, number[]>> = {
  'new-york': {
    'context-menu/default': [15043, 78, 5010],
    'context-menu/basic': [10690, 37, 5010],
    'context-menu/sides': [10447, 37, 5010],
    'context-menu/submenu': [13377, 56, 5010],
    'context-menu/shortcuts': [11117, 47, 5010],
    'context-menu/groups': [11523, 63, 5010],
    'context-menu/icons': [11364, 48, 5010],
    'context-menu/checkboxes': [11495, 46, 5010],
    'context-menu/radio': [11478, 49, 5010],
    'context-menu/destructive': [11364, 44, 5010],
    'resizable/default': [10206, 43, 5932],
    'resizable/handle': [9361, 35, 5932],
    'resizable/vertical': [9378, 35, 5932],
    'resizable/rtl': [10115, 43, 5932],
    'input-otp/default': [13587, 57, 5263],
    'input-otp/digits': [13535, 57, 5263],
    'input-otp/separator': [13053, 63, 5263],
    'input-otp/pattern': [13711, 60, 5263],
    'input-otp/disabled': [13723, 60, 5263],
    'input-otp/controlled': [13434, 57, 5263],
    'input-otp/invalid': [13024, 63, 5263],
    'input-otp/four-digits': [13587, 51, 5263],
    'input-otp/alphanumeric': [13711, 60, 5263],
  },
  'nova': {
    'context-menu/default': [15442, 82, 5010],
    'context-menu/basic': [10832, 37, 5010],
    'context-menu/sides': [10589, 37, 5010],
    'context-menu/submenu': [13590, 56, 5010],
    'context-menu/shortcuts': [11259, 47, 5010],
    'context-menu/groups': [11706, 63, 5010],
    'context-menu/icons': [11392, 48, 5010],
    'context-menu/checkboxes': [11640, 46, 5010],
    'context-menu/radio': [12531, 59, 5010],
    'context-menu/destructive': [11392, 44, 5010],
    'resizable/default': [10144, 43, 5932],
    'resizable/handle': [9345, 35, 5932],
    'resizable/vertical': [9349, 35, 5932],
    'resizable/rtl': [10169, 43, 5932],
    'input-otp/default': [13360, 57, 5263],
    'input-otp/digits': [13308, 57, 5263],
    'input-otp/separator': [12866, 63, 5263],
    'input-otp/pattern': [13484, 60, 5263],
    'input-otp/disabled': [13496, 60, 5263],
    'input-otp/controlled': [13207, 57, 5263],
    'input-otp/invalid': [13016, 63, 5263],
    'input-otp/four-digits': [13360, 51, 5263],
    'input-otp/alphanumeric': [13484, 60, 5263],
  },
  'rhea': {
    'context-menu/default': [15820, 82, 5010],
    'context-menu/basic': [11183, 37, 5010],
    'context-menu/sides': [10939, 37, 5010],
    'context-menu/submenu': [13966, 56, 5010],
    'context-menu/shortcuts': [11646, 47, 5010],
    'context-menu/groups': [12093, 63, 5010],
    'context-menu/icons': [11779, 48, 5010],
    'context-menu/checkboxes': [11990, 46, 5010],
    'context-menu/radio': [12917, 59, 5010],
    'context-menu/destructive': [11779, 44, 5010],
    'resizable/default': [10144, 43, 5932],
    'resizable/handle': [9345, 35, 5932],
    'resizable/vertical': [9349, 35, 5932],
    'resizable/rtl': [10169, 43, 5932],
    'input-otp/default': [13019, 57, 5263],
    'input-otp/digits': [12967, 57, 5263],
    'input-otp/separator': [12543, 63, 5263],
    'input-otp/pattern': [13143, 60, 5263],
    'input-otp/disabled': [13155, 60, 5263],
    'input-otp/controlled': [12866, 57, 5263],
    'input-otp/invalid': [12730, 63, 5263],
    'input-otp/four-digits': [13019, 51, 5263],
    'input-otp/alphanumeric': [13143, 60, 5263],
  },
}

test('context menu, resizable and input OTP: each look alone fits a page; its css, elements and scripts', { timeout: 300_000 }, async (t) => {
  const site = await kitSite()
  const got: Record<string, Record<string, number[]>> = {}
  try {
    const project = await openProject(site)
    const doc = project.loaded.doc!
    const home = doc.pages.find((p) => p.slug === '/')!
    for (const style of STYLES) {
      const registry = createRegistry()
      const plugin = makePlugin(style)
      registry.use(plugin)
      got[style] = {}
      for (const block of plugin.blocks!.filter((b) => ['shadcn.context-menu', 'shadcn.resizable', 'shadcn.input-otp'].includes(b.id)))
        for (const look of block.looks) {
          const inserted = insertBlock(registry, block.id, look.id, 'x')
          assert.ok(inserted.ok)
          let field = false
          walk(inserted.root, (n) => void (field ||= n.kind === 'field'))
          const root: Node = field ? { id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [inserted.root] } : inserted.root
          const page = { ...home, root: { ...home.root, children: [root] } }
          const out = compilePage({ ...doc, pages: [page] }, page.id, { registry })
          assert.ok(out.ok, out.ok ? '' : JSON.stringify(out.problems))
          const stats = out.stats as any
          const css = stats.styleBytes - (stats.styleExempt ?? 0)
          const scripts = ['live', 'nav', 'islands', 'pointer', 'tools', 'frame', 'modules'].reduce((a, k) => a + (stats.scriptBytes[k] || 0), 0)
          got[style][`${block.id.slice(7)}/${look.id}`] = [css, stats.elements, scripts]
        }
    }
  } finally {
    await rm(dirname(site), { recursive: true, force: true })
  }
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(got, EXPECTED)
})
