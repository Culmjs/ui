// The html of the parity site: the docs and gallery pages, laid out under shadcn's routes (see parity-routes.mts), in the kit's own words and design.
// scripts/parity-site.mts builds the frames (/view/<style>/<name>/) and calls writeDocs() with what each cell shows.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Look } from '@culmjs/core'
import type { Palette } from './parity/colors-lib.mts'
import { STYLE_WORDS, STYLES, buildRoutes, type Extra, type NavGroup, type NavItem, type PageDef, type Row } from './parity-routes.mts'

export type Ctx = {
  dist: string
  names: { source: string; counts: { byStatus: Record<string, number> }; blockCategories: { slug: string; name: string; hidden: boolean }[]; nav: { id: string; title: string; pages: { slug: string; title: string }[] }[]; rows: Row[] }
  order: Record<string, string[]>
  looks: Look[]
  /** a row's frame name (the folder under /view/<style>/), for a built or part row that has one */
  frameOf: Map<Row, string>
  /** a part row's block and look, in words */
  nearest: Map<Row, string>
  /** frames a click opens on load (a closed dialog draws only its trigger) */
  opened: Set<string>
  /** frames of a layer that is open at load and covers the window (toast, sonner): 480 px high at least */
  tall?: Set<string>
  /** the floor height of an opened popup frame, by frame name (a dialog's is 640) */
  heights?: Map<string, number>
  /** the popup frames whose cell takes the whole row, by frame name */
  wide?: Set<string>
  /** the styles a built or part row's frame really draws in (the style's own block), by frame name: New York always, Nova and Rhea only where a block of the frame is converted */
  drawn: Map<string, string[]>
  /** a block's one-line guide, by id */
  guides: Map<string, string>
  firstPreview: (r: Row) => Row | undefined
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
// A built row counts as built only when the kit draws it in the style shadcn shows it in (or shadcn shows no style): the others are "built in another style".
const matches = (r: Row) => r.style === null || (r.builtIn ?? []).includes(r.style)
const keyOf = (r: Row) => (r.status === 'have' && !matches(r) ? 'have-other' : r.status)
const LABEL: Record<string, string> = { have: 'built', 'have-other': 'built in another style', partial: 'part', missing: 'not built', 'not-applicable': 'not applicable' }
const STATUSES = ['have', 'have-other', 'partial', 'missing', 'not-applicable']
const tally = (list: Row[]) => Object.fromEntries(STATUSES.map((s) => [s, list.filter((r) => keyOf(r) === s).length])) as Record<string, number>
const nonZero = (t: Record<string, number>) => STATUSES.filter((s) => t[s]).map((s) => `${t[s]} ${LABEL[s]}`).join(' · ')
const up = (path: string) => '../'.repeat(path.split('/').filter(Boolean).length)

const PAGE_CSS = `
*{box-sizing:border-box}html{scroll-padding-top:72px}body{margin:0;font:15px/1.55 ui-sans-serif,system-ui,sans-serif;color:#23201c;background:#f6f4ef}
a{color:#0f5f58}a:hover{color:#0a3f3a}
.top{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;padding:8px 20px;background:#23201c;color:#f6f4ef;position:sticky;top:0;z-index:5}
.top a{color:#f6f4ef;text-decoration:none}.top a:hover{text-decoration:underline}.top .brand{font-weight:700;letter-spacing:.01em}
.top nav{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px}.top nav a[aria-current]{text-decoration:underline;text-underline-offset:4px}
.pick{display:flex;flex-wrap:wrap;gap:6px 12px;margin-left:auto;font-size:13px;align-items:center}.pick label{display:flex;gap:6px;align-items:center}
.pick select{font:inherit;padding:2px 6px;border-radius:6px;border:1px solid #6b665e;background:#f6f4ef;color:#23201c}
.layout{display:grid;grid-template-columns:272px minmax(0,1fr);max-width:1440px;margin:0 auto}.layout.nosidebar{display:block}
.subnav{display:flex;flex-wrap:wrap;gap:4px 8px;margin:0 0 14px;font-size:14px}.subnav a{padding:3px 10px;border-radius:99px;text-decoration:none;color:#23201c;border:1px solid #d4d0c6;background:#fff}.subnav a[aria-current=page]{background:#0f5f58;border-color:#0f5f58;color:#fff}
.note-banner{background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:8px 12px;margin:0 0 14px;max-width:78ch}
.menu{border-right:1px solid #e0dcd2;position:sticky;top:44px;align-self:start;max-height:calc(100vh - 44px);overflow:auto;padding:12px 14px 32px;font-size:14px}
.menu>summary{display:none;font-weight:600;cursor:pointer;padding:6px 0}
.menu h2{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b665e;margin:18px 0 4px;padding:0;border:0}
.menu ul{list-style:none;margin:0;padding:0}.menu ul ul{padding-left:12px;border-left:1px solid #e0dcd2;margin-left:4px}
.menu a{display:block;padding:2px 8px;border-radius:6px;color:#23201c;text-decoration:none;overflow-wrap:anywhere}.menu a:hover{background:#ebe7dc}.menu a[aria-current=page]{background:#0f5f58;color:#fff}
main{min-width:0;padding:24px 28px 48px}
h1{font-size:28px;margin:0 0 4px;letter-spacing:-.01em}h2{font-size:16px;margin:28px 0 10px;padding-bottom:4px;border-bottom:1px solid #e0dcd2}
.crumbs,.sum,.intro{color:#58534b;margin:4px 0}.intro{margin-bottom:18px;max-width:78ch}.sum b{color:#23201c}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;align-items:start}
.grid:has([data-popup]){grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr))}.cell:has([data-popup=wide]){grid-column:1/-1}
.cell{background:#fff;border:1px solid #e0dcd2;border-left:4px solid #c9c4b8;border-radius:8px;padding:10px;min-width:0}
.cell[data-status=have]{border-left-color:#16a34a}.cell[data-status=partial]{border-left-color:#d97706}.cell[data-status=missing]{border-left-color:#9a958a}.cell[data-status=not-applicable]{border-left-color:#d6d2c8}
.cell[data-picked=other]{border-left-style:dashed;border-left-color:#4f46e5}
.cell header{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-bottom:8px}.cell h3{font-size:13px;margin:0;font-weight:600;word-break:break-all;flex:1 1 100%}
.tag{font-size:11px;padding:1px 7px;border-radius:99px;border:1px solid #d4d0c6;color:#58534b}
.tag.have{background:#dcfce7;border-color:#86efac;color:#166534}.tag.partial{background:#fef3c7;border-color:#fcd34d;color:#854d0e}.tag.have-other{background:#e0e7ff;border-color:#a5b4fc;color:#3730a3}.tag.shows{background:#fff;border-style:dashed}.tag.missing{background:#efece4}.tag.not-applicable{background:#f6f4ef;color:#78736a}
.frame{border:1px solid #efece4;border-radius:6px;overflow:hidden}.frame iframe{display:block;width:100%;border:0;height:80px}
/* the navigation menu's open panel is 396 px wide: its cell spans two columns, and a frame narrower than 520 px scrolls sideways (at 390 px the panel is wider than the screen: gap navigation-menu-phone) */
.cell[data-wide]{grid-column:span 2}.cell[data-wide] .frame{overflow-x:auto}.cell[data-wide] iframe{min-width:520px}
.ph{min-height:110px;border:1px dashed #b8b3a7;border-radius:6px;padding:8px;font-size:12px;color:#6b665e;background:repeating-linear-gradient(135deg,#faf9f5,#faf9f5 8px,#f3f1ea 8px,#f3f1ea 16px)}
.cell[data-status=have] .ph{background:#fff}
.swatch{display:flex;height:64px;border-radius:6px;overflow:hidden;border:1px solid #e0dcd2}.swatch i{flex:1}
.grid:has(.pal){grid-template-columns:1fr}.pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:8px}.pal figure{margin:0;display:flex;flex-direction:column;gap:4px;align-items:center;font:12px/1.3 ui-monospace,monospace;color:#58534b}.pal .chip{width:100%;height:72px;border-radius:8px;border:1px solid #0000001a}.pal figcaption{display:flex;flex-direction:column;align-items:center;gap:1px;overflow-wrap:anywhere}
.cap,.note,.pickcap{font-size:12px;color:#58534b;margin:6px 0 0;word-break:break-word}.cap code{font-size:11px}.pickcap{color:#3730a3}
.pages{columns:3 220px;list-style:none;padding:0;margin:0}.pages li{break-inside:avoid;padding:1px 0}.pages small{color:#6b665e}
.totals{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.totals div{background:#fff;border:1px solid #e0dcd2;border-radius:8px;padding:8px 14px}.totals b{font-size:22px;display:block}
.pager{display:flex;justify-content:space-between;margin-top:28px}
.own{max-width:78ch}.own pre{background:#23201c;color:#f6f4ef;padding:10px 14px;border-radius:8px;overflow:auto}
footer{border-top:1px solid #e0dcd2;padding:16px 20px;color:#6b665e;font-size:12px;text-align:center}
@media (max-width:900px){.layout{display:block}.menu{position:static;max-height:none;border-right:0;border-bottom:1px solid #e0dcd2}.menu>summary{display:block}main{padding:16px}.pick{margin-left:0}}
`

// The page script: lazy frames sized to their content, and the picker (style, theme, mode) applied to every frame.
const SCRIPT = `
const D=document,W=${JSON.stringify(STYLE_WORDS)},T=JSON.parse(D.getElementById('themes').textContent),KEY='culm-parity-pick'
const sel=(id)=>D.getElementById(id),root=D.body.dataset.root
let pick={style:'shows',theme:'shadcn-neutral',scheme:'light'}
try{Object.assign(pick,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const styleOf=(c)=>pick.style==='shows'?c.dataset.shows:pick.style
const css=()=>{const t=T[pick.theme];if(!t)return '';const v=(o)=>Object.entries(o).map(([k,x])=>k+':'+x).join(';');return '.s-site.s-site{'+v(t.light)+'}.s-site.s-site.s-scheme-dark{'+v(t.dark)+'}'}
function theme(f){try{const d=f.contentDocument;let s=d.getElementById('pick-theme-css');if(!s){s=d.createElement('style');s.id='pick-theme-css';d.head.appendChild(s)}s.textContent=css();const site=d.querySelector('.s-site');site.classList.toggle('s-scheme-dark',pick.scheme==='dark');site.classList.toggle('s-scheme-light',pick.scheme!=='dark');f.dataset.theme=pick.theme+'/'+pick.scheme}catch(e){f.dataset.error=String(e)}}
function size(f){const d=f.contentDocument;new ResizeObserver(()=>requestAnimationFrame(()=>{f.style.height=Math.ceil(d.body.getBoundingClientRect().height)+'px'})).observe(d.body)}
const load=new IntersectionObserver((es)=>{for(const e of es)if(e.isIntersecting){e.target.src=e.target.dataset.src;load.unobserve(e.target)}},{rootMargin:'300px'})
for(const f of D.querySelectorAll('iframe[data-src]')){f.addEventListener('load',()=>{f.dataset.loaded='1';try{if(f.hasAttribute('data-open')&&f.contentDocument.querySelector('main button'))f.contentDocument.querySelector('main button').click();size(f)}catch(e){f.dataset.error=String(e)}theme(f)});load.observe(f)}
function apply(){
  for(const c of D.querySelectorAll('article.cell[data-frame]')){
    const st=styleOf(c),f=c.querySelector('iframe'),src=root+'view/'+st+'/'+c.dataset.frame+'/'
    if(f.dataset.src!==src){f.dataset.src=src;delete f.dataset.loaded;if(f.getAttribute('src'))f.src=src}
    else if(f.dataset.loaded)theme(f)
    const n=c.querySelector('.pickcap');if(!n)continue
    const built=(c.dataset.builtIn||'').split(' ').includes(st),drawn=(c.dataset.drawn||'').split(' ').includes(st);c.dataset.picked=pick.style==='shows'||c.dataset.status!=='have'||!c.dataset.frame||built?'':'other'
    n.textContent=c.dataset.status!=='have'||pick.style==='shows'?'':built?'Built in '+W[st]+'.':drawn?'Drawn in '+W[st]+', not yet counted as built there.':'Not built in '+W[st]+' yet: the frame is New York\\u2019s drawing.'
  }
  const p=D.getElementById('pickcount');if(p){const cells=[...D.querySelectorAll('article.cell[data-status=have][data-frame]')];const n=cells.filter((c)=>(c.dataset.builtIn||'').split(' ').includes(styleOf(c))).length;p.textContent=pick.style==='shows'?'':' · '+n+' of '+cells.length+' built cells are drawn in '+W[pick.style]}
}
for(const [id,k] of [['pick-style','style'],['pick-theme','theme'],['pick-scheme','scheme']]){const s=sel(id);s.value=pick[k];s.addEventListener('change',()=>{pick[k]=s.value;try{localStorage.setItem(KEY,JSON.stringify(pick))}catch(e){}apply()})}
apply()
const m=D.querySelector('details.menu');if(m&&innerWidth<900)m.open=false`

const footer = (r: string) => `<footer>@culmjs/ui-shadcn is MIT licensed; shadcn/ui's own MIT notice is in its <a href="${r}THIRD_PARTY_NOTICES.txt">THIRD_PARTY_NOTICES</a>. Not affiliated with shadcn.</footer>`

export async function writeDocs(ctx: Ctx): Promise<{ pages: number; cells: number }> {
  const { names, dist, looks } = ctx
  const rows = names.rows
  const { pages, groups } = buildRoutes(names as never, ctx.order)
  const byPath = new Map(pages.map((p) => [p.path, p]))
  const idOf = (r: Row) => rows.indexOf(r)

  // ---- the picker's themes: each Look as the css variables a frame holds
  const themes = Object.fromEntries(looks.map((l) => {
    const colors = l.styles?.colors ?? []
    const light: Record<string, string> = { '--s-brand-l': l.brand, '--s-ink-l': l.ink, '--s-bg-l': l.bg, '--s-brand-d': l.darkBrand ?? l.brand, '--s-ink-d': l.darkInk ?? l.ink, '--s-bg-d': l.darkBg ?? l.bg }
    const dark: Record<string, string> = {}
    for (const c of colors) { light[`--s-c-${c.id}`] = c.value; dark[`--s-c-${c.id}`] = c.darkValue ?? c.value }
    return [l.id, { name: l.name, light, dark }]
  }))
  const picker = `<form class=pick aria-label="Preview picker" onsubmit="return false">
<label>Style <select id=pick-style><option value=shows>As on shadcn's site</option>${STYLES.map((s) => `<option value="${s}">${STYLE_WORDS[s]}</option>`).join('')}</select></label>
<label>Theme <select id=pick-theme>${looks.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label>
<label>Mode <select id=pick-scheme><option value=light>Light</option><option value=dark>Dark</option></select></label></form>`

  // ---- shell and sidebar
  const TOP = [['docs/', 'Docs'], ['docs/components/', 'Components'], ['blocks/', 'Blocks'], ['charts/', 'Charts'], ['themes/', 'Themes'], ['colors/', 'Colors'], ['examples/', 'Examples'], ['create/', 'Create']] as const
  const sideItem = (it: NavItem, path: string, r: string): string => `<li><a href="${r}${it.path}"${it.path === path ? ' aria-current=page' : ''}>${esc(it.title)}</a>${it.children?.length ? `<ul>${it.children.map((c) => sideItem(c, path, r)).join('')}</ul>` : ''}</li>`
  const sidebar = (path: string, r: string, gs: NavGroup[]) => `<details class=menu open><summary>Menu</summary><nav class=side aria-label="Docs">${gs.map((g) => `<h2>${esc(g.title)}</h2><ul data-group="${g.id}">${g.items.map((i) => sideItem(i, path, r)).join('')}</ul>`).join('')}</nav></details>`
  // the gallery routes have their own navs (shadcn's blocks-nav, charts-nav, examples-nav): the pages under the route, not the docs sidebar
  const subnav = (path: string, r: string) => {
    const top = ['blocks/', 'charts/', 'examples/', 'create/'].find((x) => path.startsWith(x))
    if (!top) return ''
    const hidden = new Set(names.blockCategories.filter((c) => c.hidden).map((c) => `blocks/${c.slug}/`))
    const kids = pages.filter((q) => q.path.startsWith(top) && !hidden.has(q.path))
    return `<nav class=subnav aria-label="${esc(byPath.get(top)!.title)}">${kids.map((q) => `<a href="${r}${q.path}"${q.path === path ? ' aria-current=page' : ''}>${q.path === top ? (top === 'blocks/' ? 'Featured' : 'All') : esc(q.title)}</a>`).join('')}</nav>`
  }
  const shell = (path: string, title: string, body: string) => {
    const r = up(path)
    const docs = path.startsWith('docs/')
    const section = TOP.find(([p]) => path.startsWith(p) && (p !== 'docs/' || !path.startsWith('docs/components/')))?.[0]
    return `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${esc(title)} · Culm kit</title><style>${PAGE_CSS}</style>
<body data-root="${r}"><header class=top><a class=brand href="${r}index.html">Culm kit</a><nav aria-label=Sections>${TOP.map(([p, t]) => `<a href="${r}${p}"${p === section ? ' aria-current=true' : ''}>${t}</a>`).join('')}</nav>${picker}</header>
<div class="layout${docs ? '' : ' nosidebar'}">${docs ? sidebar(path, r, groups) : ''}<main id=main>${subnav(path, r)}${body}</main></div>${footer(r)}<script type="application/json" id=themes>${JSON.stringify(themes)}</script><script>${SCRIPT}</script>`
  }
  const put = async (path: string, html: string) => {
    const file = path === '' ? 'index.html' : join(path, 'index.html')
    await mkdir(dirname(join(dist, file)), { recursive: true })
    await writeFile(join(dist, file), html)
  }

  // ---- a cell
  const palettes: Palette[] = JSON.parse(await readFile(join(import.meta.dirname, 'parity/tailwind-colors.json'), 'utf8')).palettes
  const cell = (r: Row | Extra, r0: string): string => {
    const extra = 'extra' in r
    const k = keyOf(r)
    // a built cell the kit draws in another style says which one; it never carries the plain "built" chip
    const tags = [`<span class="tag ${k}">${k === 'have-other' ? `built in ${esc(r.builtIn!.map((x) => STYLE_WORDS[x] ?? x).join(' / '))}` : LABEL[k]}</span>`]
    if (r.style) tags.push(`<span class="tag shows">shadcn shows: ${esc(STYLE_WORDS[r.style] ?? r.style)}</span>`)
    if (r.onlyIn) tags.push(`<span class="tag">only on ${esc(r.onlyIn)}</span>`)
    if (r.categories?.length) tags.push(`<span class="tag">${esc(r.categories.join(' · '))}</span>`)
    const frame = ctx.frameOf.get(r as Row)
    const shows = r.style ?? 'new-york'
    let body: string, cap = ''
    const iframe = frame && `<div class=frame><iframe data-src="${r0}view/${shows}/${frame}/" title="${esc(r.shadcn)}"${ctx.opened.has(frame) ? ' data-open' : ''}${ctx.heights?.has(frame) ? ` data-popup${ctx.wide?.has(frame) ? '=wide' : ''}` : ''}${ctx.opened.has(frame) || ctx.heights?.has(frame) ? ` style="min-height:${ctx.heights?.get(frame) ?? 640}px"` : ctx.tall?.has(frame) ? ' style="min-height:480px"' : ''}></iframe></div>`
    if (frame && r.status === 'have') {
      body = iframe!
      cap = `<p class=cap><code>${esc(r.kitId)}${r.look ? ` · ${esc(r.look)}` : ''}</code>${r.settings ? `<br>${esc(r.settings)}` : ''}</p>`
      // a component's own row has no example of its own: the cell draws its first example
      if (r.kind === 'component') cap += `<p class=cap>Drawn as its first example, <code>${esc(ctx.firstPreview(r as Row)?.shadcn)}</code>.</p>`
    } else if (frame) {
      body = iframe!
      // "nearest" only where a rule of the map names the look; otherwise say what is drawn
      cap = r.look ? `<p class=cap>Nearest the kit has: <code>${esc(ctx.nearest.get(r as Row))}</code></p>` : `<p class=cap>Shown: <code>${esc(ctx.nearest.get(r as Row))}</code> in its default look</p>`
    } else if (r.kind === 'palette') {
      // shadcn's /colors: each swatch is drawn in its oklch and labelled with its class; the hex is the default value a click copies
      const pal = palettes.find((p) => p.name === r.shadcn)
      body = `<div class=pal>${(pal?.swatches ?? []).map((w) => `<figure data-swatch="${esc(w.id)}"><div class=chip style="background:${esc(w.oklch)}"></div><figcaption><span>${esc(w.className)}</span><span>${esc(w.hex)}</span></figcaption></figure>`).join('')}</div>`
      cap = `<p class=cap>${esc(r.note.charAt(0).toUpperCase() + r.note.slice(1))}.</p>`
    } else if (r.kind === 'theme' && r.look) {
      const look = looks.find((l) => l.id === r.look)
      body = `<div class=swatch>${[look?.bg, look?.ink, look?.brand].map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>`
      cap = `<p class=cap>The kit's Look <code>${esc(r.look)}</code>: background, ink, brand.</p>`
    } else {
      body = `<div class=ph>${r.status === 'not-applicable' ? 'Nothing to draw. ' : r.status === 'partial' ? (r.needs?.length ? 'Part: the kit has every block this uses, not this arrangement. ' : 'Part. ') : 'Not built. '}${esc(r.note.charAt(0).toUpperCase() + r.note.slice(1))}${r.needs?.length ? ` <br>uses: ${r.needs.map((id) => `<code>${esc(id)}</code>`).join(', ')}` : ''}</div>`
    }
    if (frame && ctx.heights?.has(frame) && !ctx.opened.has(frame)) cap += '<p class=cap>Shown open; on a site the pointer or the keyboard opens it.</p>'
    if (frame && ctx.opened.has(frame)) cap += ctx.heights?.has(frame) ? '<p class=cap>Opened by this page: a click on its trigger (the panel is placed beside it; core has no anchor yet).</p>' : '<p class=cap>Opened by this page: core has no static open dialog.</p>'
    const note = r.note && (frame || (r.kind === 'theme' && r.look)) ? `<p class=note>${esc(r.note)}</p>` : ''
    const attrs = extra ? `data-extra="${esc(r.shadcn)}"` : `id="r${idOf(r as Row)}" data-row="${idOf(r as Row)}"`
    const fr = frame ? `${/navigation-menu/.test(frame) ? ' data-wide' : ''} data-frame="${esc(frame)}" data-shows="${shows}" data-built-in="${esc((r.builtIn ?? []).join(' '))}" data-drawn="${(ctx.drawn.get(frame) ?? []).join(' ')}"` : ''
    return `<article class=cell ${attrs} data-status="${r.status}" data-kind="${r.kind}"${fr}><header><h3>${esc(r.shadcn)}</h3>${tags.join('')}</header>${body}${cap}${frame && r.status === 'have' ? '<p class=pickcap></p>' : ''}${note}</article>`
  }

  // ---- pages
  const link = (path: string, r: string, text = byPath.get(path)?.title ?? path) => `<a href="${r}${path}">${esc(text)}</a>`
  const countsOf = (p: PageDef) => nonZero(tally(p.rows))
  const INTRO: Record<string, string> = {
    'themes/': 'The base colours and the colour themes. The kit has a Look for some base colours; the swatch shows its colours, and the Theme picker above paints every frame with any Look.',
    'create/styles/': 'The eight styles. The kit draws New York, and Nova and Rhea for the blocks converted so far (the Style picker above shows each).',
    'create/fonts/': 'The fonts the create page offers. The kit uses the system fonts.',
    'create/icon-libraries/': 'The icon libraries the create page offers. The kit draws core\'s own icons.',
    'colors/': 'The Tailwind colour palettes of shadcn\'s Colors page: 26 palettes of 11 steps, each swatch drawn in its own colour with its class and hex. This page draws them; no kit block does, so every palette is not applicable.',
    'docs/rtl/': 'Right-to-left examples. A block takes a direction setting on its page; the examples that need only that are plain data.',
  }
  const intro = (p: PageDef): string => {
    if (INTRO[p.path]) return INTRO[p.path]
    if (p.path === 'docs/components/sonner/') return 'shadcn\'s Base docs redirect this page to <a href="../toast/">Toast</a>; only the Radix and Aria docs have it. It is not in the sidebar.'
    if (p.path.startsWith('blocks/')) return `The ${p.rows.length} screens with the ${p.title.toLowerCase()} category, in shadcn's order. A screen is under every category it has. It is built when the kit can draw all of it; each unbuilt one names what it needs.`
    if (p.path.startsWith('charts/')) return `The ${p.rows.length} ${p.title.toLowerCase()}, in shadcn's order. A chart is built when the kit draws all of it; each part-built one names what is missing.`
    if (p.path.startsWith('examples/')) return 'One of shadcn\'s example apps. It is built when every block it uses is built.'
    const comp = p.rows.find((r) => r.kind === 'component' || r.kind === 'ai-element')
    const block = comp?.kitId ? ctx.guides.has(comp.kitId) : false
    if (comp?.kitId && block) return `The kit draws this page with <code>${esc(comp.kitId)}</code>. ${esc(ctx.guides.get(comp.kitId) ?? '')}`
    return 'The kit has no block for this page yet.'
  }
  let cellCount = 0
  const rowsBody = (p: PageDef): string => {
    const r0 = up(p.path)
    let last: string | null | undefined, cells = ''
    for (const r of p.rows) {
      cellCount++
      // blocks and charts have a page per heading: the heading is the page, not a section of it
      const heading = p.path.startsWith('blocks/') || p.path.startsWith('charts/') ? null : r.heading
      if (heading && heading !== last) cells += `${cells ? '</div>' : ''}<h2>${esc(heading)}</h2><div class=grid>`
      else if (!cells) cells += '<div class=grid>'
      last = heading ?? last
      cells += cell(r, r0)
    }
    const t = tally(p.rows)
    const sib = pages.filter((q) => q.kind === 'rows' && q.group === p.group && !q.path.startsWith('docs/components/sonner'))
    const at = sib.findIndex((i) => i.path === p.path) // a page off the sidebar (sonner) has none
    const pager = sib.length > 1 ? `<nav class=pager aria-label=Pages><span>${at > 0 ? `<a href="${r0}${sib[at - 1].path}">← ${esc(sib[at - 1].title)}</a>` : ''}</span><span>${at < sib.length - 1 ? `<a href="${r0}${sib[at + 1].path}">${esc(sib[at + 1].title)} →</a>` : ''}</span></nav>` : ''
    const top = ['docs/components/', 'docs/ai-elements/', 'docs/changelog/', 'blocks/', 'charts/', 'create/', 'examples/'].find((x) => p.path.startsWith(x))
    const crumb = top ? link(top, r0) : p.path.startsWith('docs/') ? link('docs/', r0, 'Docs') : `<a href="${r0}index.html">Culm kit</a>`
    return `<p class=crumbs>${crumb} / ${esc(p.title)}</p><h1>${esc(p.title)}</h1><p class=sum data-page="${esc(p.path)}"${STATUSES.map((s) => ` data-${s}="${t[s]}"`).join('')}><b>${nonZero(t)}</b> · ${p.rows.length} cells<span id=pickcount></span></p><p class=intro>${intro(p)}</p>${cells}</div>${pager}`
  }
  const indexBody = (p: PageDef): string => {
    const r0 = up(p.path)
    const kids = pages.filter((q) => q.kind === 'rows' && q.path.startsWith(p.path) && q.path !== p.path)
    const all = [...new Set([...kids.flatMap((q) => q.rows), ...p.rows])] // a block under two categories counts once
    const featured = p.path === 'blocks/' ? ['dashboard-01', 'sidebar-07', 'sidebar-03', 'login-03', 'login-04'] : []
    const feat = featured.length ? `<h2>Featured</h2><ul class=pages>${featured.map((n) => { const row = rows.find((x) => x.shadcn === n)!; const cat = row.categories!.find((c) => !names.blockCategories.find((b) => b.slug === c)?.hidden) ?? row.categories![0]; return `<li><a href="${r0}blocks/${cat}/#r${idOf(row)}">${esc(n)}</a> <small>${LABEL[keyOf(row)]}</small></li>` }).join('')}</ul>` : ''
    const lists = kids.map((q) => `<li>${link(q.path, r0)} <small>${nonZero(tally(q.rows))}</small></li>`).join('')
    const own = p.rows.length ? `<h2>Previews of the base registries</h2><p class=intro>Blocks of shadcn's base registries with no category; the create page uses them, the blocks page does not list them.</p><div class=grid>${p.rows.map((r) => (cellCount++, cell(r, r0))).join('')}</div>` : ''
    const t = tally(all)
    const text = p.path === 'docs/components/' ? 'Every component page of shadcn\'s docs, in its order. Each page lists the examples of the page, in its order, each drawn by the kit or marked not built.'
      : p.path === 'docs/ai-elements/' ? 'The AI Elements pages, in shadcn\'s order.'
      : p.path === 'blocks/' ? 'The screens of shadcn\'s blocks page, by category: a screen is under every category it has.'
      : p.path === 'docs/changelog/' ? 'The changelog pages that carry examples, by date.'
      : p.path === 'charts/' ? 'The charts of shadcn\'s charts page, by type.'
      : p.path === 'examples/' ? 'shadcn\'s example apps.' : 'The create page\'s settings: styles, fonts and icon libraries.'
    return `<p class=crumbs>Culm kit</p><h1>${esc(p.title)}</h1><p class=sum data-page="${esc(p.path)}"${STATUSES.map((s) => ` data-${s}="${t[s]}"`).join('')}><b>${nonZero(t)}</b> · ${all.length} cells</p><p class=intro>${text}</p>${feat}<h2>Pages</h2><ul class=pages>${lists}</ul>${own}`
  }

  const OWN_BODY: Record<string, (r: string) => string> = {
    'docs/': (r) => `<p class=crumbs>Docs</p><h1>Introduction</h1><div class=own><p>This site documents the Culm UI kit and shows it next to shadcn's. It is laid out the way shadcn's own site is: the same sections, the same page names, the same example names in the same order. Every example has a cell. A cell is <b>built</b> when the kit draws it, <b>part</b> when the kit draws something near it, and <b>not built</b> when it does not yet; a not-built cell says what it needs.</p><p>The Style, Theme and Mode pickers in the top bar change every frame on the page. A frame is a small Culm page of its own, built once for each style (New York, Nova and Rhea), so a style that is not drawn yet for a block shows the New York drawing and says so.</p><p>Start with <a href="${r}docs/components/">Components</a>, or the <a href="${r}index.html">overview</a> for the counts. The <a href="${r}docs/rtl/">RTL</a> and <a href="${r}docs/changelog/">Changelog</a> pages are not in the sidebar, as on shadcn's site.</p></div>`,
    'docs/installation/': () => `<p class=crumbs>Docs</p><h1>Installation</h1><div class=own><p>Install the plug-in next to Culm and list it in <code>culm.json</code>:</p><pre>npm i @culmjs/ui-shadcn</pre><pre>{ "plugins": ["@culmjs/ui-shadcn"] }</pre><p>The blocks then appear in the catalogue as <code>shadcn.&lt;name&gt;</code>. This is the New York style. Nova and Rhea need a core change (tracked).</p></div>`,
    'docs/theming/': (r) => `<p class=crumbs>Docs</p><h1>Theming</h1><div class=own><p>A theme is a Culm Look. The kit ships these, and the Theme picker above paints every frame with any of them:</p><ul>${looks.map((l) => `<li><code>${esc(l.id)}</code>: ${esc(l.name)}</li>`).join('')}</ul><p>A Look sets every colour of the kit's palette in light and dark, plus the corner radius. A colour set on the site itself wins over the Look, so a site can change one colour and keep the rest. See the <a href="${r}themes/">Themes</a> page for the base colours and colour themes of shadcn's site.</p></div>`,
    'docs/dark-mode/': () => `<p class=crumbs>Docs</p><h1>Dark mode</h1><div class=own><p>A Look has a <code>dark</code> setting: <code>auto</code> follows the visitor's colour scheme, <code>light</code> and <code>dark</code> force one. Every Look of the kit sets both a light and a dark value for each colour. The Mode picker above shows each frame in either.</p><p>The <a href="next/">Next.js</a> page lists shadcn's dark-mode examples.</p></div>`,
  }

  for (const p of pages) {
    const body = p.kind === 'own' ? OWN_BODY[p.path](up(p.path)) : p.kind === 'index' ? indexBody(p) : rowsBody(p)
    await put(p.path, shell(p.path, p.title, body))
  }

  // ---- the overview
  const total = tally(rows)
  const sections = [
    ...groups.filter((g) => ['components', 'ai-elements'].includes(g.id)).map((g) => ({ id: g.id, title: g.title, pages: pages.filter((p) => p.kind === 'rows' && p.group === g.title) })),
    { id: 'other-docs', title: 'Other docs pages', pages: pages.filter((p) => p.kind === 'rows' && ['Changelog', 'React', 'Helpers', 'Forms', 'Dark mode', 'Utilities', 'Get Started'].includes(p.group)) },
    { id: 'blocks', title: 'Blocks', pages: pages.filter((p) => p.path.startsWith('blocks/') && (p.kind === 'rows' || p.rows.length)) },
    { id: 'charts', title: 'Charts', pages: pages.filter((p) => p.path.startsWith('charts/') && p.kind === 'rows') },
    { id: 'themes', title: 'Themes', pages: pages.filter((p) => p.path === 'themes/') },
    { id: 'colors', title: 'Colors', pages: pages.filter((p) => p.path === 'colors/') },
    { id: 'examples', title: 'Examples', pages: pages.filter((p) => p.path.startsWith('examples/') && p.kind === 'rows') },
    { id: 'create', title: 'Create', pages: pages.filter((p) => p.path.startsWith('create/') && p.kind === 'rows') },
  ]
  let index = `<h1>Culm kit against shadcn's site</h1><p class=intro>Every page and example on shadcn's site has a cell here, marked built, part or not built. Built cells show the kit's own rendering. Cells are counted as built only when the kit draws them in the style shadcn shows them in; a cell the kit draws in another style says which one and is counted apart. Names and routes are shadcn's, so the mapping is one to one; the text and the layout are the kit's. <a href="docs/">Read the introduction.</a></p>
<div class=totals>${STATUSES.map((s) => `<div><b data-total="${s}">${total[s]}</b>${LABEL[s]}</div>`).join('')}<div><b data-total="all">${rows.length}</b>cells</div></div>`
  for (const s of sections) {
    const list = [...new Set(s.pages.flatMap((p) => p.rows))].filter((r): r is Row => !('extra' in r))
    const t = tally(list)
    index += `<h2 id="${s.id}">${esc(s.title)} <small class=sum data-section="${s.id}" ${STATUSES.map((k) => `data-${k}="${t[k]}"`).join(' ')}>${nonZero(t)}</small></h2><ul class=pages>`
    for (const p of s.pages) index += `<li><a href="${p.path}">${esc(s.id === 'other-docs' ? `${p.group} / ${p.title}` : p.title)}</a> <small>${countsOf(p)}</small></li>`
    index += '</ul>'
  }
  await writeFile(join(dist, 'index.html'), shell('', 'Overview', index))
  return { pages: pages.length + 1, cells: cellCount }
}
