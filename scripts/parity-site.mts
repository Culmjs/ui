// The parity site: every page and example of shadcn's site has a cell, marked built, part or not built. It is the kit's own page, generated from packages/shadcn/parity/names.json.
// Run: npm run parity -- <outDir>        (or: node --import tsx scripts/parity-site.mts <outDir>)
// It makes a Culm site in <outDir> (one small page per rendering a cell shows, as scripts/gallery.mts does), builds it, and writes the html pages into <outDir>/dist.
// Serve <outDir>/dist over http on loopback only (python3 -m http.server --bind 127.0.0.1): a page reads its frames to size them, which a file:// page cannot.
// Like scripts/gallery.mts, it builds the kit into packages/shadcn/dist in the repo (buildKit), as well as writing <outDir>.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readdir, rm, symlink, writeFile, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { applySetting, createRegistry, insertBlock, walk, type Node } from '@culmjs/core'
import ui from '../packages/shadcn/src/index.ts'
import { buildKit, CULM, REPO } from '../packages/shadcn/__tests__/fixture.ts'
import { PHOTO } from '../packages/shadcn/__browser__/photo.ts'
import { HAVE, PICTURE, type Block, type Fit, type Group, type Part } from './parity-have.mts'

type Row = { shadcn: string; kind: string; section: string; page: string; order: number; heading: string | null; flavours: string[]; onlyIn: string | null; styleNames: Record<string, string>; kitId: string | null; status: string; style: string | null; builtIn?: string[]; look: string | null; settings: string | null; note: string; needs?: string[] }
type Names = { source: string; counts: { byStatus: Record<string, number>; total: number }; nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]; rows: Row[] }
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

const registry = createRegistry()
registry.use(ui)
const kitBlocks = new Map((ui.blocks ?? []).map((b) => [b.id, b as typeof b & { guide?: string }]))
const rows = names.rows

// ---------------------------------------------------------------- what each cell shows
// A frame is a group of parts; its key says whether two cells draw the same thing (they then share a page).
const frames = new Map<string, { slug: string; group: Group }>()
// A closed dialog draws only its trigger, so two dialogs with other settings would look the same. Its frame is opened on load (core has no static open dialog), as gallery-all.sh does.
const hasDialog = (p: Part): boolean => ('block' in p ? ['shadcn.dialog', 'shadcn.alert-dialog'].includes(p.block) : 'group' in p ? p.parts.some(hasDialog) : false)
const opened = new Set<string>()
const frameFor = (slug: string, group: Group) => {
  const key = JSON.stringify(group, (_k, v) => (typeof v === 'function' ? 'fn:' + v.toString() : v))
  if (!frames.has(key)) frames.set(key, { slug: `f-${slug}`, group })
  const frame = frames.get(key)!
  if (hasDialog(group)) opened.add(frame.slug)
  return frame.slug
}
const firstPreview = (r: Row) => rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0]
const cellFrame = new Map<Row, string>() // row -> frame slug
const nearest = new Map<Row, string>() // a partial row's block and look, in words
for (const r of rows) {
  if (r.status === 'have') {
    const key = r.kind === 'component' ? firstPreview(r)?.shadcn : r.shadcn
    const group = HAVE[key]
    if (!group) throw new Error(`row ${r.kind} "${r.shadcn}" is have, but scripts/parity-have.mts has no settings for "${key}"`)
    cellFrame.set(r, frameFor(`have-${key}`, group))
  } else if (r.status === 'partial') {
    const block = r.kitId ? kitBlocks.get(r.kitId) : undefined
    if (!r.kitId || !block) continue // a theme or an icon library: no block to show
    const look = block.looks.find((l) => l.id === r.look)?.id ?? block.looks[0].id
    nearest.set(r, r.look ? `${r.kitId} · ${look}` : r.kitId)
    cellFrame.set(r, frameFor(`near-${r.kitId.replace('shadcn.', '')}-${look}`, { group: 'column', parts: [{ block: r.kitId, look }] }))
  }
}
for (const name of Object.keys(HAVE)) if (!rows.some((r) => r.status === 'have' && r.shadcn === name)) throw new Error(`scripts/parity-have.mts holds "${name}", which names.json does not mark have`)

// ---------------------------------------------------------------- the Culm site of frames
const css = (s: object) => ({ base: s })
const inserted = (id: string, p: Block): Node => {
  const r = insertBlock(registry, p.block, p.look, id)
  if (!r.ok) throw new Error(`${p.block} ${p.look}: ${JSON.stringify(r.problems)}`)
  let root = r.root
  for (const [k, v] of Object.entries(p.set ?? {})) {
    const s = applySetting(registry, root, k, v as never)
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
const partNode = (id: string, p: Part): Node => {
  if ('block' in p) return fitted(inserted(id, p), p)
  if ('text' in p) return fitted({ id, kind: 'text', name: 'Text', slot: {}, props: { level: 'p', runs: [{ text: p.text }] }, style: css({ size: p.size ?? 14, ...(p.muted ? { color: 'muted' } : {}), ...(p.destructive ? { color: { style: 'shadcn-destructive' } } : {}), ...(p.bold ? { weight: 600 } : {}) }) } as Node, p)
  return fitted({
    id,
    kind: p.group,
    name: 'Group',
    style: css({ gap: p.gap ?? 12, ...(p.group === 'row' ? { wrap: true } : {}), ...(p.group === 'row' || p.align ? { align: p.align ?? 'start' } : {}), ...(p.height ? { height: { n: p.height, unit: 'px' } } : {}) }),
    children: p.parts.map((q, i) => partNode(`${id}p${i}`, q)),
  } as Node, p)
}
const page = (id: string, title: string, slug: string, children: unknown[]) => ({
  id, title, slug, on: true, inMenu: false, inFooter: false, icon: '',
  root: { id: `${id}root`, kind: 'column', name: 'Page', style: css({ padding: [16, 16, 16, 16], gap: 12 }), children },
})

buildKit() // the site imports the kit from dist/
await rm(out, { recursive: true, force: true })
execFileSync('node', [CULM, 'init', out], { stdio: 'pipe' })
await writeFile(join(out, MARK), 'made by scripts/parity-site.mts: it may delete this folder\n')
await writeFile(join(out, 'culm.json'), JSON.stringify({ plugins: ['@culmjs/ui-shadcn'], out: 'dist', limits: { css: false } }))
await mkdir(join(out, 'node_modules/@culmjs'), { recursive: true })
await symlink(REPO, join(out, 'node_modules/@culmjs/ui-shadcn'))
await mkdir(join(out, 'assets'), { recursive: true })
await writeFile(join(out, PICTURE.slice(1)), Buffer.from(PHOTO.split(',')[1], 'base64'))
await mkdir(join(out, 'pages'), { recursive: true })
const pageFiles = ['home.json']
await writeFile(join(out, 'pages/home.json'), JSON.stringify(page('home', 'Parity frames', '/', []), null, 1))
let n = 0
for (const { slug, group } of frames.values()) {
  n++
  const id = `q${n}x`
  await writeFile(join(out, 'pages', `${slug}.json`), JSON.stringify(page(`pg${n}`, slug, `/${slug}`, [partNode(id, group)]), null, 1))
  pageFiles.push(`${slug}.json`)
}
const sitePath = join(out, 'site.json')
const site = JSON.parse((await readFile(sitePath, 'utf8')).replace(/^\/\/.*\n/, ''))
site.pages = pageFiles
site.centreMaxWidth = true
site.look = { ...(ui.looks ?? []).find((l) => l.id === 'shadcn-neutral'), dark: 'light' } // a cell is a light rendering, whatever the reader's scheme
const hidden = { desktop: true, tablet: true, phone: true } // a frame holds the block, not the blank site's header and footer
site.header = { ...site.header, hide: hidden }
site.footer = { ...site.footer, hide: hidden }
await writeFile(sitePath, JSON.stringify(site, null, 1))
execFileSync('node', [CULM, 'build'], { cwd: out, stdio: 'pipe' }) // throws on a non-zero exit
const dist = join(out, 'dist')

// ---------------------------------------------------------------- the html
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const STYLE_WORDS: Record<string, string> = { nova: 'Nova', rhea: 'Rhea', 'new-york': 'New York' }
// A built row counts as built only when the kit draws it in the style shadcn shows it in (or shadcn shows no style): the others are "built in another style".
const matches = (r: Row) => r.style === null || (r.builtIn ?? []).includes(r.style)
const keyOf = (r: Row) => (r.status === 'have' && !matches(r) ? 'have-other' : r.status)
const LABEL: Record<string, string> = { have: 'built', 'have-other': 'built in another style', partial: 'part', missing: 'not built', 'not-applicable': 'not applicable' }
const STATUSES = ['have', 'have-other', 'partial', 'missing', 'not-applicable']
const tally = (list: Row[]) => Object.fromEntries(STATUSES.map((s) => [s, list.filter((r) => keyOf(r) === s).length])) as Record<string, number>
const nonZero = (t: Record<string, number>) => STATUSES.filter((s) => t[s]).map((s) => `${t[s]} ${LABEL[s]}`).join(' · ')
const tallyText = nonZero

// where each page lives (relative to dist)
const fileOf = (section: string, slug: string) => (section === 'components' ? `components/${slug}.html` : section === 'ai-elements' ? `ai-elements/${slug}.html` : section === 'other-docs' ? `docs/${slug}.html` : `${slug}.html`)
const up = (file: string) => '../'.repeat(file.split('/').length - 1)
const allPages = names.nav.flatMap((s) => s.pages.map((p) => ({ ...p, section: s.id, sectionTitle: s.title, file: fileOf(s.id, p.slug) })))


const PAGE_CSS = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,sans-serif;color:#1c1c1e;background:#fafafa}
a{color:#1d4ed8}header.top{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;padding:10px 20px;background:#fff;border-bottom:1px solid #e4e4e7;position:sticky;top:0;z-index:2}
header.top strong{margin-right:8px}main{max-width:1280px;margin:0 auto;padding:24px 20px 48px}
h1{font-size:26px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 10px;padding-bottom:4px;border-bottom:1px solid #e4e4e7}
.crumbs,.sum,.intro{color:#52525b;margin:4px 0}.intro{margin-bottom:18px}.sum b{color:#1c1c1e}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;align-items:start}
.cell{background:#fff;border:1px solid #e4e4e7;border-radius:8px;padding:10px;min-width:0}
.cell header{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-bottom:8px}.cell h3{font-size:13px;margin:0;font-weight:600;word-break:break-all;flex:1 1 100%}
.tag{font-size:11px;padding:1px 7px;border-radius:99px;border:1px solid #d4d4d8;color:#52525b}
.tag.have{background:#dcfce7;border-color:#86efac;color:#166534}.tag.partial{background:#fef9c3;border-color:#fde047;color:#854d0e}.tag.have-other{background:#e0e7ff;border-color:#a5b4fc;color:#3730a3}.tag.shows{background:#fff;border-style:dashed}.tag.missing{background:#f4f4f5}.tag.not-applicable{background:#f4f4f5;color:#71717a}
.frame{border:1px solid #f0f0f2;border-radius:6px;overflow:hidden}.frame iframe{display:block;width:100%;border:0;height:80px}
.ph{min-height:120px;border:1px dashed #d4d4d8;border-radius:6px;padding:8px;font-size:12px;color:#71717a;background:#fcfcfd}
.swatch{display:flex;height:64px;border-radius:6px;overflow:hidden;border:1px solid #e4e4e7}.swatch i{flex:1}
.cap,.note{font-size:12px;color:#52525b;margin:6px 0 0;word-break:break-word}.cap code{font-size:11px}
.pages{columns:3 220px;list-style:none;padding:0;margin:0}.pages li{break-inside:avoid;padding:1px 0}.pages small{color:#71717a}
.totals{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.totals div{background:#fff;border:1px solid #e4e4e7;border-radius:8px;padding:8px 14px}.totals b{font-size:22px;display:block}
.pager{display:flex;justify-content:space-between;margin-top:28px}
footer{border-top:1px solid #e4e4e7;padding:16px 20px;color:#71717a;font-size:12px;text-align:center}
`
const LAZY = `
const load=new IntersectionObserver((es)=>{for(const e of es)if(e.isIntersecting){e.target.src=e.target.dataset.src;load.unobserve(e.target)}},{rootMargin:'300px'})
for(const f of document.querySelectorAll('iframe[data-src]')){f.addEventListener('load',()=>{f.dataset.loaded='1';try{const d=f.contentDocument;if(f.hasAttribute('data-open'))d.querySelector('main button').click();new ResizeObserver(()=>requestAnimationFrame(()=>{f.style.height=Math.ceil(d.body.getBoundingClientRect().height)+'px'})).observe(d.body)}catch(e){f.dataset.error=String(e)}});load.observe(f)}`
const FOOTER = '<footer>@culmjs/ui-shadcn is MIT licensed; shadcn/ui\'s own MIT notice is in its THIRD_PARTY_NOTICES. Not affiliated with shadcn.</footer>'
const shell = (file: string, title: string, body: string) => {
  const r = up(file)
  const links = names.nav.map((s) => `<a href="${r}index.html#${s.id}">${esc(s.title)}</a>`).join(' ')
  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${esc(title)} · Culm kit parity</title><style>${PAGE_CSS}</style>
<header class=top><strong><a href="${r}index.html">Culm kit parity</a></strong>${links}</header><main>${body}</main>${FOOTER}<script>${LAZY}</script>`
}

const idOf = (r: Row) => rows.indexOf(r)
const cell = (r: Row, depth: string) => {
  const k = keyOf(r)
  // a built cell the kit draws in another style says which one; it never carries the plain "built" chip
  const tags = [`<span class="tag ${k}">${k === 'have-other' ? `built in ${esc(r.builtIn!.map((x) => STYLE_WORDS[x] ?? x).join(' / '))}` : LABEL[k]}</span>`]
  if (r.style) tags.push(`<span class="tag shows">shadcn shows: ${esc(STYLE_WORDS[r.style] ?? r.style)}</span>`)
  if (r.onlyIn) tags.push(`<span class="tag">only on ${esc(r.onlyIn)}</span>`)
  const frame = cellFrame.get(r)
  let body: string, cap = ''
  const iframe = frame && `<div class=frame><iframe data-src="${depth}${frame}/index.html" title="${esc(r.shadcn)}"${opened.has(frame) ? ' data-open style="min-height:640px"' : ''}></iframe></div>`
  if (frame && r.status === 'have') {
    body = iframe!
    cap = `<p class=cap><code>${esc(r.kitId)}${r.look ? ` · ${esc(r.look)}` : ''}</code>${r.settings ? `<br>${esc(r.settings)}` : ''}</p>`
    // a component's own row has no example of its own: the cell draws its first example
    if (r.kind === 'component') cap += `<p class=cap>Drawn as its first example, <code>${esc(firstPreview(r)?.shadcn)}</code>.</p>`
  } else if (frame) {
    body = iframe!
    // "nearest" only where a rule of the map names the look; otherwise say what is drawn
    cap = r.look ? `<p class=cap>Nearest the kit has: <code>${esc(nearest.get(r))}</code></p>` : `<p class=cap>Shown: <code>${esc(nearest.get(r))}</code> in its default look</p>`
  } else if (r.kind === 'theme' && r.look) {
    const look = (ui.looks ?? []).find((l) => l.id === r.look)
    body = `<div class=swatch>${[look?.bg, look?.ink, look?.brand].map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>`
    cap = `<p class=cap>The kit's Look <code>${esc(r.look)}</code>: background, ink, brand.</p>`
  } else {
    body = `<div class=ph>${r.status === 'not-applicable' ? 'Nothing to draw. ' : r.status === 'partial' ? (r.needs?.length ? 'Part: the kit has every block this uses, not this arrangement. ' : 'Part. ') : 'Not built. '}${esc(r.note.charAt(0).toUpperCase() + r.note.slice(1))}${r.needs?.length ? ` <br>uses: ${r.needs.map((id) => `<code>${esc(id)}</code>`).join(', ')}` : ''}</div>`
  }
  if (frame && opened.has(frame)) cap += '<p class=cap>Opened by this page: core has no static open dialog.</p>'
  const note = r.note && (frame || (r.kind === 'theme' && r.look)) ? `<p class=note>${esc(r.note)}</p>` : ''
  return `<article class=cell id="r${idOf(r)}" data-row="${idOf(r)}" data-status="${r.status}" data-kind="${r.kind}"><header><h3>${esc(r.shadcn)}</h3>${tags.join('')}</header>${body}${cap}${note}</article>`
}

const INTRO: Record<string, string> = {
  blocks: 'The 27 screens on the blocks page, by category, and the base-only blocks the create page uses. The kit has none of them yet: each needs parts it lacks.',
  charts: 'The 70 charts, by type. The kit draws no chart yet.',
  themes: 'The base colours and the colour themes. The kit has a Look for some base colours; the swatch shows its colours.',
  styles: 'The eight styles. The kit draws the New York style only.',
  fonts: 'The fonts the create page offers. The kit uses the system fonts.',
  'icon-libraries': 'The icon libraries the create page offers. The kit draws core\'s own icons.',
}
for (const p of allPages) {
  const mine = rows.filter((r) => r.section === p.section && r.page === p.slug).sort((a, b) => a.order - b.order)
  const t = tally(mine)
  const depth = up(p.file)
  const pageRow = mine.find((r) => r.kind === 'component' || r.kind === 'ai-element')
  const block = pageRow?.kitId ? kitBlocks.get(pageRow.kitId) : undefined
  const intro = INTRO[p.slug] ?? (block ? `The kit draws this page with <code>${esc(block.id)}</code>. ${esc(block.guide ?? '')}` : 'The kit has no block for this page yet.')
  let last: string | null | undefined, cells = ''
  for (const r of mine) {
    if (r.heading && r.heading !== last) cells += `${cells ? '</div>' : ''}<h2>${esc(r.heading)}</h2><div class=grid>`
    else if (!cells) cells += '<div class=grid>'
    last = r.heading ?? last
    cells += cell(r, depth)
  }
  const sib = allPages.filter((q) => q.section === p.section)
  const at = sib.indexOf(p)
  const pager = sib.length > 1 ? `<nav class=pager><span>${at > 0 ? `<a href="${depth}${sib[at - 1].file}">← ${esc(sib[at - 1].title)}</a>` : ''}</span><span>${at < sib.length - 1 ? `<a href="${depth}${sib[at + 1].file}">${esc(sib[at + 1].title)} →</a>` : ''}</span></nav>` : ''
  const body = `<p class=crumbs><a href="${depth}index.html#${p.section}">${esc(p.sectionTitle)}</a>${p.title === p.sectionTitle ? '' : ` / ${esc(p.title)}`}</p><h1>${esc(p.title)}</h1><p class=sum><b>${tallyText(t)}</b> · ${mine.length} cells</p><p class=intro>${intro}</p>${cells}</div>${pager}`
  await mkdir(dirname(join(dist, p.file)), { recursive: true })
  await writeFile(join(dist, p.file), shell(p.file, p.title, body))
}

// index.html: totals, then each section with its pages and their counts
const total = tally(rows)
let index = `<h1>Culm kit against shadcn's site</h1><p class=intro>Every page and example on shadcn's site has a cell here, marked built, part or not built. Built cells show the kit's own rendering. Cells are counted as built only when the kit draws them in the style shadcn shows them in; a cell the kit draws in another style says which one and is counted apart. Names are shadcn's, so the mapping is one to one; the text and the layout are the kit's.</p>
<div class=totals>${STATUSES.map((s) => `<div><b data-total="${s}">${total[s]}</b>${LABEL[s]}</div>`).join('')}<div><b data-total="all">${rows.length}</b>cells</div></div>`
for (const s of names.nav) {
  const t = tally(rows.filter((r) => r.section === s.id))
  index += `<h2 id="${s.id}">${esc(s.title)} <small class=sum data-section="${s.id}" ${STATUSES.map((k) => `data-${k}="${t[k]}"`).join(' ')}>${tallyText(t)}</small></h2><ul class=pages>`
  for (const p of s.pages) index += `<li><a href="${fileOf(s.id, p.slug)}">${esc(p.title)}</a> <small>${nonZero(tally(rows.filter((r) => r.section === s.id && r.page === p.slug)))}</small></li>`
  index += '</ul>'
}
await writeFile(join(dist, 'index.html'), shell('index.html', 'Index', index))

console.log(`${allPages.length} pages, ${rows.length} cells, ${frames.size} frames (${[...cellFrame.values()].length} cells show one), source ${names.source.slice(0, 8)}`)
console.log(`serve it:  cd "${dist}" && python3 -m http.server 8765 --bind 127.0.0.1`)
