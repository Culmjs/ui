// What a page with one look alone costs on the site `culm init` makes (its header, footer and centreMaxWidth count): css bytes and elements, each under
// core's default limits. Script bytes are the modules' own (__tests__/islands.spec.ts) and core's island script.
import test from 'node:test'
import assert from 'node:assert/strict'
import { rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { compilePage, emptySite, createRegistry, insertBlock, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { openProject } from '@culmjs/tools'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'
import { kitSite } from './fixture.ts'

/** css bytes, elements, script bytes (the module and core's island script). */
const EXPECTED: Record<string, Record<string, number[]>> = {
  'new-york': {
    'context-menu/default': [15572, 78, 6350],
    'context-menu/basic': [11053, 38, 6350],
    'context-menu/sides': [10941, 80, 6350],
    'context-menu/submenu': [13775, 56, 6350],
    'context-menu/shortcuts': [11489, 48, 6350],
    'context-menu/groups': [11912, 64, 6350],
    'context-menu/icons': [11756, 49, 6350],
    'context-menu/checkboxes': [11854, 47, 6350],
    'context-menu/radio': [11867, 50, 6350],
    'context-menu/rtl': [16054, 90, 6350],
    'context-menu/destructive': [11756, 45, 6350],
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
    'context-menu/default': [15642, 83, 6350],
    'context-menu/basic': [11195, 38, 6350],
    'context-menu/sides': [11083, 80, 6350],
    'context-menu/submenu': [13812, 57, 6350],
    'context-menu/shortcuts': [11631, 48, 6350],
    'context-menu/groups': [12095, 64, 6350],
    'context-menu/icons': [11784, 49, 6350],
    'context-menu/checkboxes': [11990, 47, 6350],
    'context-menu/radio': [12899, 60, 6350],
    'context-menu/rtl': [16201, 96, 6350],
    'context-menu/destructive': [11784, 45, 6350],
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
    'context-menu/default': [15810, 83, 6350],
    'context-menu/basic': [11546, 38, 6350],
    'context-menu/sides': [11433, 80, 6350],
    'context-menu/submenu': [14188, 57, 6350],
    'context-menu/shortcuts': [12018, 48, 6350],
    'context-menu/groups': [12482, 64, 6350],
    'context-menu/icons': [12171, 49, 6350],
    'context-menu/checkboxes': [12340, 47, 6350],
    'context-menu/radio': [13285, 60, 6350],
    'context-menu/rtl': [16441, 96, 6350],
    'context-menu/destructive': [12171, 45, 6350],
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

test('context menu: every look validates as the child of a box in a column section, at most 8 deep', () => {
  for (const style of STYLES) {
    const registry = createRegistry()
    registry.use(makePlugin(style))
    for (const look of makePlugin(style).blocks!.find((b) => b.id === 'shadcn.context-menu')!.looks) {
      const inserted = insertBlock(registry, 'shadcn.context-menu', look.id, 'x')
      assert.ok(inserted.ok)
      const deep = (n: Node): number => 1 + Math.max(0, ...(n.children ?? []).map(deep))
      assert.ok(deep(inserted.root) <= 8, `${style} ${look.id}: ${deep(inserted.root)} deep`)
      const section = { id: 'sec', kind: 'column', name: 'Section', slot: {}, children: [{ id: 'bx', kind: 'box', name: 'Box', slot: {}, children: [inserted.root] }] } as unknown as Node
      const site = emptySite('A', makePlugin(style).looks![0])
      site.pages[0].root.children = [section]
      const out = compilePage(site, site.pages[0].id, { registry, limits: { css: false } })
      assert.ok(out.ok, out.ok ? '' : `${style} ${look.id}: ${JSON.stringify(out.problems)}`)
    }
  }
})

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
