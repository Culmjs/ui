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
    'context-menu/default': [15149, 79, 5879],
    'context-menu/basic': [10815, 38, 5879],
    'context-menu/sides': [10634, 80, 5879],
    'context-menu/submenu': [13503, 57, 5879],
    'context-menu/shortcuts': [11251, 48, 5879],
    'context-menu/groups': [11674, 64, 5879],
    'context-menu/icons': [11518, 49, 5879],
    'context-menu/checkboxes': [11616, 47, 5879],
    'context-menu/radio': [11575, 50, 5879],
    'context-menu/rtl': [15823, 92, 5879],
    'context-menu/destructive': [11518, 45, 5879],
    'resizable/default': [9997, 43, 4802],
    'resizable/handle': [9283, 35, 4802],
    'resizable/vertical': [9357, 35, 4802],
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
    'context-menu/default': [15546, 83, 5879],
    'context-menu/basic': [10957, 38, 5879],
    'context-menu/sides': [10776, 80, 5879],
    'context-menu/submenu': [13716, 57, 5879],
    'context-menu/shortcuts': [11393, 48, 5879],
    'context-menu/groups': [11857, 64, 5879],
    'context-menu/icons': [11546, 49, 5879],
    'context-menu/checkboxes': [11752, 47, 5879],
    'context-menu/radio': [12661, 60, 5879],
    'context-menu/rtl': [16447, 96, 5879],
    'context-menu/destructive': [11546, 45, 5879],
    'resizable/default': [9894, 43, 4802],
    'resizable/handle': [9264, 35, 4802],
    'resizable/vertical': [9273, 35, 4802],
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
    'context-menu/default': [15924, 83, 5879],
    'context-menu/basic': [11308, 38, 5879],
    'context-menu/sides': [11126, 80, 5879],
    'context-menu/submenu': [14092, 57, 5879],
    'context-menu/shortcuts': [11780, 48, 5879],
    'context-menu/groups': [12244, 64, 5879],
    'context-menu/icons': [11933, 49, 5879],
    'context-menu/checkboxes': [12102, 47, 5879],
    'context-menu/radio': [13047, 60, 5879],
    'context-menu/rtl': [16894, 96, 5879],
    'context-menu/destructive': [11933, 45, 5879],
    'resizable/default': [9894, 43, 4802],
    'resizable/handle': [9264, 35, 4802],
    'resizable/vertical': [9273, 35, 4802],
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
          const out = compilePage({ ...doc, pages: [page] }, page.id, { registry, limits: { css: false } })
          assert.ok(out.ok, out.ok ? '' : JSON.stringify(out.problems))
          const stats = out.stats as any
          const css = stats.styleBytes - (stats.styleExempt ?? 0)
          const scripts = ['live', 'nav', 'islands', 'pointer', 'tools', 'frame', 'modules'].reduce((a, k) => a + (stats.scriptBytes[k] || 0), 0)
          // the right-to-left menu has two submenus, each an anchored layer of its own: its guide and the README say to raise the limit
          assert.ok(css <= (block.id === 'shadcn.context-menu' && look.id === 'rtl' ? 17_000 : 16_000), `${style} ${block.id}/${look.id}: ${css} B of css`)
          got[style][`${block.id.slice(7)}/${look.id}`] = [css, stats.elements, scripts]
        }
    }
  } finally {
    await rm(dirname(site), { recursive: true, force: true })
  }
  t.diagnostic(JSON.stringify(got))
  assert.deepEqual(got, EXPECTED)
})
