// What a page with one look alone costs on the site `culm init` makes (its header, footer and centreMaxWidth count): css bytes and elements, each under
// core's default limits, but shadcn.input-otp's form look (a card with its field, about 18,300 B of css): a site sets `limits: { css: 24000 }` in culm.json.
// Script bytes are the modules' own (__tests__/islands.spec.ts) and core's island script.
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
    'resizable/default': [10341, 47, 5932],
    'resizable/handle': [9483, 38, 5932],
    'resizable/vertical': [9500, 38, 5932],
    'resizable/rtl': [10381, 47, 5932],
    'input-otp/default': [14450, 57, 5970],
    'input-otp/digits': [14398, 57, 5970],
    'input-otp/separator': [13703, 63, 5970],
    'input-otp/pattern': [14574, 60, 5970],
    'input-otp/disabled': [14586, 60, 5970],
    'input-otp/controlled': [14297, 57, 5970],
    'input-otp/invalid': [13703, 63, 5970],
    'input-otp/four-digits': [14450, 51, 5970],
    'input-otp/alphanumeric': [14574, 60, 5970],
    'input-otp/rtl': [14398, 57, 5970],
    'input-otp/form': [18352, 73, 5970],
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
    'resizable/default': [10150, 47, 5932],
    'resizable/handle': [9467, 38, 5932],
    'resizable/vertical': [9471, 38, 5932],
    'resizable/rtl': [10307, 47, 5932],
    'input-otp/default': [14538, 57, 5970],
    'input-otp/digits': [14486, 57, 5970],
    'input-otp/separator': [13831, 63, 5970],
    'input-otp/pattern': [14662, 60, 5970],
    'input-otp/disabled': [14674, 60, 5970],
    'input-otp/controlled': [14385, 57, 5970],
    'input-otp/invalid': [13831, 63, 5970],
    'input-otp/four-digits': [14538, 51, 5970],
    'input-otp/alphanumeric': [14662, 60, 5970],
    'input-otp/rtl': [14486, 57, 5970],
    'input-otp/form': [18437, 73, 5970],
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
    'resizable/default': [10150, 47, 5932],
    'resizable/handle': [9467, 38, 5932],
    'resizable/vertical': [9471, 38, 5932],
    'resizable/rtl': [10307, 47, 5932],
    'input-otp/default': [14197, 57, 5970],
    'input-otp/digits': [14145, 57, 5970],
    'input-otp/separator': [13508, 63, 5970],
    'input-otp/pattern': [14321, 60, 5970],
    'input-otp/disabled': [14333, 60, 5970],
    'input-otp/controlled': [14044, 57, 5970],
    'input-otp/invalid': [13508, 63, 5970],
    'input-otp/four-digits': [14197, 51, 5970],
    'input-otp/alphanumeric': [14321, 60, 5970],
    'input-otp/rtl': [14145, 57, 5970],
    'input-otp/form': [18221, 73, 5970],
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
          if (inserted.root.kind === 'form') field = false
          const root: Node = field ? { id: 'fm', kind: 'form', name: 'Form', slot: {}, props: { formId: 'f' }, children: [inserted.root] } : inserted.root
          const page = { ...home, root: { ...home.root, children: [root] } }
          const big = block.id === 'shadcn.input-otp' && look.id === 'form'
          const out = compilePage({ ...doc, pages: [page] }, page.id, { registry, ...(big ? { limits: { css: 24000 } } : {}) })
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
