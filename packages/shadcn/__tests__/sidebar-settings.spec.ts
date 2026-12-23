import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { CSS_LIMITS } from '../src/blocks/sidebar-screens.ts'

// The sidebar and its screens: every visible word and address is a setting, a setting writes both copies (the page's and the phone sheet's), and the guide names only settings that exist.
const IDS = ['shadcn.sidebar-09', 'shadcn.sidebar-16', 'shadcn.sidebar-11', 'shadcn.sidebar-10', 'shadcn.sidebar-13', 'shadcn.sidebar-14', 'shadcn.sidebar-04', 'shadcn.sidebar-08', 'shadcn.sidebar-06', 'shadcn.sidebar-05', 'shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-03', 'shadcn.sidebar-07']
const LOOKS: Record<string, string[]> = { 'shadcn.sidebar-07': ['default', 'tooltips'] }
const insert = (style: StyleName, id: string, look = 'default') => {
  const registry = createRegistry()
  registry.use(makePlugin(style))
  const r = insertBlock(registry, id, look, 'x1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  return { registry, root: r.root as Node }
}
const html = (style: StyleName, registry: ReturnType<typeof createRegistry>, root: Node, what = '') => {
  const site = emptySite('Ada', makePlugin(style).looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.children = [root]
  const c = compilePage(site, 'home', { registry })
  assert.ok(c.ok, `${what}: ${c.ok ? '' : JSON.stringify(c.problems)}`)
  return c.html
}
const count = (h: string, s: string) => h.split(s).length - 1

test('every setting of the sidebar blocks arrives in both copies (page and phone sheet), in three styles', () => {
  for (const style of STYLES)
    for (const id of IDS)
      for (const look of LOOKS[id] ?? ['default']) {
        const { registry, root } = insert(style, id, look)
        const block = makePlugin(style).blocks!.find((b) => b.id === id)!
        for (const s of block.settings) {
          const link = s.type === 'link'
          const value = link ? { url: `https://example.com/${s.key}` } : `Word ${s.key}`
          const r = applySetting(registry, root, s.key, value as never)
          assert.ok(r.ok, `${id} ${s.key}: ${r.ok ? '' : JSON.stringify(r.problems)}`)
          const out = html(style, registry, r.root, `${style} ${id} ${look} ${s.key}`)
          const needle = link ? `example.com/${s.key}` : `Word ${s.key}`
          // the breadcrumb is one copy by design (the phone sheet has none); sidebar-10's page header and popover are one copy too
          // sidebar-13's sidebar is a plain column (hidden below 768 px, never a sheet): one copy of everything
          // sidebar-09's mail list is not in the phone's sheet (shadcn's `hidden md:flex`): one copy
          const want = (id === 'shadcn.sidebar-09' && /^(mail\d|unreads|search)/.test(s.key)) || s.key === 'page' || s.key === 'crumb' || s.key === 'crumb2' || id === 'shadcn.sidebar-13' || (id === 'shadcn.sidebar-10' && /^(editWords|starName|pageMoreName|action\d+)$/.test(s.key)) ? 1 : /^tip\d/.test(s.key) && look === 'default' ? 0 : 2
          assert.ok(count(out, needle) >= want, `${style} ${id} (${look}) ${s.key}: ${count(out, needle)} copies of ${needle}, wanted ${want}`)
        }
      }
})

test('page marks the rows with those words in both copies and clears the others', () => {
  const { registry, root } = insert('new-york', 'shadcn.sidebar-03')
  const r = applySetting(registry, root, 'page', 'Installation')
  assert.ok(r.ok)
  const marked: string[] = []
  walk(r.root, (n: Node) => { if ((n.props as { current?: boolean } | undefined)?.current) marked.push(n.id) })
  assert.deepEqual(marked.filter((m) => !m.includes('bcpga')).sort(), ['x1.g0i0s0b', 'x1.mg0i0s0b'].sort())
})

test('every visible word of the desktop copy is written by a setting', () => {
  for (const id of IDS) {
    const { root } = insert('new-york', id, id === 'shadcn.sidebar-07' ? 'tooltips' : 'default')
    const block = makePlugin('new-york').blocks!.find((b) => b.id === id)!
    // the two function settings write the user's words in a label and a text (and the initials in a scene mark)
    const FN: Record<string, string[]> = { ...Object.fromEntries(['inbox', 'drafts', 'sent', 'junk', 'trash'].map((f, i) => [`shadcn.sidebar.folder${i + 1}`, [`g0i${i}b.props.label`, `g0i${i}t1.props.runs`, `title${f}.props.runs`]])), 'shadcn.sidebar.unreads': ['unreads.props.label', 'uword.props.runs'], 'shadcn.sidebar.userName': ['userb.props.label', 'usert1.props.runs', 'umenu0vt.props.runs'], 'shadcn.sidebar.headerTitle': ['verb.props.label', 'vert1.props.runs', 'docb.props.label', 'doct1.props.runs', 'teamb.props.label', 'teamt1.props.runs'], 'shadcn.sidebar.userInitials': ['userbx.props.marks.1.label', 'umenu0va.props.marks.1.label'] }
    const targets = new Set(block.settings.flatMap((s) => [...(s.actions ?? []).flatMap((a) => (a.do === 'set' ? [a.path].flat() : [])), ...(FN[s.fn ?? ''] ?? [])]).map((p) => p.replace(/^m/, '')))
    const missing: string[] = []
    const skip = (n: Node) => n.id.startsWith('x1.bc') || n.id.startsWith('x1.mtrig')
    const visit = (n: Node, inSheet: boolean) => {
      if (n.id === 'x1.sheet') return
      const local = n.id.replace(/^x1\./, '')
      const p = (n.props ?? {}) as { label?: string; runs?: unknown; placeholder?: string; marks?: { label?: string }[] }
      const need: [string, boolean][] = [
        ['props.label', typeof p.label === 'string' && p.label !== ''],
        ['props.runs', Array.isArray(p.runs)],
        ['props.placeholder', typeof p.placeholder === 'string'],
        ['props.marks.1.label', Array.isArray(p.marks) && p.marks.length > 1 && p.marks.some((m) => m.label)],
        ['props.marks.0.label', Array.isArray(p.marks) && p.marks.length === 1 && !!p.marks[0].label],
      ]
      // a row's name (the button's label and the text beside it) is written by the row's function setting (`shadcn.sidebar.item<n>`, `.sub<n>`)
      const named = /^(g\d+i\d+(s\d+)?|mn\d+|apg\d+r\d+|t\d+)bn?$/.test(local) && block.settings.some((s) => /^shadcn\.sidebar\.(item|sub|main|action|tree)\d+$/.test(s.fn ?? ''))
      for (const [field, has] of need) if (has && !skip(n) && !inSheet && !named && !targets.has(`${local}.${field}`)) missing.push(`${local}.${field}`)
      n.children?.forEach((c) => visit(c, inSheet))
    }
    visit(root, false)
    // the rail, the one hidden-title text and the project "More" names are in the settings by `both` or explicit lists; anything left is a word with no setting
    assert.deepEqual(missing, [], `${id}: visible words with no setting`)
  }
})

test('every guide names only settings that exist, fits core\'s 500 characters, and carries the shared lines', () => {
  const CORE = new Set(['limits.css'])
  for (const style of STYLES)
    for (const id of IDS) {
      const b = makePlugin(style).blocks!.find((x) => x.id === id)!
      const keys = new Set(b.settings.map((x) => x.key))
      assert.ok(b.guide!.length <= 500, `${id}: guide is ${b.guide!.length}`)
      for (const w of b.guide!.match(/\b[a-z]+\d*(?:[A-Z]\w*)?\b/g) ?? []) {
        // setting-shaped words: `item1`, `headerTitle`; the range `item1 to item25` names two real keys
        if (/\d$|[a-z][A-Z]/.test(w)) assert.ok(keys.has(w) || CORE.has(w) || w === 'culmJson', `${id}: the guide names ${w}`)
      }
      for (const x of b.settings.filter((y) => y.type === 'link')) assert.ok(x.key.endsWith('Link'), `${id}: ${x.key}`)
      // sidebar-13 has no phone copy and starts closed (a dialog)
      if (id === 'shadcn.sidebar-13') {
        assert.match(b.guide!, /one copy/)
        assert.match(b.guide!, /Opens on a click/)
        continue
      }
      assert.match(b.guide!, /phone sheet \(ids with an m prefix\); a hand edit goes in both/)
      assert.match(b.guide!, /One wrapper at most/)
      assert.match(b.guide!, /Starts open/)
    }
})

test('the css ceiling of a screen over it is in its guide, and the weight test\'s measure fits it', async () => {
  for (const [id, l] of Object.entries(CSS_LIMITS)) {
    const guide = makePlugin('new-york').blocks!.find((b) => b.id === id)!.guide!
    assert.ok(guide.includes(`Set limits.css to ${l.limit} in culm.json`), id)
    if (l.tooltips) assert.ok(guide.includes(`${l.tooltips} with tooltips`), id)
  }
})
