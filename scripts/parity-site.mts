// The parity site: the kit's docs and gallery, laid out under shadcn's routes (docs/components/<name>, blocks/<category>, charts/<type>, themes, colors, examples/<app>, view/<style>/<name>).
// Every page and example of shadcn's site has a cell, marked built, part or not built. It is generated from packages/shadcn/parity/names.json.
// Run: npm run parity -- <outDir>        (or: node --import tsx scripts/parity-site.mts <outDir>)
// A frame is a small Culm page. One Culm site is built per style (one site, one style) in <outDir>/builds/<style>; the pages of each go to <outDir>/dist/view/<style>/<name>/, and the docs pages around them are written by parity-html.mts.
// Serve <outDir>/dist over http on loopback only (python3 -m http.server --bind 127.0.0.1): a page reads its frames to size them, which a file:// page cannot.
// Like scripts/gallery.mts, it builds the kit into packages/shadcn/dist in the repo (buildKit), as well as writing <outDir>.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { cp, mkdir, readdir, rm, symlink, writeFile, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { applySetting, createRegistry, insertBlock, walk, type Node } from '@culmjs/core'
import ui, { NOT_YET } from '../packages/shadcn/src/index.ts'
import nova from '../packages/shadcn/src/nova.ts'
import rhea from '../packages/shadcn/src/rhea.ts'
import { buildKit, CULM, REPO } from '../packages/shadcn/__tests__/fixture.ts'
import { PHOTO } from '../packages/shadcn/__browser__/photo.ts'
import { boxed, boxOf, type Box, type Tag } from './parity-boxes.mts'
import { HAVE, PICTURE, type Block, type Fit, type Group, type Part } from './parity-have.mts'
import { writeDocs } from './parity-html.mts'
import { STYLES, loadOrder, type Names, type Row } from './parity-routes.mts'

const names: Names = JSON.parse(readFileSync(join(REPO, 'parity/names.json'), 'utf8'))

const out = process.argv[2] ? resolve(process.argv[2]) : ''
if (!out) {
  console.error('usage: node --import tsx scripts/parity-site.mts <outDir>')
  process.exit(1)
}
// the next lines delete `out`: only a folder this script made (it holds the marker) or an empty one
const MARK = '.culm-parity'
if (existsSync(out) && !existsSync(join(out, MARK)) && (await readdir(out).catch(() => ['not a folder'])).length > 0) {
  console.error(`refusing to delete ${out}: it is not empty and has no ${MARK} marker, so this script did not make it. Pass a new or empty folder, or delete it yourself.`)
  process.exit(1)
}


// ---------------------------------------------------------------- what each cell shows
// A frame is a group of parts, a page of the Culm site of each style under /view/<style>/<name>/. A built cell's frame is named after its example; a part cell shows the nearest block, so many share one frame.
const PLUGINS = { 'new-york': ui, nova, rhea }
// culm.json names each style by the kit's subpath export (core beta10 Task 1.37), as a user's site does
const PLUGIN_NAMES = { 'new-york': '@culmjs/ui-shadcn', nova: '@culmjs/ui-shadcn/nova', rhea: '@culmjs/ui-shadcn/rhea' }
const kitBlocks = new Map((ui.blocks ?? []).map((b) => [b.id, b as typeof b & { guide?: string }]))
const rows = names.rows
const frames = new Map<string, Group>() // name -> what it draws
// A closed dialog draws only its trigger, so two dialogs with other settings would look the same. Its frame is opened on load (core has no static open dialog), as gallery-all.sh does. The drawer is opened the same way.
const hasDialog = (p: Part): boolean => ('block' in p ? ['shadcn.dialog', 'shadcn.alert-dialog', 'shadcn.drawer', 'shadcn.sheet', 'shadcn.sidebar-13'].includes(p.block) : 'group' in p ? p.parts.some(hasDialog) : false)
const opened = new Set<string>()
// A layer that covers the window (the sheet, dialogs, the drawer, sidebar-13: opened above; the toast and sonner are open at load) needs a frame in which it can be judged: 480 px at least
const LAYERS = ['shadcn.toast', 'shadcn.sonner']
const isLayer = (p: Part): boolean => ('block' in p ? LAYERS.includes(p.block) : 'group' in p ? p.parts.some(isLayer) : false)
const tall = new Set<string>()
// An open popover, menu, hover card or tooltip draws outside its trigger's box, which a frame sized to its body does not grow: a menu's or popover's frame is opened on load by a click on its trigger, a hover card and a tooltip are opened by a click too (a hover card is a popover that toggles, a tooltip a manual one that stays open while the button keeps the focus), and each has a floor height, and its page room above and to the left (a tooltip above or to the left of its trigger). core anchors a layer to its trigger and flips it where there is no room. The frame's box (below) says where the trigger is.
const POPUPS = ['shadcn.popover', 'shadcn.dropdown-menu', 'shadcn.hover-card', 'shadcn.tooltip', 'shadcn.menubar', 'shadcn.navigation-menu']
const popupOf = (p: Part): string | undefined => ('block' in p ? (POPUPS.includes(p.block) ? p.block : undefined) : 'group' in p ? p.parts.map(popupOf).find(Boolean) : undefined)
const HEIGHT: Record<string, number> = { 'shadcn.dropdown-menu': 600, 'shadcn.popover': 380, 'shadcn.hover-card': 380, 'shadcn.tooltip': 260, 'shadcn.menubar': 300, 'shadcn.navigation-menu': 320 }
const heights = new Map<string, number>()
const wide = new Set<string>() // popups side by side: the cell takes the whole row
const rooms = new Map<string, [number, number]>() // frame -> [top, left] padding of its page
const frameFor = (name: string, group: Group) => {
  frames.set(name, group)
  if (hasDialog(group)) opened.add(name)
  if (isLayer(group)) tall.add(name)
  const pop = popupOf(group)
  if (pop) {
    opened.add(name)
    heights.set(name, HEIGHT[pop])
    if (group.group === 'row') wide.add(name)
    rooms.set(name, [56, pop === 'shadcn.tooltip' ? 128 : 16])
  }
  return name
}
const firstPreview = (r: Row) => rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0]
const frameOf = new Map<Row, string>() // row -> frame name
const nearest = new Map<Row, string>() // a partial row's block and look, in words
for (const r of rows) {
  if (r.status === 'have' && r.kind === 'theme') continue // a Look: a swatch on the site, no frame
  if (r.status === 'have') {
    const key = r.kind === 'component' ? firstPreview(r)?.shadcn : r.shadcn
    const group = HAVE[key]
    if (!group) throw new Error(`row ${r.kind} "${r.shadcn}" is have, but scripts/parity-have.mts has no settings for "${key}"`)
    frameOf.set(r, frameFor(key, group))
  } else if (r.status === 'partial') {
    const block = r.kitId ? kitBlocks.get(r.kitId) : undefined
    if (!r.kitId || !block) continue // a theme or an icon library: no block to show
    const look = block.looks.find((l) => l.id === r.look)?.id ?? (r.kitId === 'shadcn.hover-card' && block.looks.some((l) => l.id === 'bottom-start') ? 'bottom-start' : block.looks[0].id)
    nearest.set(r, r.look ? `${r.kitId} · ${look}` : r.kitId)
    frameOf.set(r, frameFor(`near-${r.kitId.replace('shadcn.', '').replace(/\./g, '-')}-${look}`, { group: 'column', parts: [{ block: r.kitId, look }] }))
  }
}
for (const name of Object.keys(HAVE)) if (!rows.some((r) => r.status === 'have' && r.kind !== 'theme' && r.shadcn === name)) throw new Error(`scripts/parity-have.mts holds "${name}", which names.json does not mark have`)
for (const name of Object.keys(HAVE)) if (name.startsWith('near-')) throw new Error(`"${name}" would share a frame name with the nearest-block frames`)

// whole pages (the login and signup screens, the sidebar and its screens) fill their frame: no padding and no gap round the block, as the docs' blocks pages show them (a screen is min-h-svh and lays itself out)
const WHOLE_PAGE = /^(login|signup)-0\d$|^sidebar-/

// ---------------------------------------------------------------- where each frame puts its block (parity-boxes.mts)
// An example's frame takes its own preview's box; a nearest-block frame, shared by several previews, takes theirs where they all agree and shadcn's default box where they do not.
// A frame that only charts or blocks show is not a preview, and a whole page fills its frame: both keep their form.
const tags: Record<string, Tag> = JSON.parse(readFileSync(join(import.meta.dirname, 'parity/preview-boxes.json'), 'utf8'))
const boxes = new Map<string, Box>()
for (const name of frames.keys()) {
  const users = rows.filter((r) => frameOf.get(r) === name && r.kind !== 'chart' && r.kind !== 'block')
  if (!users.length || WHOLE_PAGE.test(name)) continue
  const theirs = HAVE[name] ? [boxOf(tags[name])] : users.filter((r) => r.kind === 'preview').map((r) => boxOf(tags[r.shadcn]))
  const box = new Set(theirs.map((b) => JSON.stringify(b))).size === 1 ? theirs[0] : boxOf()
  // the arrangement's own cap (parity-have.mts) makes it a box too
  const cap = Math.min(box.cap ?? Infinity, frames.get(name)!.maxWidth ?? Infinity)
  boxes.set(name, cap === Infinity ? box : { ...box, cap })
}

// ---------------------------------------------------------------- the Culm site of frames, one per style
const css = (s: object) => ({ base: s })
// A setting only Nova and Rhea have (the AlertAction: New York's alert has none): New York's frame leaves it out. Any other missing setting is still an error.
const STYLE_ONLY_SETTINGS = new Set(['shadcn.alert showAction', 'shadcn.alert actionLabel'])
const inserted = (registry: ReturnType<typeof createRegistry>, id: string, p: Block): Node => {
  const r = insertBlock(registry, p.block, p.look, id)
  if (!r.ok) throw new Error(`${p.block} ${p.look}: ${JSON.stringify(r.problems)}`)
  let root = r.root
  for (const [k, v] of Object.entries(p.set ?? {})) {
    const s = applySetting(registry, root, k, v as never)
    if (!s.ok && STYLE_ONLY_SETTINGS.has(`${p.block} ${k}`) && s.problems.some((x) => /has no setting/.test(x.message))) continue
    if (!s.ok) throw new Error(`${p.block} ${p.look} ${k}: ${JSON.stringify(s.problems)}`)
    root = s.root
  }
  if (p.options) root.props = { ...root.props, options: p.options.map(([value, label]) => ({ value, label })) }
  const kinds = new Set<string>()
  walk(root, (n) => kinds.add(n.kind))
  // core refuses a field outside a form
  return kinds.has('field') && !kinds.has('form') ? ({ kind: 'form', id: `${id}f`, name: 'Form', slot: {}, props: { formId: `${id}f` }, children: [root] } as Node) : root
}
// A part's place in its parent (parity-have.mts, `Fit`): a width, a cap, flex-1, its own margin. A block's own settings are never touched.
const fitted = (node: Node, p: Fit): Node => {
  const px = (n: number) => ({ n, unit: 'px' as const })
  const base = { ...(node.style?.base ?? {}), ...(p.width ? { width: typeof p.width === 'number' ? px(p.width) : p.width === 'fill' ? 'fill' : { n: Number.parseFloat(p.width), unit: '%' as const } } : {}), ...(p.maxWidth ? { maxWidth: px(p.maxWidth) } : {}), ...(p.margin ? { margin: p.margin } : {}) }
  return { ...node, ...(p.grow ? { slot: { ...(node.slot ?? {}), grow: 1 } } : {}), style: { ...(node.style ?? {}), base } } as Node
}
const partNode = (registry: ReturnType<typeof createRegistry>, id: string, p: Part): Node => {
  if ('block' in p) return fitted(inserted(registry, id, p), p)
  if ('text' in p) return fitted({ id, kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: p.text }] }, style: css({ size: p.size ?? 14, ...(p.muted ? { color: 'muted' } : {}), ...(p.destructive ? { color: { style: 'shadcn-destructive' } } : {}), ...(p.bold ? { weight: 600 } : {}), ...(p.line ? { lineHeight: p.line / (p.size ?? 14) } : {}) }) } as Node, p)
  return fitted({
    id,
    kind: p.group,
    name: 'Group',
    style: css({ gap: p.gap ?? 12, ...(p.group === 'row' ? { wrap: true } : {}), ...(p.group === 'row' || p.align ? { align: p.align ?? 'start' } : {}), ...(p.height ? { height: { n: p.height, unit: 'px' } } : {}), ...(p.minHeight ? { minHeight: { n: p.minHeight, unit: 'px' } } : {}), ...(p.padding ? { padding: p.padding } : {}) }),
    children: p.parts.map((q, i) => partNode(registry, `${id}p${i}`, q)),
  } as Node, p)
}
const page = (id: string, title: string, slug: string, children: unknown[], room?: [number, number], whole = false) => ({
  id, title, slug, on: true, inMenu: false, inFooter: false, icon: '',
  // 56 px at the sides on a wide window (the gutter culm check asks for); a frame in a docs cell is narrower than the tablet layer and keeps 16
  root: { id: `${id}root`, kind: 'column', name: 'Page', style: whole ? { base: { padding: 0, gap: 0 }, tablet: { padding: 0 } } : { base: room ? { padding: [room[0], 16, 16, room[1]], gap: 12 } : { padding: [16, 56, 16, 56], gap: 12 }, tablet: { padding: room ? [room[0], 16, 16, room[1]] : [16, 16, 16, 16] } }, children },
})

/** A cell opens light whatever the reader's system scheme: core writes the site's scheme as a class, and the picker (parity-html.mts) swaps it. */
async function opensLight(file: string) {
  const html = await readFile(file, 'utf8')
  const parts = html.split('class="s-site s-scheme-auto')
  if (parts.length !== 2) throw new Error(`${file}: ${parts.length - 1} site elements with the auto scheme, expected 1`)
  await writeFile(file, parts.join('class="s-site s-scheme-light'))
}

buildKit() // the sites import the kit from dist/
await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })
await writeFile(join(out, MARK), 'made by scripts/parity-site.mts: it may delete this folder\n')
const dist = join(out, 'dist')
await mkdir(join(dist, 'assets'), { recursive: true })
await writeFile(join(dist, PICTURE.slice(1)), Buffer.from(PHOTO.split(',')[1], 'base64'))

for (const style of STYLES) {
  const plugin = PLUGINS[style]
  const registry = createRegistry()
  registry.use(plugin)
  const dir = join(out, 'builds', style)
  execFileSync('node', [CULM, 'init', dir], { stdio: 'pipe' })
  await writeFile(join(dir, 'culm.json'), JSON.stringify({ plugins: [PLUGIN_NAMES[style]], out: 'dist', limits: { css: false } }))
  await mkdir(join(dir, 'node_modules/@culmjs'), { recursive: true })
  await symlink(REPO, join(dir, 'node_modules/@culmjs/ui-shadcn'))
  await mkdir(join(dir, 'assets'), { recursive: true })
  await writeFile(join(dir, PICTURE.slice(1)), Buffer.from(PHOTO.split(',')[1], 'base64'))
  await mkdir(join(dir, 'pages'), { recursive: true })
  const pageFiles = ['home.json']
  await writeFile(join(dir, 'pages/home.json'), JSON.stringify(page('home', 'Parity frames', '/', []), null, 1))
  let n = 0
  for (const [name, group] of frames) {
    n++
    await writeFile(join(dir, 'pages', `${name}.json`), JSON.stringify(page(`pg${n}`, name, `/${name}`, [partNode(registry, `q${n}x`, group)], rooms.get(name), WHOLE_PAGE.test(name)), null, 1))
    pageFiles.push(`${name}.json`)
  }
  const sitePath = join(dir, 'site.json')
  const site = JSON.parse((await readFile(sitePath, 'utf8')).replace(/^\/\/.*\n/, ''))
  site.pages = pageFiles
  site.centreMaxWidth = true
  site.look = { ...(plugin.looks ?? []).find((l) => l.id === 'shadcn-neutral'), dark: 'auto' } // 'light' would leave dark-only rules (the shimmer's bright band) out of the frame; `opensLight` keeps a cell light until the picker's Mode says dark
  const hidden = { desktop: true, tablet: true, phone: true } // a frame holds the block, not the blank site's header and footer
  site.header = { ...site.header, hide: hidden }
  site.footer = { ...site.footer, hide: hidden }
  await writeFile(sitePath, JSON.stringify(site, null, 1))
  execFileSync('node', [CULM, 'build'], { cwd: dir, stdio: 'pipe' }) // throws on a non-zero exit
  for (const name of frames.keys()) {
    await cp(join(dir, 'dist', name), join(dist, 'view', style, name), { recursive: true })
    const file = join(dist, 'view', style, name, 'index.html')
    await opensLight(file)
    const box = boxes.get(name)
    if (box) await writeFile(file, boxed(await readFile(file, 'utf8'), box))
  }
  // core's own scripts (the copy button's): a frame asks for them at the root, and every style has the same ones
  await cp(join(dir, 'dist', '_culm'), join(dist, '_culm'), { recursive: true })
}

// ---------------------------------------------------------------- the docs and gallery pages around the frames
// Nova and Rhea draw a frame in their own style only where one of its blocks is converted (NOT_YET lists the rest: those are New York's in every style)
const blocksOf = (p: Part): string[] => ('block' in p ? [p.block] : 'group' in p ? p.parts.flatMap(blocksOf) : [])
const drawn = new Map([...frames].map(([name, group]) => [name, ['new-york', ...(blocksOf(group).some((id) => !NOT_YET.includes(id)) ? ['nova', 'rhea'] : [])]]))
await cp(join(REPO, 'THIRD_PARTY_NOTICES'), join(dist, 'THIRD_PARTY_NOTICES.txt'))
const guides = new Map([...kitBlocks].filter(([, b]) => b.guide).map(([id, b]) => [id, b.guide!]))
const done = await writeDocs({ dist, names, order: loadOrder(REPO), looks: ui.looks ?? [], frameOf, nearest, opened, tall, heights, wide, drawn, guides, firstPreview })
console.log(`${done.pages} pages, ${done.cells} cells, ${frames.size} frames in ${STYLES.length} styles (${frameOf.size} cells show one), source ${names.source.slice(0, 8)}`)
console.log(`serve it:  cd "${dist}" && python3 -m http.server 8765 --bind 127.0.0.1`)
