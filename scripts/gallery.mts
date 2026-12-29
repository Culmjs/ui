// The gallery: a Culm site with one page per shadcn.* block, each cell one composition (a look with its settings), labelled, for inspecting by eye.
// Run: npm run gallery [-- <outDir> <lookId> <style>]   (defaults: a new folder under the OS temp dir, shadcn-neutral, new-york; the other styles are nova and rhea)
// A cell is every composition of `everyComposition()`, plus labelled "sample:" cells for what that list never draws: text settings with a sample value,
// switches off, the settings that only show in combination (bubble reactions, typography spacing).
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, rm, symlink, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk, type Node } from '@culmjs/core'
import { makePlugin } from '../packages/shadcn/src/index.ts'
import { buildKit, everyComposition, CULM, REPO } from '../packages/shadcn/__tests__/fixture.ts'
import { PHOTO } from '../packages/shadcn/__browser__/photo.ts'

type Comp = Record<string, unknown>
type Setting = { key: string; type: string; options?: { value: string }[] }
// `own`: the settings the label names (a sample's `shown` parts are not), used to tell what a closed dialog can show
type Cell = { c: Comp; words: string; before?: Comp; tree?: Node; own?: Comp }

// no outDir: a fresh private folder, never a fixed path that is then deleted
const out = process.argv[2] ?? join(await mkdtemp(join(tmpdir(), 'culm-ui-gallery-')), 'site')
// the style's own plug-in, loaded by the site the way an author writes it ("@culmjs/ui-shadcn/nova")
const STYLE = process.argv[4] ?? 'new-york'
if (STYLE !== 'new-york' && STYLE !== 'nova' && STYLE !== 'rhea') throw new Error(`no style ${STYLE}; the kit has new-york, nova, rhea`)
const ui = makePlugin(STYLE)
const look = (ui.looks ?? []).find((l) => l.id === (process.argv[3] ?? 'shadcn-neutral'))
if (!look) throw new Error(`no look ${process.argv[3]}; the kit has ${(ui.looks ?? []).map((l) => l.id).join(', ')}`)

// the next line deletes `out`: only a folder this script made (it holds the marker) or an empty one, never one that holds other files (a typo, `.`)
const MARK = '.culm-gallery'
if (existsSync(out) && !existsSync(join(out, MARK)) && ((await readdir(out).catch(() => ['not a folder'])).length > 0)) {
  console.error(`refusing to delete ${out}: it is not empty and has no ${MARK} marker, so this script did not make it. Pass a new or empty folder, or delete it yourself.`)
  process.exit(1)
}
buildKit() // the site imports the kit from dist/
await rm(out, { recursive: true, force: true })
execFileSync('node', [CULM, 'init', out], { stdio: 'pipe' })
await writeFile(join(out, MARK), 'made by scripts/gallery.mts: it may delete this folder\n')
// the message scroller's page holds replay looks beside plain ones, so both modules (16,029 B): 20,000 is the line its guide gives
await writeFile(join(out, 'culm.json'), JSON.stringify({ plugins: [STYLE === 'new-york' ? '@culmjs/ui-shadcn' : `@culmjs/ui-shadcn/${STYLE}`], out: 'dist', limits: { css: false, appScripts: 20_000 } }))
await mkdir(join(out, 'node_modules/@culmjs'), { recursive: true })
await symlink(REPO, join(out, 'node_modules/@culmjs/ui-shadcn'))
// core takes no data: address for an image, so the gate's sample picture is a site asset
const PICTURE = '/assets/gallery-photo.svg'
await mkdir(join(out, 'assets'), { recursive: true })
await writeFile(join(out, 'assets/gallery-photo.svg'), Buffer.from(PHOTO.split(',')[1], 'base64'))

const registry = createRegistry()
registry.use(ui)
const inserted = (c: Comp) => {
  const r = insertBlock(registry, c.block as string, c.look as string, c.id as string)
  if (!r.ok) throw new Error(JSON.stringify(r.problems))
  return r.root
}
const needsForm = (c: Comp) => {
  // the composition's settings count: the calendar's `posts` adds its field
  let root = inserted(c)
  for (const [k, v] of Object.entries(c)) {
    if (['block', 'look', 'id'].includes(k)) continue
    const r = applySetting(registry, root, k, v as string | boolean)
    if (r.ok) root = r.root
  }
  const kinds = new Set<string>()
  walk(root, (n) => kinds.add(n.kind))
  return kinds.has('field') && !kinds.has('form')
}
// a form cannot hold a module (the Select): a column between them
const column = (c: Comp, child: unknown) => ({ kind: 'column', id: `fw${c.id}`, name: 'Field', slot: {}, children: [child] })
const withForm = (c: Comp, child: unknown = c) => (needsForm(c) ? { kind: 'form', id: `fm${c.id}`, name: 'Form', slot: {}, props: { formId: `f${c.id}` }, children: [c.block === 'shadcn.select' ? column(c, child) : child] } : child)
// core counts compiled elements, not nodes: compile the composition alone (its inserted nodes; the short form is expanded by `culm build`)
const elements = (children: unknown[]) => {
  const site = emptySite('Ada', look)
  site.pages[0].root.children = children as Node[]
  const page = compilePage(site, 'home', { registry })
  if (!page.ok) throw new Error(JSON.stringify(page.problems))
  return page.stats.elements
}
const base = elements([])
const size = (c: Comp) => elements([withForm(c, inserted(c))]) - base + 4 // + its cell's column and label
/** Whether the setting changes the composition's tree (it does nothing on a look that has no such part). */
const changes = (c: Comp, key: string, value: string | boolean, shown: Comp = {}) => {
  // `shown`: the parts and links a sample has on (an optional part is absent until its setting puts it in, and a setting of the part does nothing before)
  let root = inserted(c)
  for (const [k, v] of Object.entries(shown)) { const r = applySetting(registry, root, k, v as string); if (r.ok) root = r.root }
  try {
    const r = applySetting(registry, root, key, value)
    return r.ok && JSON.stringify(r.root) !== JSON.stringify(root)
  } catch {
    // a setting function refuses with a sentence: a sample word is no key (command's hotkey), and an inline command has no dialog
    return false
  }
}

const blocks = (ui.blocks ?? []) as (NonNullable<typeof ui.blocks>[number] & { settings?: Setting[] })[]
const settingsOf = (id: string) => blocks.find((b) => b.id === id)?.settings ?? []
const words = (c: Comp) => {
  const { block: _b, id: _i, look: l, ...settings } = c
  const set = Object.entries(settings).filter(([k]) => k !== 'src').map(([k, v]) => `${k}=${typeof v === 'object' ? 'link' : v}`)
  return [l, ...(set.length ? [set.join(', ')] : [])].join(' · ')
}

const cells = new Map<string, Cell[]>()
const add = (cell: Cell) => cells.set(cell.c.block as string, [...(cells.get(cell.c.block as string) ?? []), cell])

// every composition; an image look gets the sample picture
for (const c of everyComposition(ui)) {
  const withPicture = settingsOf(c.block as string).some((s) => s.key === 'src') && changes(c, 'src', PICTURE) ? { ...c, src: PICTURE } : c
  const { block: _b, id: _i, look: _l, ...own } = c
  add({ c: withPicture, words: words(withPicture), own })
}

// the extras, each labelled as a sample
let n = 0
const sample = (c: Comp, extra: Comp, before?: Comp, shown: Comp = {}) => {
  n++
  const cell = { ...c, ...shown, ...extra, id: `s${n}` } // `shown`: the parts and links on, so the sample is seen; the label names only the extra
  add({ c: cell, words: `sample: ${Object.entries(extra).map(([k, v]) => `${k}=${v}`).join(', ')} (${c.look})`, before: before && { ...before, id: `sb${n}` }, own: extra })
}
for (const b of blocks) {
  const settings = settingsOf(b.id)
  const linkAndShow = [
    ...settings.filter((s) => s.type === 'select').flatMap((s) => (s.options ?? []).filter((o) => o.value === 'show' || o.value === 'link').map((o) => [s.key, o.value])),
    ...settings.filter((s) => s.type === 'link').map((s) => [s.key, { page: '/' }]),
  ]
  const arrangement = Object.fromEntries(linkAndShow)
  // the first look a setting changes: a text setting with a sample value, a switch off
  const onFirstLook = (key: string, value: string | boolean) => {
    const l = b.looks.find((lk) => changes({ block: b.id, look: lk.id, id: 'p' }, key, value, arrangement))
    if (l) sample({ block: b.id, look: l.id }, { [key]: value }, undefined, arrangement)
  }
  for (const s of settings) {
    if (s.type === 'text' && !/^(src\d*|alt|formId)$/.test(s.key)) onFirstLook(s.key, s.key === 'icon' ? 'star' : s.key === 'group' ? 'sample-group' : `Sample ${s.key}`) // icon and group take a name
    if (s.type === 'switch') onFirstLook(s.key, false)
  }
}
// dependent settings, shown with the setting they depend on
for (const [key, option] of [['side', 'top'], ['side', 'bottom'], ['reactionAlign', 'start'], ['reactionAlign', 'end'], ['moreReactions', 'show']]) {
  sample({ block: 'shadcn.bubble', look: 'default' }, { reactions: 'show', [key]: option })
}
for (const spaced of ['no', 'yes']) sample({ block: 'shadcn.typography', look: 'p' }, { spaced }, { block: 'shadcn.typography', look: 'p' })
// shadcn's docs demo ends at 66 (the bar starts at 13 and grows to 66 after 500 ms): the default look at 66 grows on load, so reload the page to see it
sample({ block: 'shadcn.progress', look: 'default' }, { value: 66 })

// Open overlays. A disclosure opens statically: the collapsible's `expanded` state starts on (its tree with `initial: 'on'`, drawn as inserted otherwise).
// A modal dialog does not: core compiles its layer to a <dialog> that only showModal() shows (compile/elements.ts:593-602 writes no `open` attribute for it, and base css hides
// `dialog:not([open])`, style/baseCss.ts:95); `props.open` on load is for a manual popover only (validate/tree.ts:1975-1980). So each open dialog is a page of its own (the modal covers its
// whole page) and scripts/gallery-all.sh adds a click on its trigger after load; the cell says so.
for (const lk of ['default', 'still']) {
  n++
  const c = { block: 'shadcn.collapsible', look: lk, id: `s${n}` }
  const root = inserted(c) as Node & { state: { initial: string }[] }
  root.state[0].initial = 'on'
  add({ c, words: `sample: open (${lk})`, tree: root })
}
// The popups (popover, hover card, tooltip, dropdown menu, menubar, navigation menu) are anchored popover layers: closed at load (core refuses an auto popover open at load), so their open samples are pages a click opens, like the dialog's (below). A panel hangs outside its trigger's box, so an open cell needs no room of its own: the page is a page of its own.
const PANEL_ROOM: Record<string, [number, number, number, number]> = {}
// The popover and the dropdown menu are anchored popover layers: closed at load (core refuses an auto popover open at load), so their open samples are pages a click opens, like the dialog's (below).
const NOTE = 'opened by the gallery: core has no static open dialog; a toast has its open switch on'
const POPUPS = ['shadcn.toast', 'shadcn.sonner'] // a manual popover: its `open` switch shows it at load, so an open page needs no click (the click on its trigger is then a no-op)
const OVERLAYS = ['shadcn.popover', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.dropdown-menu', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.menubar', 'shadcn.navigation-menu', 'shadcn.date-picker', ...POPUPS]
const overlays: [string, Comp, string][] = [] // block, composition, label
const opened = (block: string, look = 'default') => {
  n++
  overlays.push([block, { block, look, id: `s${n}` }, `sample: open (${look}) · ${NOTE}`])
}
opened('shadcn.dialog')
opened('shadcn.alert-dialog')
for (const look of ['right', 'left', 'top', 'bottom']) opened('shadcn.sheet', look) // a sheet is a dialog layer placed at its side: open on a page of its own, sliding in
opened('shadcn.drawer') // a drawer is a dialog layer pinned to the bottom edge: open on a page of its own, sliding in
opened('shadcn.menubar') // the menus are state panels: the page's first button (the File trigger, Getting started) is clicked open, as for a dialog
opened('shadcn.navigation-menu')
for (const look of registry.block('shadcn.popover')!.looks.map((l) => l.id)) opened('shadcn.popover', look) // a popover layer: the page's first button is clicked open
for (const look of ['default', 'checkboxes', 'radio']) opened('shadcn.dropdown-menu', look)
for (const look of registry.block('shadcn.date-picker')!.looks.map((l) => l.id)) opened('shadcn.date-picker', look) // a popover layer: the page's first button is clicked open
for (const b of ['shadcn.hover-card', 'shadcn.tooltip']) for (const look of registry.block(b)!.looks.map((l) => l.id)) opened(b, look) // a click opens a hover card (it toggles) and a tooltip (a manual popover stays open while the button has the focus)
for (const b of POPUPS) {
  n++
  overlays.push([b, { block: b, look: 'default', id: `s${n}`, open: true }, `sample: open (default) · ${NOTE}`])
}
// (the variant settings only show on the buttons inside the open dialog: every value of each is one of the compositions, drawn open by the rule below)
// A closed dialog draws only its trigger. So a cell whose settings do not change the trigger would look the same as the plain one: it is drawn open instead, on a page of its own;
// a cell that changes the trigger stays on the closed page (and a cell that changes both is on both).
const applied = (block: string, own: Comp) => {
  let root = inserted({ block, look: registry.block(block)!.looks[0].id, id: 'a' }) // the first look: a sheet has four sides, no `default`
  for (const [k, v] of Object.entries(own)) {
    const r = applySetting(registry, root, k, v as string | boolean)
    if (r.ok) root = r.root
  }
  return root
}
for (const block of OVERLAYS) {
  const plain = applied(block, {})
  const triggerChanged = (own: Comp) => JSON.stringify(applied(block, own).children![0]) !== JSON.stringify(plain.children![0])
  const closed: Cell[] = []
  for (const cell of cells.get(block) ?? []) {
    const own = cell.own ?? {}
    if (Object.keys(own).length === 0 || triggerChanged(own)) closed.push(cell)
    // node ids are unique across the site: a cell on both pages gets another id on the open one
    const both = closed.includes(cell)
    // a popup's text settings change words, not what it looks like: they stay a sample of the one closed page; the select and switch settings each get an open page
    const textOnly = POPUPS.includes(block) && Object.keys(own).every((k) => ['label', 'title', 'description', 'actionLabel'].includes(k))
    if (Object.keys(own).length && !textOnly) overlays.push([block, { ...(both ? { ...cell.c, id: `${cell.c.id}o` } : cell.c), ...(POPUPS.includes(block) ? { open: true } : {}) }, `${cell.words} · open · ${NOTE}`])
  }
  cells.set(block, closed)
}

// pages: the cells of a block, chunked under core's 2,000-node page limit
const label = (id: string, text: string) => ({ id, kind: 'text', name: 'Label', slot: {}, props: { level: 'span', runs: [{ text }] }, style: { base: { size: 12, color: 'muted' } } })
const text = (id: string, level: string, runs: unknown[]) => ({ id, kind: 'text', name: 'Text', slot: {}, props: { level, runs }, style: { base: {} } })
const page = (id: string, title: string, slug: string, children: unknown[]) => ({
  id, title, slug, on: true, inMenu: false, inFooter: false, icon: '',
  root: { id: `${id}root`, kind: 'column', name: 'Page', style: { base: { padding: [32, 16, 32, 16], gap: 24 } }, children },
})
// at 390 px a centred hover card (320) and tooltip stay whole only when their trigger is in the middle; a popover and a menu hang from the trigger's start, so it is at the left (no anchor yet: the other placements are cut by the screen, gap popup-anchor)
const CENTRED = new Set(['shadcn.hover-card', 'shadcn.tooltip'])
// A look that opens to the left of its trigger (left*), or whose panel ends at its trigger's end (top-end, bottom-end), needs room on that side. At the page's left edge the browser flips it,
// so the gallery showed another look than the one named (and a flipped tooltip's arrow points away from its button: gap tooltip-arrow-flip). Its trigger goes to the cell's end.
const SIDED = new Set(['shadcn.tooltip', 'shadcn.hover-card', 'shadcn.popover'])
// A panel that opens below its trigger needs room under the page's last row, or the browser flips it upward and the cell shows another side than its label says.
const FOOT_ROOM = new Set([...SIDED, 'shadcn.dropdown-menu'])
const opensLeft = (b: string, c: Comp) => SIDED.has(b) && /^left(-|$)|^(top|bottom)-end$/.test(String(c.look))
const atStart = <T extends { slot: object }>(n: T): T => ({ ...n, slot: { ...n.slot, align: 'start' } })
// A vertical separator takes its parent's height: alone in a cell's column it is 0 px tall, as shadcn's is, and the cell showed nothing. So it stands in shadcn's demo row (h-5, items centred, words either side).
const demoWord = (id: string, word: string) => ({ id, kind: 'text', name: 'Word', slot: {}, props: { level: 'p', runs: [{ text: word }] }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14 } } })
const inDemoRow = (c: Comp, node: unknown) =>
  c.block === 'shadcn.separator' && c.orientation === 'vertical'
    ? { kind: 'row', id: `dr${c.id}`, name: 'Row', slot: {}, style: { base: { gap: 16, align: 'center', height: { n: 20, unit: 'px' } }, phone: { direction: 'row' } }, children: [demoWord(`da${c.id}`, 'Blog'), node, demoWord(`db${c.id}`, 'Docs')] }
    : node
// whole pages (the sidebar and its screens) put their cells straight under the page, with no row around them: core's 12 levels leave no room for it (the block is 10 or 11 deep)
const WHOLE_PAGE = new Set(['shadcn.sidebar', 'shadcn.sidebar-01', 'shadcn.sidebar-02', 'shadcn.sidebar-05', 'shadcn.sidebar-06', 'shadcn.sidebar-08', 'shadcn.sidebar-04', 'shadcn.sidebar-14', 'shadcn.sidebar-16', 'shadcn.sidebar-09', 'shadcn.sidebar-10', 'shadcn.sidebar-11', 'shadcn.sidebar-13', 'shadcn.sidebar-03', 'shadcn.sidebar-07'])
// the two-column login and signup screens switch on the window's width, as shadcn's do: in a 420 px cell of a wide window the form and the picture share 240 px
const WIDE = new Set(['shadcn.table', 'shadcn.typography', 'shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.pagination', 'shadcn.login-02', 'shadcn.login-04', 'shadcn.signup-02', 'shadcn.signup-04'])
await mkdir(join(out, 'pages'), { recursive: true })
const pageFiles: string[] = []
const pageLinks: [string, number][] = []
for (const b of [...cells.keys()].sort()) {
  const short = b.replace('shadcn.', '').replace(/\./g, '-')
  // a page id is at most 20 characters (and `x<n>` is added for a second chunk): a long block name (the 70 chart demos) keeps its first 7 letters and a hash of the whole (its root is `<id>root`, and a second chunk adds `x<n>`: 20 characters at most)
  const alnum = short.replace(/[^a-z0-9]/g, '')
  const pid = alnum.length <= 12 ? `p${alnum}` : `p${alnum.slice(0, 7)}${[...short].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36).slice(0, 5)}`
  const chunks: Cell[][] = [[]]
  let used = 0
  for (const cell of cells.get(b)!) {
    if (b === 'shadcn.accordion') cell.c = { group: `g${cell.c.id}`, ...cell.c } // one group per sample, or opening one closes the others (after the label is made)
    const z = size(cell.c) + (cell.before ? size(cell.before) : 0)
    if (used + z > 1800) (chunks.push([]), (used = 0))
    chunks[chunks.length - 1].push(cell)
    used += z
  }
  for (const [i, chunk] of chunks.entries()) {
    const suffix = i ? `-${i + 1}` : ''
    const cellNodes = chunk.map(({ c, words: w, before, tree }) => ({
      kind: 'column',
      id: `w${c.id}`,
      // a whole page takes the page's width: capped at 420 px its header's words ran into each other
      style: { base: { gap: 8, width: 'fill', ...(opensLeft(b, c) ? { align: 'end' } : {}), ...(WIDE.has(b) || WHOLE_PAGE.has(b) ? {} : { maxWidth: { n: 420 + (c.state === 'on' && PANEL_ROOM[b] ? PANEL_ROOM[b][1] + PANEL_ROOM[b][3] : 0), unit: 'px' } }), ...(c.state === 'on' && PANEL_ROOM[b] ? { padding: PANEL_ROOM[b] } : {}) }, ...(c.state === 'on' && PANEL_ROOM[b] ? { phone: { padding: [PANEL_ROOM[b][0], 0, PANEL_ROOM[b][2], 16], align: CENTRED.has(b) ? 'center' : 'start' } } : {}) },
      children: [opensLeft(b, c) ? atStart(label(`l${c.id}`, w)) : label(`l${c.id}`, w), ...(before ? [withForm(before)] : []), inDemoRow(c, tree ?? withForm(c))],
    }))
    const head = text(`${pid}${i}h`, 'h1', [{ text: b + (chunks.length > 1 ? ` (${i + 1}/${chunks.length})` : '') }])
    const row = { kind: 'row', id: `${pid}${i}r`, style: { base: { gap: 32, wrap: true, align: 'start', ...(FOOT_ROOM.has(b) ? { padding: [0, 0, 400, 0] } : {}) } }, children: cellNodes }
    await writeFile(join(out, 'pages', `${short}${suffix}.json`), JSON.stringify(page(pid + (i ? `x${i}` : ''), short + suffix, `/${short}${suffix}`, WHOLE_PAGE.has(b) ? [head, ...cellNodes] : [head, row]), null, 1))
    pageFiles.push(`${short}${suffix}.json`)
    pageLinks.push([`${short}${suffix}`, chunk.length])
  }
}
// one page per open dialog, its one cell wide like the closed ones
const openCount = new Map<string, number>()
for (const [i, [b, c, w]] of overlays.entries()) {
  const k = (openCount.get(b) ?? 0) + 1
  openCount.set(b, k)
  const short = `${b.replace('shadcn.', '').replace(/\./g, '-')}-open-${k}`
  // an open page's one cell is as wide as a closed one where the look opens to the left, so its trigger has the same room
  const cell = { kind: 'column', id: `w${c.id}`, style: { base: { gap: 8, width: 'fill', ...(opensLeft(b, c) ? { align: 'end', maxWidth: { n: 420, unit: 'px' } } : {}) } }, children: [opensLeft(b, c) ? atStart(label(`l${c.id}`, w)) : label(`l${c.id}`, w), withForm(c)] }
  await writeFile(join(out, 'pages', `${short}.json`), JSON.stringify(page(`po${i}`, short, `/${short}`, [text(`po${i}h`, 'h1', [{ text: `${b} (open)` }]), cell]), null, 1))
  pageFiles.push(`${short}.json`)
  pageLinks.push([short, 1])
}
// home order: a block's closed pages, then its open pages in number order (not text order)
const orderKey = (s: string): [string, number, number] => {
  const o = /^(.*)-open-(\d+)$/.exec(s)
  const c = /^(.*)-(\d+)$/.exec(s)
  return o ? [o[1], 1, +o[2]] : c ? [c[1], 0, +c[2]] : [s, 0, 1]
}
pageLinks.sort(([x], [y]) => {
  const [a, b] = [orderKey(x), orderKey(y)]
  return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1] || a[2] - b[2]
})
const links = pageLinks.map(([s, count], i) => text(`i${i}`, 'p', [{ text: `${s} (${count})`, link: { page: `/${s}` } }]))
await writeFile(join(out, 'pages/home.json'), JSON.stringify(page('home', 'shadcn blocks', '/', [text('ht', 'h1', [{ text: `@culmjs/ui-shadcn: ${cells.size} blocks` }]), ...links]), null, 1))

// site.json: list the pages, use the chosen look; centreMaxWidth stays on (as in every `culm init` site) so text controls take the kit's sizes
const sitePath = join(out, 'site.json')
const site = JSON.parse((await readFile(sitePath, 'utf8')).replace(/^\/\/.*\n/, ''))
site.pages = ['home.json', ...pageFiles]
site.centreMaxWidth = true
site.look = look
await writeFile(sitePath, JSON.stringify(site, null, 1))

const total = [...cells.values()].reduce((sum, v) => sum + v.length, 0)
console.log(`${cells.size} blocks, ${pageFiles.length} pages, ${total} cells (${n} samples), look ${look.id} of ${(ui.looks ?? []).map((l) => l.id).join(', ')}, style ${STYLE}`)
console.log(`build it:  cd "${out}" && node "${CULM}" build && bash "${join(REPO, '../../scripts/gallery-all.sh')}" "${out}"   (dist/all.html: every page in one)`)
console.log(`serve it:  cd "${out}" && node "${CULM}" dev`)
