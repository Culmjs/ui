// Part 1 of build-map.mjs: the docs tree (nav, components, ai-elements, other docs) and the examples.
import path from 'node:path'
import { V4, ROOT, read, exists, ls, readJson, gitFiles, gitList, frontmatter, previewsOf, sourcesOf, blankFences, tagsOf, parseAttrs, evalTs, uniq, sortBy } from './lib.mjs'

const DOCS = `${V4}/content/docs`
const BASES = ['radix', 'base', 'aria']
const BASE_TITLE = { radix: 'Radix UI', base: 'Base UI', aria: 'React Aria' }

export const unparsed = []
const note = (what) => unparsed.push(what)

// ---- every mdx file
function walk(dir, rel = '') {
  const out = []
  for (const e of ls(dir).sort()) {
    const full = path.join(dir, e)
    const r = rel ? `${rel}/${e}` : e
    if (fs_isDir(full)) out.push(...walk(full, r))
    else out.push(r)
  }
  return out
}
import fs from 'node:fs'
const fs_isDir = (p) => fs.statSync(p).isDirectory()

const files = walk(DOCS).filter((f) => f.endsWith('.mdx'))
export const pageOf = new Map() // rel path -> page
const urlOf = (rel) => {
  const p = rel.replace(/\.mdx$/, '').split('/')
  if (p[0] === '(root)') p.shift()
  if (p[p.length - 1] === 'index') p.pop()
  return '/docs' + (p.length ? '/' + p.join('/') : '')
}
for (const rel of files) {
  const text = read(`${DOCS}/${rel}`)
  const { data, body } = frontmatter(text)
  const partial = path.basename(rel).startsWith('_')
  pageOf.set(rel, {
    file: `apps/v4/content/docs/${rel}`,
    rel,
    url: partial ? null : urlOf(rel),
    partial,
    title: data.title ?? null,
    description: data.description ?? null,
    date: data.date ?? null,
    frontmatter: data,
    body,
    previews: previewsOf(body),
    sources: sourcesOf(body),
  })
}
// styleNames used on a page: counts over the ComponentPreview tags and the ComponentSource tags
export function styleNamesOf(page) {
  const count = (list) => list.reduce((m, x) => { const k = x.styleName ?? '(none)'; m[k] = (m[k] ?? 0) + 1; return m }, {})
  return { preview: count(page.previews), source: count(page.sources) }
}
const mergeCounts = (...cs) => cs.reduce((m, c) => { for (const [k, v] of Object.entries(c)) m[k] = (m[k] ?? 0) + v; return m }, {})
export const styleSet = (page) => { const s = styleNamesOf(page); return mergeCounts(s.preview, s.source) }

const byUrl = new Map([...pageOf.values()].filter((p) => p.url).map((p) => [p.url, p]))
const pub = (p) => ({ slug: p.url === '/docs' ? 'index' : p.url.replace(/^\/docs\//, ''), url: p.url, title: p.title, description: p.description, file: p.file })

// ---- the sidebar, from docs-sidebar.tsx and the meta.json files
const sidebarSrc = gitFiles(['apps/v4/components/docs-sidebar.tsx']).get('apps/v4/components/docs-sidebar.tsx')
const topBlock = /const TOP_LEVEL_SECTIONS = \[([\s\S]*?)\n\]/.exec(sidebarSrc)[1]
const topLinks = [...topBlock.matchAll(/name:\s*"([^"]+)",\s*href:\s*"([^"]+)"/g)].map((m) => ({ name: m[1], href: m[2] }))
const excludedSections = JSON.parse(/EXCLUDED_SECTIONS = (\[.*?\])/.exec(sidebarSrc)[1])
const excludedPages = JSON.parse(/EXCLUDED_PAGES = (\[.*?\])/.exec(sidebarSrc)[1])
const hiddenByFlag = ['/mcp'] // showMcpDocs: a flag; a page whose url includes /mcp is hidden when it is off

// Pages of a folder by its meta.json. "..." = every page not named, alphabetical by file name (fumadocs' rule).
function folderPages(rel, flavour) {
  const dir = `${DOCS}/${rel}`
  const metaPath = `${dir}/meta.json`
  const meta = exists(metaPath) ? readJson(metaPath) : {}
  const entries = fs.readdirSync(dir).filter((e) => e.endsWith('.mdx') && !e.startsWith('_')).map((e) => e.replace(/\.mdx$/, '')).sort()
  const listed = meta.pages
  const out = []
  const used = new Set()
  const take = (name, via) => {
    const relFile = `${rel}/${name}.mdx`
    const page = pageOf.get(relFile)
    if (!page) { note(`${rel}/meta.json lists "${name}" but ${relFile} does not exist (fumadocs drops it)`); return }
    used.add(name)
    out.push({ ...pub(page), via })
  }
  if (!listed) {
    for (const e of entries) take(e, 'rest')
  } else {
    for (const item of listed) {
      if (item === '...') { for (const e of entries) if (!listed.includes(e) && !listed.includes('!' + e) && !used.has(e)) take(e, '...'); continue }
      if (item.startsWith('!')) continue
      const link = /^\[(.+?)\]\((.+?)\)$/.exec(item)
      if (link) {
        const target = byUrl.get(link[2])
        if (target && target.rel.startsWith(rel + '/')) used.add(path.basename(target.rel, '.mdx'))
        out.push({ slug: link[2].replace(/^\//, ''), url: link[2], title: link[1], description: target?.description ?? null, file: target?.file ?? null, via: 'link' })
        continue
      }
      if (item.startsWith('---')) continue
      take(item, 'meta')
    }
    // a page that exists, is not in the meta list and has no "...": a route of the site that no sidebar group shows (index.mdx is the folder's own page)
    const unlisted = entries.filter((e) => e !== 'index' && !used.has(e) && !listed.includes('!' + e) && !listed.includes('...'))
    if (unlisted.length) note(`${rel}/meta.json does not list ${unlisted.length} page(s) and has no "...": ${unlisted.join(', ')}. They are routes of the site that no sidebar group shows${rel === 'changelog' ? ' (the changelog pages are shown together by the /docs/changelog route)' : ''}`)
  }
  return { meta, pages: out }
}

const rootMeta = readJson(`${DOCS}/meta.json`)
export const groups = []
for (const g of rootMeta.pages) {
  const dir = `${DOCS}/${g}`
  if (!exists(dir)) { note(`meta.json lists "${g}" but the folder does not exist`); continue }
  const metaPath = `${dir}/meta.json`
  const meta = exists(metaPath) ? readJson(metaPath) : {}
  const indexPage = pageOf.get(`${g}/index.mdx`)
  const title = meta.title ?? indexPage?.title ?? g
  const entry = { id: g, title, hiddenInSidebar: excludedSections.includes(g), indexPage: indexPage ? pub(indexPage) : null }
  if (g === 'components' || g === 'ai-elements') {
    entry.byBase = {}
    for (const b of BASES) {
      const { pages } = folderPages(`${g}/${b}`, b)
      entry.byBase[b] = g === 'ai-elements' && indexPage ? [{ ...pub(indexPage), title: 'Introduction', via: 'introduction' }, ...pages] : pages
    }
    entry.pages = entry.byBase.base
    entry.rule = g === 'components'
      ? 'meta.json pages is ["..."], the rest of the folder: index.mdx and the three base folders (aria, base, radix, alphabetical). The sidebar shows the pages of the folder of the current base (getPagesFromFolder, lib/page-tree.ts); the base is read from the url and defaults to "base" (getCurrentBase). index.mdx is the /docs/components page, not a sidebar entry.'
      : 'meta.json pages is ["index","base","radix","aria"]. The sidebar shows "Introduction" (index.mdx, /docs/ai-elements) then the pages of the folder of the current base (default "base").'
  } else {
    entry.pages = folderPages(g, null).pages
  }
  groups.push(entry)
}

// the sidebar as rendered: the "Sections" group, then every group not excluded, pages minus the excluded ones
const shown = (p) => !excludedPages.includes(p.url) && !hiddenByFlag.some((h) => p.url.includes(h))
export const nav = {
  source: 'apps/v4/components/docs-sidebar.tsx, apps/v4/lib/page-tree.ts and content/docs/**/meta.json',
  defaultBase: 'base',
  topSections: { label: 'Sections', note: 'TOP_LEVEL_SECTIONS in docs-sidebar.tsx; the /mcp link is hidden when the showMcpDocs flag is off (none of these is /mcp in this list)', links: topLinks },
  excludedSections,
  excludedPages,
  siteHeader: [], // filled by the caller from lib/config.ts
  groups: groups.map((g) => ({
    ...g,
    pages: g.pages.map((p) => ({ ...p, inSidebar: !g.hiddenInSidebar && shown(p) })),
    ...(g.byBase ? { byBase: Object.fromEntries(Object.entries(g.byBase).map(([b, ps]) => [b, ps.map((p) => ({ ...p, inSidebar: !g.hiddenInSidebar && shown(p) }))])) } : {}),
  })),
}

// ---- components: one entry per slug over the three flavours
const compFiles = (g, b) => ls(`${DOCS}/${g}/${b}`).filter((f) => f.endsWith('.mdx')).map((f) => f.replace(/\.mdx$/, ''))
const uiList = (b) => ls(`${V4}/registry/bases/${b}/ui`).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, ''))
const nyUi = ls(`${V4}/registry/new-york-v4/ui`).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, ''))

const installs = (body) => {
  const adds = uniq([...body.matchAll(/npx shadcn@latest add ([^\n`]+)/g)].flatMap((m) => m[1].trim().split(/\s+/)))
  const sources = tagsOf(blankFences(body), 'ComponentSource').map((t) => parseAttrs(t.text)).map((a) => ({ name: a.name ?? null, title: a.title ?? null, styleName: a.styleName ?? null }))
  const npm = uniq([...body.matchAll(/npm install ([^\n`]+)/g)].map((m) => m[1].trim()))
  return { add: adds, sources, npm }
}

// previews of one slug as the union of the three flavour pages, in the Base page's order (ruling 4: Base is the reference), then what only radix shows (radix order), then what only aria shows (aria order)
function unionPreviews(section, slug) {
  const entries = [] // { name, byFlavour }
  const find = (name, k) => entries.find((e) => e.name === name && e.k === k)
  for (const b of BASES) {
    const page = pageOf.get(`${section}/${b}/${slug}.mdx`)
    if (!page) continue
    const seen = {}
    for (const pv of page.previews) {
      const k = (seen[pv.name] = (seen[pv.name] ?? 0) + 1) // the same name twice on one page is two occurrences
      let e = find(pv.name, k)
      if (!e) { e = { name: pv.name, k, byFlavour: {} }; entries.push(e) }
      e.byFlavour[b] = { order: pv.order, heading: pv.heading, headingLevel: pv.headingLevel, styleName: pv.styleName, attrs: pv.attrs, direction: pv.direction, type: pv.type, nestedBraces: pv.nestedBraces }
    }
  }
  const rank = (e) => (e.byFlavour.base ? [0, e.byFlavour.base.order] : e.byFlavour.radix ? [1, e.byFlavour.radix.order] : [2, e.byFlavour.aria.order])
  entries.sort((a, b) => rank(a)[0] - rank(b)[0] || rank(a)[1] - rank(b)[1])
  return entries.map((e, i) => {
    const fl = BASES.filter((b) => e.byFlavour[b])
    const first = e.byFlavour[e.byFlavour.base ? 'base' : fl[0]]
    return { name: e.name, occurrence: e.k, flavours: fl, onlyIn: fl.length === 1 ? fl[0] : null, heading: first.heading, order: i + 1, byFlavour: e.byFlavour }
  })
}

export function buildPages(section) {
  const slugs = sortBy(uniq(BASES.flatMap((b) => compFiles(section, b))), (s) => s)
  const order = Object.fromEntries(BASES.map((b) => [b, (readJson(`${DOCS}/${section}/${b}/meta.json`).pages)]))
  return slugs.map((slug) => {
    const per = {}
    for (const b of BASES) {
      const page = pageOf.get(`${section}/${b}/${slug}.mdx`)
      per[b] = page ? { file: page.file, url: page.url, previewCount: page.previews.length, styleNames: styleNamesOf(page) } : null
    }
    const rx = pageOf.get(`${section}/radix/${slug}.mdx`) ?? pageOf.get(`${section}/base/${slug}.mdx`) ?? pageOf.get(`${section}/aria/${slug}.mdx`)
    const lead = pageOf.get(`${section}/radix/${slug}.mdx`) ?? rx
    const inst = installs(lead.body)
    const names = (b) => pageOf.get(`${section}/${b}/${slug}.mdx`)?.previews.map((p) => p.name) ?? null
    const rn = names('radix')
    const diff = {}
    for (const b of ['base', 'aria']) {
      const n = names(b)
      if (!n) { diff[b] = { page: 'missing' }; continue }
      const same = JSON.stringify(n) === JSON.stringify(rn ?? [])
      diff[b] = same ? { same: true } : {
        same: false,
        onlyInThisFlavour: n.filter((x) => !(rn ?? []).includes(x)),
        onlyInRadix: (rn ?? []).filter((x) => !n.includes(x)),
        sameSetDifferentOrder: !!rn && n.length === rn.length && [...n].sort().join() === [...rn].sort().join(),
      }
    }
    const previews = unionPreviews(section, slug)
    return {
      slug,
      title: rx.title,
      description: rx.description,
      flavours: per,
      pageOrder: Object.fromEntries(BASES.map((b) => [b, order[b].indexOf(slug) + 1 || null])),
      installs: inst,
      uiFiles: {
        ...Object.fromEntries(BASES.map((b) => [b, inst.add.concat(inst.sources.map((s) => s.name)).filter(Boolean).filter((n, i, a) => a.indexOf(n) === i).filter((n) => uiList(b).includes(n)).map((n) => `apps/v4/registry/bases/${b}/ui/${n}.tsx`)])),
        'new-york-v4': slugsToNy(inst, slug),
      },
      previewTotals: { union: previews.length, radix: per.radix?.previewCount ?? null, base: per.base?.previewCount ?? null, aria: per.aria?.previewCount ?? null, inAllThree: previews.filter((p) => p.flavours.length === 3).length, onlyInOne: previews.filter((p) => p.flavours.length === 1).length },
      previews,
      previewDiffs: diff,
      frontmatter: rx.frontmatter,
    }
  })
}
function slugsToNy(inst, slug) {
  return uniq([slug, ...inst.add, ...inst.sources.map((s) => s.name)]).filter((n) => n && nyUi.includes(n)).map((n) => `apps/v4/registry/new-york-v4/ui/${n}.tsx`)
}

// ---- other docs: every page that is not a flavour page
export function buildOtherDocs() {
  const out = []
  for (const p of pageOf.values()) {
    if (/^(components|ai-elements)\/(radix|base|aria)\//.test(p.rel)) continue
    const first = p.body.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('<') && !l.startsWith('import') && !l.startsWith('#') && !l.startsWith('-') && !l.startsWith('`')) ?? null
    const group = p.rel.includes('/') ? p.rel.split('/')[0] : '(root)'
    const g = groups.find((x) => x.id === group)
    const inList = g ? g.pages.some((q) => q.file === p.file) : false
    out.push({
      group,
      groupTitle: g?.title ?? null,
      file: p.file,
      url: p.url,
      partial: p.partial,
      title: p.title,
      description: p.description,
      date: p.date,
      listedInMeta: inList,
      inSidebar: g ? !g.hiddenInSidebar && g.pages.some((q) => q.file === p.file && shown(q)) : false,
      oneLine: p.description ?? first,
      styleNames: styleNamesOf(p),
      previews: p.previews,
      sources: p.sources,
    })
  }
  return out
}

// ---- examples
export const EXAMPLE_FLAVOURS = ['radix', 'base', 'aria', 'ui-sdk']
export function exampleFiles() {
  const out = {}
  for (const f of EXAMPLE_FLAVOURS) out[f] = gitList(`apps/v4/examples/${f}`).filter((p) => p.endsWith('.tsx')).map((p) => path.basename(p, '.tsx')).sort()
  return out
}

// ---- styleName over the whole docs tree (the acceptance check against a plain grep)
export function styleNameStats() {
  const total = { preview: {}, source: {}, all: {} }
  const pages = []
  for (const p of pageOf.values()) {
    const s = styleNamesOf(p)
    if (!Object.keys(s.preview).length && !Object.keys(s.source).length) continue
    for (const [k, v] of Object.entries(s.preview)) total.preview[k] = (total.preview[k] ?? 0) + v
    for (const [k, v] of Object.entries(s.source)) total.source[k] = (total.source[k] ?? 0) + v
    pages.push({ file: p.file, rel: p.rel, url: p.url, previewTags: p.previews.length, sourceTags: p.sources.length, styleNames: s })
  }
  total.all = mergeCounts(total.preview, total.source)
  return { total, pages, tagsWithNestedBraces: [...pageOf.values()].flatMap((p) => p.previews.filter((x) => x.nestedBraces).map((x) => `${p.rel}: ${x.name}`)) }
}
