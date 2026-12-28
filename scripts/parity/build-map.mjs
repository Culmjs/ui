#!/usr/bin/env node
// Builds shadcn-map.json and shadcn-map.md: everything on ui.shadcn.com (from its source at the kit's pin) against the Culm kit @culmjs/ui-shadcn.
// Run: SHADCN_SRC=... SHADCN_APP=... node --import tsx scripts/parity/build-map.mjs   (reads local files only)
// Writes packages/shadcn/parity/names.json. With PARITY_MAP_OUT=<dir> it also writes the full map (shadcn-map.json and .md) there.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, V4, KIT_ROOT, read, exists, ls, gitHead, gitFiles, uniq, sortBy } from './lib.mjs'
import { execFileSync } from 'node:child_process'
import { buildGallery, unparsed as galleryUnparsed } from './build-gallery.mjs'
import * as Docs from './build-docs.mjs'
import * as Reg from './build-registry.mjs'
import { KIT_FOR, AI_KIT_FOR, PREVIEWS, KIT_ONLY, CHART_BUILT } from './rules.mjs'
import { stylesBuilt } from './styles-built.mjs'

const NAMES_OUT = path.join(KIT_ROOT, 'packages/shadcn/parity/names.json')
const FULL_OUT = process.env.PARITY_MAP_OUT ? path.resolve(process.env.PARITY_MAP_OUT) : null
const unparsed = [...Docs.unparsed]
const note = (s) => unparsed.push(s)

// ===================================================================== the kit
const KIT_SRC = `${KIT_ROOT}/packages/shadcn/src`
const kitMod = (await import(`${KIT_SRC}/index.ts`)).default
const kitReadme = read(`${KIT_ROOT}/packages/shadcn/README.md`)
const readmeStatus = {}
for (const m of kitReadme.matchAll(/^\| `(shadcn\.[\w-]+)` \| (.*?) \| (.*?) \| (.*) \|$/gm)) readmeStatus[m[1]] = { looksCell: m[2], where: m[3], status: m[4] }
const kitHead = (() => { try { return fs.readFileSync(`${KIT_ROOT}/.git/HEAD`, 'utf8').trim() } catch { return null } })()
const kit = {
  root: KIT_ROOT,
  branch: kitHead,
  plugin: kitMod.name,
  blockCount: kitMod.blocks.length,
  pixelReference: 'shadcn-ui/ui c666d3cf registry/new-york-v4/ui (the legacy "new-york" v4 style), NOT the radix-nova / radix-rhea styles that the docs previews render (style-nova.css: button h-8; the kit: h-9)',
  looks: kitMod.looks.map((l) => ({ id: l.id, name: l.name, corners: l.corners, bg: l.bg, ink: l.ink, brand: l.brand })),
  blocks: kitMod.blocks.map((b) => ({
    id: b.id,
    version: b.version,
    name: b.name,
    category: b.category,
    looks: (b.looks ?? []).map((l) => l.id),
    settings: (b.settings ?? []).map((s) => ({ key: s.key, label: s.label, type: s.type, ...(s.options ? { options: s.options.map((o) => o.value) } : {}) })),
    guide: b.guide ?? null,
    readme: readmeStatus[b.id] ?? null,
  })),
  notRegistered: ls(`${KIT_SRC}/blocks`).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, '')).filter((n) => !kitMod.blocks.some((b) => b.id === 'shadcn.' + n)),
}
const kitById = new Map(kit.blocks.map((b) => [b.id, b]))
const kitCoveredUi = new Set(Object.keys(KIT_FOR))
const BLOCK_OF_UI = KIT_FOR

// tier of each shadcn component, from the kit's own inventory (it covers new-york-v4/ui only)
const inventory = {}
for (const m of read(`${KIT_ROOT}/docs/shadcn-inventory.md`).matchAll(/^\| ([\w-]+)(?:\.tsx| \(docs page\)) \| (.*?) \| (.*?) \|/gm)) inventory[m[1]] = { blockCell: m[2], tier: m[3] }

// ===================================================================== docs
const components = Docs.buildPages('components')
const aiElements = Docs.buildPages('ai-elements')
const otherDocs = Docs.buildOtherDocs()
const radixOrder = (c) => c.pageOrder.radix ?? 999
components.sort((a, b) => radixOrder(a) - radixOrder(b) || a.slug.localeCompare(b.slug))
aiElements.sort((a, b) => (a.pageOrder.radix ?? 999) - (b.pageOrder.radix ?? 999))

// ===================================================================== registry
const blocks = await Reg.buildBlocks()
const baseBlocks = await Reg.buildBaseBlocks(blocks.map((b) => b.name))
const charts = await Reg.buildCharts()
const themes = await Reg.buildThemes()
const styles = await Reg.buildStyles()
const fi = await Reg.buildFontsIcons()
const site = Reg.buildSite()
const exSrc = await Reg.buildExampleSources()
const idx = await Reg.buildIndexKeys()
unparsed.push(...Reg.unparsed)
site.header = site.navItems
Docs.nav.siteHeader = site.navItems

// ===================================================================== examples and preview resolution
const exFiles = Docs.exampleFiles()
const exSet = Object.fromEntries(Object.entries(exFiles).map(([k, v]) => [k, new Set(v)]))
const baseOfStyle = (styleName) => ['radix', 'base', 'aria', 'ui-sdk'].find((b) => styleName.startsWith(b + '-')) ?? null

// Where the site renders a preview from: apps/v4/examples/<base>/<name>.tsx of the style's base (lib/registry.ts getDemoComponent), else the registry index of the style or of the base.
function resolve(pageFlavour, pv) {
  const styleName = pv.styleName ?? 'base-nova' // ComponentPreview's default
  const base = baseOfStyle(styleName)
  if (base && exSet[base]?.has(pv.name)) return { kind: 'apps-examples', base, path: `apps/v4/examples/${base}/${pv.name}.tsx`, styleName, styleNameDefaulted: pv.styleName == null }
  const s = idx.styles[styleName]?.[pv.name]
  if (s) return { kind: 'registry-style-index', base: null, path: `apps/v4/${s.files[0]}`, styleName }
  if (base && idx.bases[base]?.[pv.name]) return { kind: 'registry-base-index', base, path: `apps/v4/${idx.bases[base][pv.name].files[0]}`, styleName }
  return { kind: 'unresolved', base, path: null, styleName }
}
const examplePath = (r) => (r.kind === 'apps-examples' ? r.path : null)

// every ComponentPreview use on every docs page, to say which page shows an example
const uses = [] // { url, page, section, flavour, name, resolved, styleName }
function collectUses(pages, section) {
  for (const p of pages) for (const f of ['radix', 'base', 'aria']) {
    const page = Docs.pageOf.get(`${section}/${f}/${p.slug}.mdx`)
    if (!page) continue
    for (const pv of page.previews) uses.push({ url: page.url, page: p.slug, section, flavour: f, name: pv.name, resolved: resolve(f, pv), styleName: pv.styleName })
  }
}
collectUses(components, 'components')
collectUses(aiElements, 'ai-elements')
for (const d of otherDocs) for (const pv of d.previews) uses.push({ url: d.url, page: d.url, section: 'other-docs', flavour: null, name: pv.name, resolved: resolve(null, pv), styleName: pv.styleName })

// read every resolved example source once (imports tell which ui components a preview uses). The registry-index ones are in the sparse checkout.
const wantAll = uniq(uses.filter((u) => u.resolved.kind === 'apps-examples').map((u) => u.resolved.path))
const content = gitFiles(wantAll)
const importsUi = (text) => uniq([...(text ?? '').matchAll(/from "@\/(?:styles|registry)\/(?:bases\/)?[\w-]+\/ui\/([\w-]+)"/g)].map((m) => m[1]))
const usesOf = (r) => {
  if (r.kind === 'apps-examples') return importsUi(content.get(r.path))
  if (r.path && exists(`${ROOT}/${r.path}`)) return importsUi(read(`${ROOT}/${r.path}`))
  return []
}

// union previews of every component and AI-Element page: where each flavour renders from, and the ui it uses
for (const c of [...components, ...aiElements]) {
  c.previews = c.previews.map((pv) => {
    const sources = {}
    for (const f of pv.flavours) {
      const bf = pv.byFlavour[f]
      const r = resolve(f, { name: pv.name, styleName: bf.styleName })
      sources[f] = { styleName: bf.styleName, kind: r.kind, path: r.path, rendersFromBase: r.base, uses: usesOf(r) }
    }
    const primary = sources.radix ?? sources.base ?? sources.aria
    const usesByFlavour = Object.fromEntries(pv.flavours.map((f) => [f, sources[f].uses]))
    const differs = uniq(pv.flavours.map((f) => sources[f].uses.join(','))).length > 1
    return { ...pv, sources, uses: primary.uses, usesByFlavour, usesDifferByFlavour: differs }
  })
}

// ---- examples listing
const shownBy = new Map() // `${base}/${name}` -> [{url,page,flavour}]
const shownByNy = new Map()
for (const u of uses) {
  if (u.resolved.kind === 'apps-examples') {
    const k = `${u.resolved.base}/${u.name}`
    if (!shownBy.has(k)) shownBy.set(k, [])
    shownBy.get(k).push({ url: u.url, flavour: u.flavour, styleName: u.styleName })
  }
  if (u.styleName === 'new-york-v4' || u.resolved.kind === 'registry-style-index') {
    if (!shownByNy.has(u.name)) shownByNy.set(u.name, [])
    shownByNy.get(u.name).push({ url: u.url })
  }
}
const importsByExample = {}
const radixAll = gitFiles(exFiles.radix.map((n) => `apps/v4/examples/radix/${n}.tsx`))
for (const n of exFiles.radix) importsByExample[n] = importsUi(radixAll.get(`apps/v4/examples/radix/${n}.tsx`))
const examples = {
  note: 'The docs previews do not read registry/new-york-v4/examples. A preview name is looked up in apps/v4/examples/<base>/<name>.tsx (base from the styleName; default base-nova) and only then in the registry indexes (lib/registry.ts). apps/v4/examples is not in the sparse checkout; its file list and the radix files come from git objects at the pin.',
  appsExamples: Object.fromEntries(Object.entries(exFiles).map(([b, names]) => [b, {
    count: names.length,
    files: names.map((n) => ({
      name: n,
      path: `apps/v4/examples/${b}/${n}.tsx`,
      shownBy: shownBy.get(`${b}/${n}`) ?? [],
      ...(b === 'radix' ? { uses: importsByExample[n], inBase: exSet.base.has(n), inAria: exSet.aria.has(n) } : {}),
    })),
    unshown: names.filter((n) => !shownBy.has(`${b}/${n}`)),
  }])),
  newYorkV4: {
    dir: 'apps/v4/registry/new-york-v4/examples',
    registryEntries: exSrc.ny.length,
    files: exSrc.nyFiles.length,
    list: exSrc.ny.map((e) => ({ name: e.name, registryDependencies: e.registryDependencies, files: e.files, fileInCheckout: e.files.every((f) => exists(`${V4}/registry/new-york-v4/${f}`)), shownBy: shownByNy.get(e.name) ?? [] })),
    filesNotInRegistry: exSrc.nyFiles.filter((f) => !exSrc.ny.some((e) => e.name === f)),
    unshown: exSrc.ny.filter((e) => !shownByNy.has(e.name)).map((e) => e.name),
  },
  basesRadix: {
    dir: 'apps/v4/registry/bases/radix/examples',
    registryEntries: exSrc.radixBases.length,
    files: exSrc.radixBasesFiles.length,
    list: exSrc.radixBases.map((e) => ({ name: e.name, title: e.title, registryDependencies: e.registryDependencies, files: e.files, shownBy: [] })),
    filesNotInRegistry: exSrc.radixBasesFiles.filter((f) => !exSrc.radixBases.some((e) => e.name === f)),
    note: 'These *-example.tsx files are the "examples" link of each ui item (meta.links.examples) and the /create preview; no docs page shows them.',
  },
}
// previews that no apps/v4/examples file backs
const unresolved = uses.filter((u) => u.resolved.kind === 'unresolved')
for (const u of unresolved) note(`preview ${u.name} on ${u.url} (styleName ${u.styleName}) resolves to no file`)

// ===================================================================== blocks: shadcn names -> kit status
const kitHasUi = (u) => kitCoveredUi.has(u)
const coverage = (usedUi) => ({ kitHas: usedUi.filter(kitHasUi), kitLacks: usedUi.filter((u) => !kitHasUi(u)) })

// ===================================================================== mapping
const mapping = []
const row = (r) => mapping.push(r)
const inv = (slug) => inventory[slug] ?? null
const tierNote = (slug) => (inv(slug) ? `kit inventory tier: ${inv(slug).tier}` : 'not in the kit inventory (written from new-york-v4/ui only)')

const FIRST_IS = { have: 'built', partial: 'built in part', missing: 'not built', 'not-applicable': 'not applicable' }
// the status of a component page from its previews
const flavourNote = (pv) => (pv.onlyIn ? ` Only the ${pv.onlyIn} page has this preview.` : pv.flavours.length === 2 ? ` Shown on the ${pv.flavours.join(' and ')} pages, not on ${['radix', 'base', 'aria'].find((f) => !pv.flavours.includes(f))}.` : '')
function classifyPreview(c, section, pv) {
  const slug = c.slug
  const kitIds = KIT_FOR[slug]
  const cov = coverage(pv.uses.filter((u) => u !== slug))
  const styleNames = Object.fromEntries(pv.flavours.map((f) => [f, pv.byFlavour[f].styleName]))
  const attrs = Object.fromEntries(pv.flavours.filter((f) => Object.keys(pv.byFlavour[f].attrs).length).map((f) => [f, pv.byFlavour[f].attrs]))
  const base = { shadcn: pv.name, kind: 'preview', section, page: slug, order: pv.order, heading: pv.heading, flavours: pv.flavours, onlyIn: pv.onlyIn, styleNames, attrs, uses: pv.uses, ...cov, usesDifferByFlavour: pv.usesDifferByFlavour }
  const fn = flavourNote(pv)
  if ((section === 'components' && kitIds) || (section === 'ai-elements' && AI_KIT_FOR[slug] && PREVIEWS[pv.name])) {
    const cur = PREVIEWS[pv.name]
    if (cur) return { ...base, kitId: cur.kitId, status: cur.status, look: cur.look ?? null, settings: cur.settings ?? null, note: (cur.note ?? '') + (cur.note ? '' : '') + (pv.usesDifferByFlavour ? ' The base and aria examples import different ui from the radix one; this status was judged on the radix example.' : ''), ...(cur.status === 'have' ? { kitStatus: readmeStatus[cur.kitId]?.status ?? null } : {}) }
    let n
    if (pv.name.endsWith('-rtl')) n = 'RTL preview: core sets direction per site language (languages[].dir, adfa0969: a site compiles in one language, a page has no dir), so a site that draws the left-to-right cells cannot also hold a right-to-left one; a second frame site built in an Arabic language would draw it (not built)'
    else if (cov.kitLacks.length) n = `needs ${cov.kitLacks.join(', ')} (no kit block) beside ${kitIds.join(', ')}`
    else if (cov.kitHas.length) n = `a composition of ${[...kitIds, ...cov.kitHas.flatMap((u) => KIT_FOR[u])].join(', ')}. The kit documents nesting only for shadcn.field-layout (it holds field-text, field-separator and input) and shadcn.message (it holds an avatar and bubbles); this composition is not drawn as one piece and was not measured`
    else n = `${kitIds.join(', ')} exists, but this preview's look and settings were not matched to the block (a variation the kit's looks do not name)`
    return { ...base, kitId: kitIds[0], status: 'partial', look: null, settings: null, note: n + fn }
  }
  // no kit block for this page
  const fromKit = cov.kitHas.length ? `; parts the kit has: ${cov.kitHas.join(', ')}` : ''
  const lack = cov.kitLacks.length ? `; parts the kit lacks: ${cov.kitLacks.join(', ')}` : ''
  if (slug === 'direction') return { ...base, kitId: 'shadcn.direction', status: 'not-applicable', look: null, settings: null, note: 'Direction is a React context provider (DirectionProvider, useDirection): nothing to draw' + fn }
  // an AI Element has its own id space (as its page row has): `message` there is not the kit's message block
  return { ...base, kitId: section === 'ai-elements' ? `shadcn.ai.${slug}` : `shadcn.${slug}`, status: 'missing', look: null, settings: null, note: `no block; ${tierNote(slug)}${fromKit}${lack}` + fn }
}

for (const [section, list] of [['components', components], ['ai-elements', aiElements]]) {
  for (const c of list) {
    const pvRows = c.previews.map((pv) => classifyPreview(c, section, pv))
    c.previewRows = pvRows
    for (const r of pvRows) row(r)
    const counts = { have: 0, partial: 0, missing: 0, 'not-applicable': 0 }
    for (const r of pvRows) counts[r.status]++
    const kitIds = section === 'components' ? KIT_FOR[c.slug] : null
    let status, kitId, n
    if (section === 'ai-elements' && AI_KIT_FOR[c.slug]) {
      kitId = AI_KIT_FOR[c.slug][0]
      const first = pvRows[0]
      status = first?.status === 'have' ? 'have' : 'partial'
      n = `an AI Element is a composition: ${kitId} draws it in one piece; ${counts.have} of ${pvRows.length} previews drawn today; its first preview, ${first?.shadcn}, is ${FIRST_IS[first?.status]}`
    } else if (section === 'ai-elements') {
      kitId = `shadcn.ai.${c.slug}`
      const used = uniq(pvRows.flatMap((r) => r.uses))
      const cov = coverage(used)
      status = 'missing'
      n = `an AI Element is a composition; no block. Built from: ${used.join(', ')}. The kit has: ${cov.kitHas.join(', ') || 'none'}; it lacks: ${cov.kitLacks.join(', ') || 'none'}`
    } else if (c.slug === 'direction') { status = 'not-applicable'; kitId = 'shadcn.direction'; n = 'a React context provider; nothing to draw' }
    else if (!kitIds) { status = 'missing'; kitId = `shadcn.${c.slug}`; n = `no block; ${tierNote(c.slug)}` }
    else {
      kitId = kitIds[0]
      const first = pvRows[0]
      status = first?.status === 'have' ? 'have' : 'partial'
      n = `${kitIds.join(', ')}; ${counts.have} of ${pvRows.length} previews drawn today; its first preview, ${first?.shadcn}, is ${FIRST_IS[first?.status]}`
    }
    row({ shadcn: c.slug, kind: section === 'components' ? 'component' : 'ai-element', section, kitId, status, note: n, flavours: Object.keys(c.flavours).filter((f) => c.flavours[f]), previewCounts: counts, previewTotals: c.previewTotals, url: c.flavours.radix?.url ?? c.flavours.base?.url ?? null })
    c.status = status
    c.counts = counts
    c.kitIds = kitIds ?? null
  }
}

// previews on every other docs page (forms, changelog, dark-mode, helpers, react, utils, rtl).
// A row's kitId is the block that owns the row, never an example's name. In this order:
//  1. the exact name is an example on a component or AI Element page: copy that row (one name, one status everywhere);
//  2. else the component or AI Element page whose slug is the longest prefix of the name, at a "-" boundary: that page's block id; status is the row's own coverage;
//  3. else the row is on utils/<x>, or its name starts with <x>- for a utils page <x>: shadcn.<x> (a planned block, one per utils page);
//  4. else null, and `needs` lists the kit blocks it is made of.
// A name can be on two component pages (button-group-demo on button and button-group): the owner is the longest page slug that prefixes the name, else the first.
const ownersOf = new Map()
for (const r of mapping) if (r.kind === 'preview') ownersOf.set(r.shadcn, [...(ownersOf.get(r.shadcn) ?? []), r])
const under = (name, slug) => name === slug || name.startsWith(`${slug}-`)
const longest = (list, name) => sortBy(list.filter((p) => under(name, p.slug)), (p) => -p.slug.length)[0]
const ownerOf = (name) => {
  const all = ownersOf.get(name) ?? []
  return longest(all.map((r) => ({ slug: r.page, r })), name)?.r ?? all[0]
}
const pageBlocks = mapping.filter((r) => r.kind === 'component' || r.kind === 'ai-element').map((r) => ({ slug: r.shadcn, kitId: r.kitId }))
const utilsPages = otherDocs.map((d) => /^\/docs\/utils\/(.+)$/.exec(d.url ?? '')?.[1]).filter(Boolean).map((x) => ({ slug: x, kitId: `shadcn.${x}` }))
// the lead-in of a copy; the owner's "Shown on the ... pages" sentence is about the owner's page, so it stays behind
const copyNote = (o, name, page) => `This is the ${o.page} example ${name}, which ${page} also shows. ${(o.note ?? '').replace(/ (Shown on the [^.]*\.|Only the \w+ page has this preview\.)/g, '')}`.trim()
const otherRows = []
for (const d of otherDocs) {
  const onUtils = /^\/docs\/utils\/(.+)$/.exec(d.url ?? '')?.[1]
  for (const pv of d.previews) {
    const r = resolve(null, pv)
    const u = usesOf(r)
    const cov = coverage(u)
    const kitIds = uniq(u.filter(kitHasUi).flatMap((x) => KIT_FOR[x]))
    const status = cov.kitLacks.length === 0 && u.length ? 'partial' : 'missing'
    const n = u.length === 0
      ? `source ${r.path ?? 'not found'}: no ui import found`
      : status === 'partial'
        ? 'every ui it uses has a kit block (listed under uses); the composition is not drawn as one piece and was not measured'
        : `needs ${cov.kitLacks.join(', ')} (no kit block)${cov.kitHas.length ? `; the kit has ${cov.kitHas.join(', ')}` : ''}`
    const base = { shadcn: pv.name, kind: 'preview', section: 'other-docs', page: d.url ?? d.file, order: pv.order, heading: pv.heading, flavours: [], onlyIn: null, styleNames: { page: pv.styleName }, attrs: Object.keys(pv.attrs ?? {}).length ? { page: pv.attrs } : {}, uses: u, ...cov }
    const o = ownerOf(pv.name)
    let rr
    if (o) rr = { ...base, kitId: o.kitId, status: o.status, look: o.look ?? null, settings: o.settings ?? null, note: copyNote(o, pv.name, 'this page') }
    else {
      const own = longest(pageBlocks, pv.name)?.kitId
      const kitId = own || (onUtils ? `shadcn.${onUtils}` : longest(utilsPages, pv.name)?.kitId) || null
      // an example judged one by one (rules.mjs PREVIEWS) keeps its judgement here too: a `have`, or a `partial` with its own reason; its kitId is its own when it names one (null keeps the `needs` list)
      const cur = PREVIEWS[pv.name]
      const k = cur && cur.kitId !== undefined ? cur.kitId : kitId
      const needs = kitIds.filter((id) => id !== k)
      const st = cur?.status ?? status
      rr = { ...base, kitId: k, status: st, look: cur?.look ?? null, settings: cur?.settings ?? null, note: cur ? `${cur.note ?? ''} Rendered from ${r.kind === 'unresolved' ? 'no file' : r.path} (styleName ${pv.styleName}).`.trim() : n + `. Rendered from ${r.kind === 'unresolved' ? 'no file' : r.path} (styleName ${pv.styleName}).`, ...(k === null || (st === 'partial' && needs.length) ? { needs } : {}) }
    }
    row(rr)
    otherRows.push(rr)
  }
}
// a changelog copy of an example of a utils page follows the utils page's row (rule 1 again)
for (const r of otherRows) {
  if (r.kitId !== null && !/^\/docs\/utils\//.test(r.page ?? '')) {
    const o = otherRows.find((x) => x !== r && x.shadcn === r.shadcn && /^\/docs\/utils\//.test(x.page ?? ''))
    if (o) Object.assign(r, { kitId: o.kitId, status: o.status, look: o.look, settings: o.settings, note: copyNote({ ...o, page: o.page.replace('/docs/', '') }, r.shadcn, 'this page') })
  }
}
// One example name has one status and one kitId on every page it is on: a component page that shows another page's example (card-rtl on direction) copies the owner too.
for (const r of mapping) {
  if (r.kind !== 'preview' || r.section === 'other-docs') continue
  const o = ownerOf(r.shadcn)
  if (o === r || (o.status === r.status && o.kitId === r.kitId)) continue
  Object.assign(r, { kitId: o.kitId, status: o.status, look: o.look ?? null, settings: o.settings ?? null, note: copyNote(o, r.shadcn, `the ${r.page} page`) })
}
// kit-only ui files: components in new-york-v4/ui with no docs page (the `form` ui file)
const docsSlugs = new Set(components.map((c) => c.slug))
const uiOnly = ls(`${V4}/registry/new-york-v4/ui`).filter((f) => f.endsWith('.tsx')).map((f) => f.replace('.tsx', '')).filter((n) => !docsSlugs.has(n))

// ---- blocks
for (const b of blocks) {
  const cov = coverage(b.usesUi)
  b.kitHas = cov.kitHas
  b.kitLacks = cov.kitLacks
  // a screen the kit registers under its own name (shadcn.login-01) is `have`: its look is `default`, its settings are the block's
  const own = kitById.get(`shadcn.${b.name}`)
  row({ shadcn: b.name, kind: 'block', kitId: own ? own.id : `shadcn.block.${b.name}`, status: own ? 'have' : 'missing', look: own ? 'default' : null, settings: own ? own.settings.map((x) => x.key).join(', ') : null, note: `a page block of ${b.fileCount} file(s), categories ${b.categories.join('/')}; uses ${b.usesUi.join(', ')}. The kit has: ${cov.kitHas.join(', ') || 'none'}; it lacks: ${cov.kitLacks.join(', ') || 'none'}${b.usesPackages.length ? `; packages: ${b.usesPackages.join(', ')}` : ''}` })
}
for (const b of baseBlocks) row({ shadcn: `${b.name} (${b.base} base)`, kind: 'block', kitId: `shadcn.block.${b.name}`, status: 'not-applicable', look: null, settings: null, note: 'an internal preview block of the bases registry that the /create page draws; not a gallery block of /blocks' })
// ---- charts
for (const c of charts) {
  const built = CHART_BUILT[c.name]
  if (built) { row({ shadcn: c.name, kind: 'chart', kitId: `shadcn.${c.name}`, status: built.status, look: 'default', settings: 'title, description, data (label,value per line), table', note: `${c.category} chart, one block of its own name; ${built.note ?? 'drawn at any card width, drawn in on load, hover tooltip up to 30 points'}`, ...(built.status === 'have' ? { kitStatus: readmeStatus[`shadcn.${c.name}`]?.status ?? null } : {}) }); continue }
  row({ shadcn: c.name, kind: 'chart', kitId: `shadcn.${c.name}`, status: 'missing', look: null, settings: null, note: `${c.category} chart; needs chart (recharts: an island in the kit's plan) and ${c.usesUi.filter((u) => u !== 'chart').join(', ') || 'no other ui'}; the kit has no chart` })
}
// ---- themes
// The 24 themes are Looks (packages/shadcn/src/looks.ts, values checked against shadcn's themes.ts by __tests__/themes.spec.ts and the gate: __browser__/exact-theme.<name>.spec.ts).
// A Look sets the 32 palette colours: the 18 variables, tinted, and themes.ts's chart (5) and sidebar (8) variables (the opacity modifiers are `{ style, alpha }` refs, which freed the slots). So a theme that is a Look is `have`.
const kitLookNames = new Set(kit.looks.map((l) => l.id.replace('shadcn-', '')))
for (const t of themes.baseColors) {
  const have = kitLookNames.has(t.name)
  row({ shadcn: t.name, kind: 'theme', themeKind: 'base-colour', kitId: `shadcn-${t.name}`, status: have ? 'have' : 'missing', look: have ? `shadcn-${t.name}` : null, settings: null, note: have ? `the Look sets the 32 palette colours (the 18 variables, tinted, chart-1..5 and the 8 sidebar colours) from this base colour, light and dark` : 'no Look' })
}
for (const t of themes.colorThemes) {
  const have = kitLookNames.has(t.name)
  row({ shadcn: t.name, kind: 'theme', themeKind: 'colour-theme', kitId: `shadcn-${t.name}`, status: have ? 'have' : 'missing', look: have ? `shadcn-${t.name}` : null, settings: null, note: have ? `a colour theme: the Look is the neutral base with the theme's primary, secondary and their foregrounds over it (${t.setsLight.length} variables in light, ${t.setsDark.length} in dark in themes.ts), all 32 palette colours set, the chart and sidebar colours included` : `a colour theme: sets ${t.setsLight.length} variables in light and ${t.setsDark.length} in dark (primary, secondary, chart-1..5, sidebar-primary) over a base colour; no Look` })
}
// ---- the Colors page: the Tailwind palettes of shadcn's /colors. The kit has no block for them; the docs site's Colors page draws the swatches from scripts/parity/tailwind-colors.json.
for (const name of themes.legacyColorScales) row({ shadcn: name, kind: 'palette', kitId: null, status: 'not-applicable', look: null, settings: null, note: 'a Tailwind palette on shadcn\'s /colors page (11 steps, 50 to 950, each with hex, rgb, hsl and oklch): no kit block draws it; the docs site\'s Colors page does, from scripts/parity/tailwind-colors.json' })
// ---- styles
for (const s of styles.styles) row({ shadcn: s.name, kind: 'style', kitId: `shadcn.style.${s.name}`, status: 'missing', look: null, settings: null, note: `css in ${s.css} (${s.cssBytes} bytes); the kit draws the new-york-v4 style, none of the eight` })
for (const f of fi.fonts) row({ shadcn: f.name, kind: 'font', kitId: `shadcn.font.${f.name}`, status: 'missing', look: null, settings: null, note: `${f.title} (${f.type}); the kit's Looks use sys:sans for both fonts` })
for (const i of fi.icons) row({ shadcn: i.name, kind: 'icon-library', kitId: `shadcn.icons.${i.name}`, status: i.name === 'lucide' ? 'partial' : 'missing', look: null, settings: null, note: i.name === 'lucide' ? 'core has its own icon table of 51 names (lucide-shaped); many lucide icons the previews use are not in it' : `${i.title}: not offered` })

// ===================================================================== kitOnly
const mappedKitIds = new Set(mapping.filter((r) => r.status === 'have' || r.status === 'partial').map((r) => r.kitId))
const kitOnly = KIT_ONLY.map((k) => ({ ...k }))
// every kit block that no component page, preview or block mapped to as its own kitId
const pageKitIds = new Set(Object.values(KIT_FOR).flat())
const blocksWithoutPage = kit.blocks.filter((b) => !Object.entries(KIT_FOR).some(([slug, ids]) => ids[0] === b.id)).map((b) => b.id)
const kitOnlyBlocks = blocksWithoutPage

// ===================================================================== AI Elements: where each one's source lives
const hostOf = (u) => { try { return new URL(u).host } catch { return null } }
const helperPkg = (() => {
  const pj = JSON.parse(gitFiles(['packages/helpers/package.json']).get('packages/helpers/package.json') ?? 'null')
  return pj ? { name: pj.name, version: pj.version, sourceInRepository: 'packages/helpers/src', docsPage: '/docs/helpers/ai-sdk' } : null
})()
for (const c of aiElements) {
  const per = {}
  for (const b of ['radix', 'base', 'aria']) {
    const page = Docs.pageOf.get(`ai-elements/${b}/${c.slug}.mdx`)
    if (!page) continue
    const inst = /\n## Installation([\s\S]*?)(?=\n## )/.exec(page.body)?.[1] ?? ''
    const adds = [...inst.matchAll(/```(?:bash|sh)[^\n]*\n([\s\S]*?)```/g)].flatMap((m) => [...m[1].matchAll(/npx shadcn@latest add ([^\n]+)/g)].map((x) => x[1].trim().split(/\s+/)))
    const cli = adds[0] ?? []
    const manual = adds.slice(1).flat()
    const sourceTags = page.sources.map((x) => x.name).filter(Boolean)
    const need = uniq([...cli, ...manual, ...sourceTags])
    const inRepo = need.filter((n) => exists(`${V4}/registry/bases/${b}/ui/${n}.tsx`))
    const imports = uniq([...page.body.matchAll(/^import[^;\n]*? from "([^"]+)"/gm)].map((m) => m[1]).filter((m) => !m.startsWith('@/') && !/^(react|lucide-react)$/.test(m))).sort()
    const urls = uniq([...page.body.matchAll(/https?:\/\/[^\s)"'`]+/g)].map((m) => hostOf(m[0])).filter((h) => h && h !== 'ui.shadcn.com')).sort()
    per[b] = {
      page: page.file,
      cliAdd: cli,
      manualDependencies: manual,
      componentSourceTags: page.sources,
      uiFilesInRepository: inRepo.map((n) => `apps/v4/registry/bases/${b}/ui/${n}.tsx`),
      namedByTheDocsButNotInRepository: need.filter((n) => !inRepo.includes(n)),
      usesCreateChatHelper: /createChat/.test(page.body),
      externalImports: imports,
      externalHosts: urls,
    }
  }
  const demos = uniq(c.previews.flatMap((pv) => Object.values(pv.sources).map((x) => x.path).filter(Boolean)))
  c.source = {
    kind: 'composition',
    statement: 'content/docs/ai-elements/index.mdx: "Each one is a composition of shadcn/ui components that you copy into your project. There is no package to install."',
    where: 'There is no file of its own for the AI Element. The docs page installs ui components (cliAdd) and the preview is an example file that composes them (demoFiles).',
    demoFiles: demos,
    perFlavour: per,
    helperPackage: Object.values(per).some((x) => x.usesCreateChatHelper) ? helperPkg : null,
    notInThisRepository: uniq(Object.values(per).flatMap((x) => x.namedByTheDocsButNotInRepository)),
    previousVersion: 'The docs name AI SDK Elements (https://elements.ai-sdk.dev) as the earlier package this replaces; its source is not in this repository.',
  }
}

// ===================================================================== styleName over all docs: the check against a plain grep
const sn = Docs.styleNameStats()
const grepRaw = execFileSync('grep', ['-rhoE', 'styleName="[^"]*"', `${V4}/content/docs`], { encoding: 'utf8', maxBuffer: 1 << 26 })
const grepTotals = {}
for (const line of grepRaw.split('\n').filter(Boolean)) { const k = /styleName="([^"]*)"/.exec(line)[1]; grepTotals[k] = (grepTotals[k] ?? 0) + 1 }
const leadFigures = { 'base-nova': 503, 'radix-nova': 469, 'aria-nova': 468, 'base-rhea': 170, 'radix-rhea': 145, 'aria-rhea': 142, 'new-york-v4': 66 }
const sourceNoStyle = sn.total.all['(none)'] ?? 0
const styleNameCheck = Object.keys({ ...grepTotals, ...leadFigures, ...sn.total.all }).filter((k) => k !== '(none)').sort().map((k) => ({
  styleName: k,
  previewTags: sn.total.preview[k] ?? 0,
  sourceTags: sn.total.source[k] ?? 0,
  mapTotal: sn.total.all[k] ?? 0,
  grep: grepTotals[k] ?? 0,
  lead: leadFigures[k] ?? null,
  agrees: (sn.total.all[k] ?? 0) === (grepTotals[k] ?? 0) && (leadFigures[k] ?? null) === (grepTotals[k] ?? 0),
}))
for (const r of styleNameCheck) if (!r.agrees) throw new Error(`styleName total for ${r.styleName}: map ${r.mapTotal}, grep ${r.grep}, lead ${r.lead}`)
const previewTagsTotal = Object.values(sn.total.preview).reduce((a, b) => a + b, 0)
const sourceTagsTotal = Object.values(sn.total.source).reduce((a, b) => a + b, 0)
const grepPreviewTags = Number(execFileSync('sh', ['-c', `grep -rhoE '<ComponentPreview' '${V4}/content/docs' | wc -l`], { encoding: 'utf8' }).trim())
if (grepPreviewTags !== previewTagsTotal) throw new Error(`ComponentPreview tags: map ${previewTagsTotal}, grep ${grepPreviewTags}`)
// every ComponentPreview of the map is a row or part of a union entry: check the rows cover all tags
const rowPreviewTags = components.reduce((s, c) => s + ['radix', 'base', 'aria'].reduce((t, f) => t + (c.flavours[f]?.previewCount ?? 0), 0), 0) + aiElements.reduce((s, c) => s + ['radix', 'base', 'aria'].reduce((t, f) => t + (c.flavours[f]?.previewCount ?? 0), 0), 0) + otherDocs.reduce((s, d) => s + d.previews.length, 0)
if (rowPreviewTags !== previewTagsTotal) throw new Error(`preview tags on component, ai-element and other pages ${rowPreviewTags} differ from all tags ${previewTagsTotal}`)

// per page: the set of styleNames; the pages grouped by that set
const sigOf = (p) => Object.keys({ ...p.styleNames.preview, ...p.styleNames.source }).filter((k) => k !== '(none)').sort().join(' + ')
const pageStyleNames = sn.pages.map((p) => ({ file: p.file, url: p.url, previewTags: p.previewTags, sourceTags: p.sourceTags, styleNames: p.styleNames, signature: sigOf(p) }))
const bySig = {}
for (const p of pageStyleNames) { (bySig[p.signature] ??= []).push(p) }
const compactPage = (p) => p.file.replace('apps/v4/content/docs/', '').replace('.mdx', '').replace(/^(components|ai-elements)\/(radix|base|aria)\/(.+)$/, '$1/$3 [$2]')
const styleNameGroups = Object.entries(bySig).sort((a, b) => b[1].length - a[1].length).map(([sig, ps]) => ({ signature: sig, pages: ps.length, previewTags: ps.reduce((a, p) => a + p.previewTags, 0), sourceTags: ps.reduce((a, p) => a + p.sourceTags, 0), list: ps.map(compactPage) }))
const hasNova = (sig) => /nova/.test(sig), hasRhea = (sig) => /rhea/.test(sig)
const rheaOnly = pageStyleNames.filter((p) => hasRhea(p.signature) && !hasNova(p.signature) && !/new-york/.test(p.signature))
const mixedNovaRhea = pageStyleNames.filter((p) => hasRhea(p.signature) && hasNova(p.signature))
const styleNames = {
  note: 'ComponentPreview and ComponentSource both carry styleName; a plain grep of styleName="..." counts both. The totals below are over every mdx file in apps/v4/content/docs. 12 ComponentSource tags carry no styleName.',
  check: styleNameCheck,
  componentPreviewTags: previewTagsTotal,
  componentSourceTags: sourceTagsTotal,
  componentSourceWithoutStyleName: sourceNoStyle,
  grepComponentPreviewTags: grepPreviewTags,
  pagesWithAnyStyleName: sn.pages.length,
  tagsWithNestedBraces: sn.tagsWithNestedBraces,
  groupsBySet: styleNameGroups,
  rheaOnlyPages: rheaOnly.map(compactPage.bind(null)).length,
  rheaPagesAlsoUsingNova: mixedNovaRhea.map((p) => ({ page: compactPage(p), styleNames: p.styleNames })),
  rheaOnlyPageList: rheaOnly.map(compactPage),
  pages: pageStyleNames,
}

// ===================================================================== the gallery
const gallery = await buildGallery({ nyBlocks: blocks, nyCharts: charts, themes, styles, fontsIcons: fi, site, bases: styles.bases })
unparsed.push(...galleryUnparsed)

// ===================================================================== counts
const counts = { sources: {}, mapping: { byKind: {}, byStatus: {}, byKindStatus: {} } }
counts.sources = {
  componentPages: components.length,
  componentPagesPerFlavour: Object.fromEntries(['radix', 'base', 'aria'].map((f) => [f, components.filter((c) => c.flavours[f]).length])),
  aiElementPages: aiElements.length,
  previewsRadixComponentPages: components.reduce((s, c) => s + (c.flavours.radix?.previewCount ?? 0), 0),
  previewsUnionComponentPages: components.reduce((s, c) => s + c.previews.length, 0),
  previewsOnlyInOneFlavour: components.reduce((s, c) => s + c.previewTotals.onlyInOne, 0),
  previewsInAllThreeFlavours: components.reduce((s, c) => s + c.previewTotals.inAllThree, 0),
  previewsAiElementsUnion: aiElements.reduce((s, c) => s + c.previews.length, 0),
  previewsOtherDocsPages: otherDocs.reduce((s, d) => s + d.previews.length, 0),
  componentPreviewTagsAllDocs: previewTagsTotal,
  componentSourceTagsAllDocs: sourceTagsTotal,
  previewsBaseComponentPages: components.reduce((s, c) => s + (c.flavours.base?.previewCount ?? 0), 0),
  previewsAriaComponentPages: components.reduce((s, c) => s + (c.flavours.aria?.previewCount ?? 0), 0),
  previewsRadixAiElementPages: aiElements.reduce((s, c) => s + (c.flavours.radix?.previewCount ?? 0), 0),
  uniquePreviewNamesAll: uniq([...components, ...aiElements].flatMap((c) => c.previews.map((p) => p.name)).concat(otherDocs.flatMap((d) => d.previews.map((p) => p.name)))).length,
  pageBlocks: blocks.length,
  baseOnlyBlocks: baseBlocks.length,
  charts: charts.length,
  chartsByCategory: Object.fromEntries(uniq(charts.map((c) => c.category)).map((k) => [k, charts.filter((c) => c.category === k).length])),
  themes: themes.baseColors.length + themes.colorThemes.length,
  baseColours: themes.baseColors.length,
  colourThemes: themes.colorThemes.length,
  styles: styles.styles.length,
  bases: styles.bases.length,
  fonts: fi.fonts.length,
  iconLibraries: fi.icons.length,
  otherDocsPages: otherDocs.filter((d) => !d.partial).length,
  otherDocsPartials: otherDocs.filter((d) => d.partial).length,
  examples: { appsRadix: exFiles.radix.length, appsBase: exFiles.base.length, appsAria: exFiles.aria.length, appsUiSdk: exFiles['ui-sdk'].length, newYorkV4Files: exSrc.nyFiles.length, newYorkV4Registry: exSrc.ny.length, basesRadixFiles: exSrc.radixBasesFiles.length },
  kitBlocks: kit.blockCount,
  kitLooks: kit.looks.length,
}
for (const r of mapping) {
  counts.mapping.byKind[r.kind] = (counts.mapping.byKind[r.kind] ?? 0) + 1
  counts.mapping.byStatus[r.status] = (counts.mapping.byStatus[r.status] ?? 0) + 1
  const k = counts.mapping.byKindStatus
  k[r.kind] ??= {}
  k[r.kind][r.status] = (k[r.kind][r.status] ?? 0) + 1
}
counts.mapping.total = mapping.length

// ===================================================================== check against the brief
const brief = { componentPages: 67, aiElementPages: 21, pageBlocks: 27, charts: 70, previewsRadixComponentPages: 501, styles: 8 }
const figures = [
  ['component pages', brief.componentPages, counts.sources.componentPages],
  ['ai-elements pages', brief.aiElementPages, counts.sources.aiElementPages],
  ['page blocks', brief.pageBlocks, counts.sources.pageBlocks],
  ['charts', brief.charts, counts.sources.charts],
  ['preview uses on the radix component pages', brief.previewsRadixComponentPages, counts.sources.previewsRadixComponentPages],
  ['preview uses in the union of the three flavours (new: the brief counted radix only)', null, counts.sources.previewsUnionComponentPages],
  ['styles', brief.styles, counts.sources.styles],
]
const briefCheck = figures.map(([what, expected, got]) => ({ what, brief: expected, script: got, agrees: expected === null ? null : expected === got }))

// ===================================================================== write json
const out = {
  source: { repo: 'shadcn-ui/ui', commit: gitHead(), checkout: ROOT, note: 'docs: apps/v4/content/docs; registry: apps/v4/registry; previews: apps/v4/examples (read from git objects, outside the sparse checkout)', sidebarRule: 'apps/v4/components/docs-sidebar.tsx: top "Sections" links, then every meta.json group except installation, dark-mode, changelog and rtl; "..." in a meta.json pages list = the pages not named, alphabetical by file name; a "[Text](/url)" entry is a link page; "!name" is excluded' },
  generated: 'by build-map.mjs; do not edit by hand',
  briefCheck,
  nav: Docs.nav,
  components: components.map(({ previewRows, kitIds, status, counts: c2, ...c }) => ({ ...c, kitBlocks: kitIds ?? null, status, previewCounts: c2 })),
  aiElements: aiElements.map(({ previewRows, kitIds, status, counts: c2, ...c }) => ({ ...c, status, previewCounts: c2 })),
  styleNames,
  gallery,
  examples,
  blocks: { pageBlocks: blocks, baseOnlyBlocks: baseBlocks, siteFeaturedBlocks: site.featuredBlocks, categories: uniq(blocks.flatMap((b) => b.categories)) },
  charts: { count: charts.length, byCategory: counts.sources.chartsByCategory, chartTypePages: site.chartTypes, items: charts },
  themes,
  styles: { ...styles, siteDefaults: { docsPreviewStyleName: 'see styleNames: every ComponentPreview names its style; no tag omits it. ComponentPreview itself defaults to base-nova when the attribute is absent.', createDefaultConfig: styles.defaultConfig, docsDefaultBase: 'base (getCurrentBase falls back to "base")' } },
  fonts: fi.fonts,
  icons: { libraries: fi.icons, files: fi.iconFiles },
  site,
  otherDocs: otherDocs.map(({ previews, ...d }) => ({ ...d, previewCount: previews.length, previews: previews.map((p) => ({ name: p.name, styleName: p.styleName, attrs: p.attrs, heading: p.heading })) })),
  uiFilesWithoutDocsPage: uiOnly,
  kit,
  mapping,
  kitOnly: { entries: kitOnly, blocksWithoutShadcnPageOfTheirOwn: kitOnlyBlocks, uiFileWithoutPage: 'form (new-york-v4/ui/form.tsx; the three components/*/meta.json list "form" but no form.mdx exists)' },
  counts,
  unparsed,
}
if (FULL_OUT) { fs.mkdirSync(FULL_OUT, { recursive: true }); fs.writeFileSync(path.join(FULL_OUT, 'shadcn-map.json'), JSON.stringify(out, null, 2) + '\n') }
writeNames()

// ===================================================================== write md
const L = []
const w = (s = '') => L.push(s)
const table = (head, rows) => { w('| ' + head.join(' | ') + ' |'); w('| ' + head.map(() => '---').join(' | ') + ' |'); for (const r of rows) w('| ' + r.map((x) => String(x ?? '').replace(/\|/g, '\\|')).join(' | ') + ' |'); w() }
const st = (r, s) => r.filter((x) => x.status === s).length

w('# shadcn site map against the Culm kit')
w()
w(`Source: shadcn-ui/ui at \`${out.source.commit}\` (the kit's pin). Kit: \`@culmjs/ui-shadcn\`, ${kit.blockCount} blocks, ${kit.looks.length} Looks. Generated by \`node build-map.mjs\`; the data is in \`shadcn-map.json\`.`)
w()
w('Read this first: the kit draws the **new-york-v4** style (`registry/new-york-v4/ui`), which the site keeps as a legacy style. The docs previews render in seven styleNames (counts in the styleName section): the nova and rhea styles of each base, plus new-york-v4 on 66 previews. The site\'s own default for /create is base `base`, style `rhea`. Nova and rhea differ from new-york-v4 in pixels (the nova button is h-8, 32 px; the kit button is h-9, 36 px). So `have` below means: the kit has a block, look and settings that draw this composition. It does not mean the pixels match any docs preview. The eight styles are a separate gap. Previews are keyed on the union of the three flavours (radix, base, aria): a preview that only one flavour shows still has its own row.')
w()
w('Status words: `have` = the kit draws it today (look and settings named). `partial` = the block exists, the composition does not come out (what is missing is written). `missing` = no block. `not-applicable` = nothing to draw (reason given). Where I was unsure the row is `partial` or `missing` with the doubt in the note. A `have` for a form control carries the block\'s own gap list from the kit README (`kitStatus` in the JSON).')
w()
w('## Counts')
w()
w('Source counts (what shadcn holds):')
w()
table(['What', 'Count'], [
  ['Component pages (one per component, three flavours radix, base, aria)', counts.sources.componentPages],
  ['  pages per flavour (radix / base / aria)', `${counts.sources.componentPagesPerFlavour.radix} / ${counts.sources.componentPagesPerFlavour.base} / ${counts.sources.componentPagesPerFlavour.aria}`],
  ['AI Elements pages', counts.sources.aiElementPages],
  ['ComponentPreview uses in the union of the three flavours (component pages)', `${counts.sources.previewsUnionComponentPages} (in all three ${counts.sources.previewsInAllThreeFlavours}, in one flavour only ${counts.sources.previewsOnlyInOneFlavour})`],
  ['ComponentPreview tags in all of content/docs (component, AI Element and other pages) / ComponentSource tags', `${counts.sources.componentPreviewTagsAllDocs} / ${counts.sources.componentSourceTagsAllDocs}`],
  ['ComponentPreview uses on the other docs pages (forms, changelog, helpers, react, utils, rtl, dark-mode)', counts.sources.previewsOtherDocsPages],
  ['ComponentPreview uses, radix component pages / base / aria', `${counts.sources.previewsRadixComponentPages} / ${counts.sources.previewsBaseComponentPages} / ${counts.sources.previewsAriaComponentPages}`],
  ['ComponentPreview uses, radix AI Elements pages', counts.sources.previewsRadixAiElementPages],
  ['Page blocks (new-york-v4)', counts.sources.pageBlocks],
  ['Charts', `${counts.sources.charts} (${Object.entries(counts.sources.chartsByCategory).map(([k, v]) => `${k} ${v}`).join(', ')})`],
  ['Themes (base colours + colour themes)', `${counts.sources.themes} (${counts.sources.baseColours} + ${counts.sources.colourThemes})`],
  ['Styles', counts.sources.styles],
  ['Bases (registry/bases.ts)', `${counts.sources.bases} (${styles.bases.map((b) => b.name).join(', ')})`],
  ['Fonts / icon libraries', `${counts.sources.fonts} / ${counts.sources.iconLibraries}`],
  ['Other docs pages (not component or AI-Element) / partials', `${counts.sources.otherDocsPages} / ${counts.sources.otherDocsPartials}`],
  ['Examples: apps/v4/examples radix / base / aria / ui-sdk', `${counts.sources.examples.appsRadix} / ${counts.sources.examples.appsBase} / ${counts.sources.examples.appsAria} / ${counts.sources.examples.appsUiSdk}`],
  ['Examples: registry/new-york-v4/examples files (registry entries)', `${counts.sources.examples.newYorkV4Files} (${counts.sources.examples.newYorkV4Registry})`],
  ['Examples: registry/bases/radix/examples files', counts.sources.examples.basesRadixFiles],
])
w('Figures in the brief against the script:')
w()
table(['Figure', 'Brief', 'Script', 'Agrees'], briefCheck.map((b) => [b.what, b.brief ?? 'not in the brief', b.script, b.agrees === null ? '-' : b.agrees ? 'yes' : 'NO']))
w('Mapping rows by kind and status:')
w()
const kinds = Object.keys(counts.mapping.byKindStatus)
table(['Kind', 'Rows', 'have', 'partial', 'missing', 'not-applicable'], [...kinds.map((k) => { const x = counts.mapping.byKindStatus[k]; return [k, counts.mapping.byKind[k], x.have ?? 0, x.partial ?? 0, x.missing ?? 0, x['not-applicable'] ?? 0] }), ['**all**', counts.mapping.total, counts.mapping.byStatus.have ?? 0, counts.mapping.byStatus.partial ?? 0, counts.mapping.byStatus.missing ?? 0, counts.mapping.byStatus['not-applicable'] ?? 0]])

w('## styleName: the check against a plain grep')
w()
w('Acceptance check, run by the script (it stops with an error when a figure differs). A plain `grep -rhoE \'styleName="[^"]*"\'` over `apps/v4/content/docs` counts two tags: `ComponentPreview` and `ComponentSource` (the "Manual" install tab). The map totals below add both. All seven figures agree with the grep and with the lead\'s figures. Nothing was wrong.')
w()
table(['styleName', 'ComponentPreview', 'ComponentSource', 'Map total', 'grep', 'Lead figure', 'Agrees'], styleNames.check.map((r) => [r.styleName, r.previewTags, r.sourceTags, r.mapTotal, r.grep, r.lead, r.agrees ? 'yes' : 'NO']))
w(`Tags: ${styleNames.componentPreviewTags} ComponentPreview (a plain grep of "<ComponentPreview" also finds ${styleNames.grepComponentPreviewTags}) and ${styleNames.componentSourceTags} ComponentSource, of which ${styleNames.componentSourceWithoutStyleName} have no styleName (the grep cannot see them). Every ComponentPreview names its style; none relies on the default base-nova. ${styleNames.pagesWithAnyStyleName} mdx files carry at least one. No tag has nested braces that the attribute reader could miss (${styleNames.tagsWithNestedBraces.length} found).`)
w()
w('Where rhea sits. The pages grouped by the set of styleNames they use:')
w()
table(['Set of styleNames on the page', 'Pages', 'ComponentPreview', 'ComponentSource'], styleNames.groupsBySet.map((g) => [g.signature, g.pages, g.previewTags, g.sourceTags]))
let rheaGroupsEarly
const rheaNames = Object.keys(rheaGroupsEarly = (() => { const g = {}; for (const x of styleNames.rheaOnlyPageList) { const m = /^(.+?) \[(\w+)\]$/.exec(x); (g[m ? m[1] : x] ??= []).push(m ? m[2] : '') } return g })())
const aiPagesN = rheaNames.filter((k) => k.startsWith('ai-elements/')).length
const otherRhea = rheaNames.filter((k) => !k.startsWith('ai-elements/'))
w(`Rhea clusters on pages; it rarely sits beside nova on one page. ${styleNames.rheaOnlyPages} files use rhea only: ${aiPagesN} AI Elements pages (in each of radix, base, aria) and, besides them: ${otherRhea.join(', ')}. Only ${styleNames.rheaPagesAlsoUsingNova.length} files mix rhea and nova: ${styleNames.rheaPagesAlsoUsingNova.map((x) => x.page).join(', ')}; on each of those, one preview is nova among the rhea ones (the code-block pages also hold a nova preview among 24 rhea ones). Nova covers every other component page. Note \`components/drawer\` is rhea on the base page only (radix and aria drawer are nova). new-york-v4 sits on ${styleNameGroups.find((g) => g.signature === 'new-york-v4')?.pages ?? 0} pages (forms, changelog, dark-mode) and never beside another style.`)
w()
w('Pages that use rhea only (page [flavour]):')
w()
const rheaGroups = {}
for (const x of styleNames.rheaOnlyPageList) { const m = /^(.+?) \[(\w+)\]$/.exec(x); const key = m ? m[1] : x; (rheaGroups[key] ??= []).push(m ? m[2] : ''); }
w(Object.entries(rheaGroups).map(([k, f]) => `${k}${f[0] ? ` (${f.join(', ')})` : ''}`).join('; ') + '.')
w()
w('Pages that mix rhea and nova:')
w()
table(['Page', 'ComponentPreview styleNames', 'ComponentSource styleNames'], styleNames.rheaPagesAlsoUsingNova.map((x) => [x.page, JSON.stringify(x.styleNames.preview), JSON.stringify(x.styleNames.source)]))
w('Every page and its styleNames are in the JSON (`styleNames.pages`).')
w()

w('## Sidebar, as the site draws it')
w()
w('The "Sections" group at the top: ' + Docs.nav.topSections.links.map((l) => `${l.name} (${l.href})`).join(', ') + '. Site header: ' + site.navItems.map((n) => `${n.label} (${n.href})`).join(', ') + '.')
w()
w('Then these groups, in order. The Components and AI Elements groups show the pages of the current base; the default base is `base` (Base UI). Rule for `...`: only `components/meta.json` uses it; it means every page not named (here the index and the three base folders, alphabetical).')
w()
table(['Group', 'Pages', 'In the sidebar'], Docs.nav.groups.map((g) => [g.title, g.pages.length, g.hiddenInSidebar ? 'no (excluded section; reached by link)' : 'yes']))

w('## Components (page by page)')
w()
w('One row per component page. Previews are the union of the radix, base and aria pages (radix order first, then what only base or aria show). `r/b/a` is the count each flavour page has. The three flavours can differ; every preview that is not on all three pages is listed here.')
w()
table(['Page', 'Kit block', 'Status', 'Union', 'r/b/a', 'have', 'partial', 'missing', 'n/a'], components.map((c) => [c.slug, (c.kitIds ?? []).join(', ') || '-', c.status, c.previews.length, `${c.previewTotals.radix ?? '-'}/${c.previewTotals.base ?? '-'}/${c.previewTotals.aria ?? '-'}`, c.counts.have, c.counts.partial, c.counts.missing, c.counts['not-applicable']]))
const sum = (l, k) => l.reduce((s, c) => s + c.counts[k], 0)
w(`Totals: ${components.length} pages, ${sum(components, 'have') + sum(components, 'partial') + sum(components, 'missing') + sum(components, 'not-applicable')} previews in the union (radix alone has ${counts.sources.previewsRadixComponentPages}): have ${sum(components, 'have')}, partial ${sum(components, 'partial')}, missing ${sum(components, 'missing')}, not-applicable ${sum(components, 'not-applicable')}.`)
w()
w('Previews that are not on all three flavour pages (the styleName is as written on each tag):')
w()
table(['Page', 'Preview', 'Shown by', 'styleName per flavour', 'Other tag attributes', 'Status'], components.flatMap((c) => c.previewRows.filter((r) => r.flavours.length < 3).map((r) => [c.slug, r.shadcn, r.flavours.join(', '), Object.entries(r.styleNames).map(([f, v]) => `${f}: ${v}`).join('; '), Object.entries(r.attrs).map(([f, a]) => `${f}: ${JSON.stringify(a)}`).join('; ') || '-', r.status])))
const styleKind = (sn) => (sn ?? '').split('-').slice(1).join('-') || sn
const differing = components.flatMap((c) => c.previewRows.filter((r) => r.flavours.length > 1 && uniq(Object.values(r.styleNames).map(styleKind)).length > 1).map((r) => [c.slug, r.shadcn, Object.entries(r.styleNames).map(([f, v]) => `${f}: ${v}`).join('; ')]))
w('Previews whose style differs between flavours (one flavour uses nova where another uses rhea):')
w()
table(['Page', 'Preview', 'styleName per flavour'], differing)
const otherBase = [...components, ...aiElements].flatMap((c) => c.previewRows.flatMap((r) => r.flavours.filter((f) => !(r.styleNames[f] ?? '').startsWith(f + '-')).map((f) => [c.slug, r.shadcn, `${f} page renders ${r.styleNames[f]}`])))
w('Previews where a flavour page renders the example of another base (the styleName prefix is not the flavour):')
w()
table(['Page', 'Preview', 'What'], otherBase)
const attrRows = components.flatMap((c) => c.previewRows.filter((r) => Object.keys(r.attrs).length).map((r) => [c.slug, r.shadcn, Object.entries(r.attrs).map(([f, a]) => `${f}: ${JSON.stringify(a)}`).join('; ')]))
w(`Tag attributes besides name and styleName (previewClassName, direction, className ...): ${attrRows.length} previews carry some; they are in the JSON as \`attrs\` per flavour.`)
w()
w('## AI Elements (page by page)')
w()
w('Previews are the union of the three flavour pages. Every AI Element preview is rhea (see the styleName section). Where each one\'s source lives: the docs say AI Elements are compositions you copy, with no package. So the "source" is the ui files the page installs plus the demo example file; nothing else. Paths are in the pinned tree.')
w()
table(['Page', 'Previews', 'have', 'partial', 'missing', 'Built from', 'Installs (cli)', 'Demo file (radix)'], aiElements.map((c) => [c.slug, c.previews.length, c.counts.have, c.counts.partial, c.counts.missing, uniq(c.previewRows.flatMap((r) => r.uses)).join(', '), (c.source.perFlavour.radix?.cliAdd ?? []).join(' '), uniq(c.previews.map((p) => p.sources.radix?.path).filter(Boolean)).join(', ')]))
w('Source of the ui files each AI Element installs (radix page; base and aria are the same names under bases/base/ui and bases/aria/ui):')
w()
table(['Page', 'ui files in the repository', 'Named but not in the repository', 'Helper package', 'External imports / hosts'], aiElements.map((c) => { const r = c.source.perFlavour.radix ?? {}; return [c.slug, (r.uiFilesInRepository ?? []).map((x) => x.replace('apps/v4/registry/bases/radix/ui/', '')).join(', '), (c.source.notInThisRepository ?? []).join(', ') || 'none', c.source.helperPackage ? `${c.source.helperPackage.name} (${c.source.helperPackage.sourceInRepository})` : '-', [...(r.externalImports ?? []), ...(r.externalHosts ?? [])].join(', ') || '-'] }))
w(`The \`createChat\` helper the docs use is the package \`${helperPkg?.name}\` ${helperPkg?.version}; its source is in this repository at \`${helperPkg?.sourceInRepository}\`. The earlier AI SDK Elements (elements.ai-sdk.dev) is named only in the migration sections; its source is not in this repository.`)
w()

w('## Page blocks')
w()
table(['Block', 'Categories', 'Files', 'Uses (ui)', 'Kit has', 'Kit lacks', 'Status'], blocks.map((b) => [b.name, b.categories.join('/'), b.fileCount, b.usesUi.join(', '), b.kitHas.join(', '), b.kitLacks.join(', '), 'missing']))
w('Blocks only in the bases registries (not gallery blocks): ' + baseBlocks.map((b) => `${b.name} (${b.base})`).join(', ') + '. Status not-applicable.')
w()
w('## Charts')
w()
table(['Chart', 'Category', 'Uses ui', 'Status'], charts.map((c) => [c.name, c.category, c.usesUi.join(', '), 'missing']))
w('## Gallery (the app routes that are not in content/docs)')
w()
w('Read from the app source of the same commit (git objects; the checkout is sparse). Each route, what it lists, and from which registry tree.')
w()
for (const f of gallery.findings) w('- ' + f)
w()
w('Which tree feeds blocks and charts:')
w()
table(['Tree', 'Directory', 'Blocks', 'Charts', 'Notes'], [
  ['new-york-v4 (legacy style)', 'registry/new-york-v4', `${gallery.trees.blocks['new-york-v4'].count}`, `${gallery.trees.charts['new-york-v4'].count}`, 'the only tree the /blocks and /charts routes display; also 239 examples'],
  ...['radix', 'base', 'aria', 'ui-sdk'].map((b) => { const t = gallery.trees.blocks[b]; return [`bases/${b}`, `registry/bases/${b}`, `${t.count}${t.sameNamesAsNewYorkV4 != null ? ` (${t.sameNamesAsNewYorkV4} share a name with new-york-v4; extra: ${t.onlyInThisBase.join(', ') || 'none'}; missing: ${t.missingFromThisBase.length})` : ` (${t.names.join(', ')})`}`, 'none', b === 'ui-sdk' ? 'preview and preview-02 only' : 'feeds /create previews and the name list of getAllBlocks'] }),
])
w('Blocks per base, names: ' + ['radix', 'base', 'aria'].map((b) => `${b}: ${gallery.trees.blocks[b].names.join(', ')}`).join('. ') + '.')
w()
w(`The base block files import their own base's ui (bases/<base>/ui/*), not new-york-v4's. For every shared block the categories, file counts and the set of ui names are the same as new-york-v4's. What differs is the code: ${gallery.trees.blocks.radix.blocksUsingIconPlaceholder} of the 30 radix blocks import the create page's icon-placeholder (so the icon library is switchable), against ${gallery.trees.blocks['new-york-v4'].blocksUsingIconPlaceholder} of the 27 new-york-v4 blocks, which do not. I did not diff the block code line by line.`)
w()
table(['Route', 'What it lists', 'Tree', 'Files'], gallery.routes.map((r) => [r.route, r.lists, r.tree, (r.files ?? []).join(', ')]))
const gb = gallery.routes.find((r) => r.route === '/blocks/[...categories]')
w('Block categories (/blocks/[category]):')
w()
table(['Category', 'In the nav', 'Blocks', 'Count'], gb.categories.map((c) => [c.slug, c.inNav ? 'yes' : 'no (hidden)', c.blocks.join(', '), c.count]))
const gc = gallery.routes.find((r) => r.route === '/charts/[type]')
w('Charts (/charts/[type]):')
w()
table(['Type', 'In charts.tsx', 'Drawn (first ' + '12' + ')', 'Not drawn'], Object.entries(gc.types).map(([t, v]) => [t, v.count, v.shown.length, v.notShownBecauseOnlyTheFirstSlotsAreDrawn.join(', ') || '-']))
w(`Charts in the registry but not in charts.tsx: ${gc.inRegistryNotInRoute.join(', ') || 'none'}. In charts.tsx but not in the registry: ${gc.inRouteNotInRegistry.join(', ') || 'none'}.`)
w()
const gcr = gallery.routes.find((r) => r.route === '/create')
w('The /create pickers (what each lists and from where):')
w()
table(['Picker', 'Source', 'Count', 'Names'], Object.entries(gcr.pickers).map(([k, v]) => [k, v.source, v.count, (v.names ?? []).join(', ') || '-']))
w('The /create item list (preview items, per base): ' + Object.entries(gcr.itemExplorer.perBase).map(([b, v]) => `${b}: ${v.shown} of ${v.all} (blocks: ${v.blocks.join(', ')}; examples: ${v.examples})`).join('; ') + '.')
w()
const gex = gallery.routes.find((r) => r.route === '/examples')
table(['Example route', 'Title', 'Description', 'ui trees it imports'], gex.children.map((c) => [c.route, c.title, c.description, Object.entries(c.uiTrees).map(([t, u]) => `${t}: ${u.length}`).join('; ')]))
w('## Themes')
w()
table(['Theme', 'Kind', 'Sets (light / dark vars)', 'Radius', 'Status', 'Kit Look'], [...themes.baseColors.map((t) => [t.name, 'base colour', `${t.setsLight.length} / ${t.setsDark.length}`, t.radius, mapping.find((r) => r.kind === 'theme' && r.shadcn === t.name).status, mapping.find((r) => r.kind === 'theme' && r.shadcn === t.name).look ?? '-']), ...themes.colorThemes.map((t) => [t.name, 'colour theme', `${t.setsLight.length} / ${t.setsDark.length}`, t.radius ?? '-', mapping.find((r) => r.kind === 'theme' && r.shadcn === t.name).status, mapping.find((r) => r.kind === 'theme' && r.shadcn === t.name).look ?? '-'])])
w('Legacy base colours the site still holds (`_legacy-base-colors.ts`): ' + themes.legacyBaseColors.map((c) => c.name).join(', ') + '. The kit Looks `gray` and `slate` come from there.')
w()
w('## Styles, bases, fonts, icons')
w()
table(['Style', 'Title', 'Description', 'CSS bytes', 'Status'], styles.styles.map((s) => [s.name, s.title, s.description, s.cssBytes, 'missing']))
w(`Default of the create page (DEFAULT_CONFIG): base \`${styles.defaultConfig.base}\`, style \`${styles.defaultConfig.style}\`, base colour ${styles.defaultConfig.baseColor}, theme ${styles.defaultConfig.theme}, icons ${styles.defaultConfig.iconLibrary}, font ${styles.defaultConfig.font}. The docs previews use \`radix-nova\` on the radix pages and \`radix-rhea\` on chat components and AI Elements; \`ComponentPreview\` itself defaults to \`base-nova\`. The docs default base is \`base\`.`)
w()
w('Bases (registry/bases.ts): ' + styles.bases.map((b) => `${b.name} (${b.title})`).join(', ') + '. Only radix, base and aria have docs pages; ui-sdk has examples and registry items but no page.')
w()
w('Icon libraries: ' + fi.icons.map((i) => `${i.name} (${i.title})`).join(', ') + '. Fonts (' + fi.fonts.length + '): ' + fi.fonts.map((f) => f.name).join(', ') + '.')
w()
w('## Kit-only blocks and looks (rename candidates)')
w()
table(['Kit id', 'Looks', 'Why it has no page of its own', 'shadcn name', 'Rename'], kitOnly.map((k) => [k.kitId, k.looks.join(', '), k.why, Object.entries(k.shadcnNames).map(([a, b]) => `${a}: ${b}`).join('; '), k.rename]))
w('Kit blocks with no component page of their own as first block: ' + (kitOnlyBlocks.join(', ') || 'none') + '.')
w()
w(`ui files with no docs page: ${uiOnly.join(', ')}.`)
w()
w('## Other docs pages')
w()
table(['Group', 'URL', 'Title', 'In sidebar', 'One line'], otherDocs.filter((d) => !d.partial).map((d) => [d.groupTitle ?? d.group, d.url, d.title, d.inSidebar ? 'yes' : 'no', (d.oneLine ?? '').slice(0, 140)]))
w('## Previews on the other docs pages')
w()
w('Every ComponentPreview that is not on a component or AI Element page: one mapping row each (section `other-docs`). They are not judged one by one; the status says whether every ui the example uses has a kit block.')
w()
const perDoc = {}
for (const r of otherRows) { (perDoc[r.page] ??= []).push(r) }
table(['Page', 'Previews', 'styleNames', 'partial', 'missing', 'Preview names'], Object.entries(perDoc).map(([pg, rs]) => [pg, rs.length, uniq(rs.map((r) => r.styleNames.page)).join(', '), rs.filter((r) => r.status === 'partial').length, rs.filter((r) => r.status === 'missing').length, rs.map((r) => r.shadcn).join(', ')]))
w('## What I could not parse or classify')
w()
for (const u of unparsed) w(`- ${u}`)
w()
if (FULL_OUT) fs.writeFileSync(path.join(FULL_OUT, 'shadcn-map.md'), L.join('\n') + '\n')
console.log(JSON.stringify({ counts, briefCheck }, null, 1))

// ===================================================================== names.json
// Names only, for the kit's parity test and site: no shadcn prose (descriptions, docs text, example source).
function writeNames() {
  const SECTION = { block: 'blocks', chart: 'charts', theme: 'themes', palette: 'colors', style: 'styles', font: 'styles', 'icon-library': 'styles' }
  const PAGE = { block: 'blocks', chart: 'charts', theme: 'themes', palette: 'colors', style: 'styles', font: 'fonts', 'icon-library': 'icon-libraries' }
  const blockHeading = new Map(blocks.map((b) => [b.name, b.categories[0] === 'authentication' ? b.categories[1] : b.categories[0]]))
  const blockCategories = new Map(blocks.map((b) => [b.name, b.categories])) // every category a block has: /blocks/<category> lists it under each
  const chartHeading = new Map(charts.map((c) => [c.name, c.category]))
  const fontType = new Map(fi.fonts.map((f) => [f.name, f.type]))
  const heading = (r) => {
    if (r.kind === 'block') return blockHeading.get(r.shadcn) ?? null // a block of a base registry only (the /create previews) has no category
    if (r.kind === 'chart') return chartHeading.get(r.shadcn)
    if (r.kind === 'theme') return r.themeKind === 'base-colour' ? 'base colours' : 'colour themes'
    if (r.kind === 'font') return fontType.get(r.shadcn)
    return r.heading ?? null
  }
  const docSlug = (u) => u.replace(/^\/docs\//, '')
  const seen = {}
  const rows = mapping.map((r) => {
    const section = r.section ?? SECTION[r.kind]
    const page = r.kind === 'component' || r.kind === 'ai-element' ? r.shadcn : r.section === 'other-docs' ? docSlug(r.page) : r.page ?? PAGE[r.kind]
    const k = `${section}/${page}`
    const order = r.order ?? (r.kind === 'component' || r.kind === 'ai-element' ? 0 : (seen[k] = (seen[k] ?? 0) + 1))
    return { shadcn: r.shadcn, kind: r.kind, section, page, order, heading: heading(r), ...(r.kind === 'block' ? { categories: blockCategories.get(r.shadcn) ?? [] } : {}), flavours: r.flavours ?? [], onlyIn: r.onlyIn ?? null, styleNames: r.styleNames ?? {}, kitId: r.kitId, status: r.status, look: r.look ?? null, settings: r.settings ?? null, note: r.note ?? '', ...(r.needs ? { needs: r.needs } : {}) }
  })
  // The style shadcn shows a row in: the Base flavour's entry, else page, else radix, else aria, with the flavour prefix and the -v4 suffix removed.
  // A page row (component, AI Element) takes the style of its first example.
  const strip = (v) => v.replace(/^(radix|base|aria)-/, '').replace(/-v4$/, '')
  const styleOf = (sn) => { const v = ['base', 'page', 'radix', 'aria'].map((f) => sn?.[f]).find(Boolean); return v ? strip(v) : null }
  const disagree = rows.filter((r) => new Set(Object.values(r.styleNames).map(strip)).size > 1)
  if (disagree.length) console.log(`rows whose flavours disagree on the style: ${disagree.length}; first three: ${disagree.slice(0, 3).map((r) => `${r.page}/${r.shadcn}`).join(', ')}`)
  else console.log('rows whose flavours disagree on the style: 0')
  for (const r of rows) r.style = r.kind === 'preview' ? styleOf(r.styleNames) : null
  for (const r of rows) if (r.kind === 'component' || r.kind === 'ai-element') r.style = rows.filter((x) => x.kind === 'preview' && x.section === r.section && x.page === r.page).sort((a, b) => a.order - b.order)[0]?.style ?? null
  // a theme is a Look, which every style carries (a swatch on the site, no frame)
  for (const r of rows) if (r.status === 'have') r.builtIn = r.kind === 'theme' ? ['new-york', 'nova', 'rhea'] : stylesBuilt(r.kitId)
  const page = (slug, title) => ({ slug, title })
  const docPages = otherDocs.filter((d) => d.previews.length).map((d) => page(docSlug(d.url), d.title))
  const nav = [
    { id: 'components', title: 'Components', pages: components.map((c) => page(c.slug, c.title)) },
    { id: 'ai-elements', title: 'AI Elements', pages: aiElements.map((c) => page(c.slug, c.title)) },
    { id: 'blocks', title: 'Blocks', pages: [page('blocks', 'Blocks')] },
    { id: 'charts', title: 'Charts', pages: [page('charts', 'Charts')] },
    { id: 'themes', title: 'Themes', pages: [page('themes', 'Themes')] },
    { id: 'colors', title: 'Colors', pages: [page('colors', 'Colors')] },
    { id: 'styles', title: 'Styles', pages: [page('styles', 'Styles'), page('fonts', 'Fonts'), page('icon-libraries', 'Icon libraries')] },
    { id: 'other-docs', title: 'Other docs pages', pages: docPages },
  ]
  // the map holds names, not shadcn's sentences: stop if a page description turned up in any string of a row or of nav
  const prose = [...components, ...aiElements, ...blocks, ...styles.styles, ...otherDocs].map((x) => x.description).filter((d) => d && d.length > 12)
  const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [])
  for (const r of rows) for (const [k, v] of Object.entries(r)) for (const d of prose) if (strings(v).some((x) => x.includes(d))) throw new Error(`row ${r.kind} ${r.shadcn}: its ${k} holds shadcn's description "${d}"`)
  for (const d of prose) if (strings(nav).some((x) => x.includes(d))) throw new Error(`nav holds shadcn's description "${d}"`)
  // shadcn's /blocks categories (lib/categories.ts, in its order); `hidden` ones are routes but not in the blocks nav
  const categoriesTs = gitFiles(['apps/v4/lib/categories.ts']).get('apps/v4/lib/categories.ts')
  const blockCategoryList = [...categoriesTs.matchAll(/name: "([^"]+)",\s*slug: "([^"]+)",\s*hidden: (true|false)/g)].map((x) => ({ slug: x[2], name: x[1], hidden: x[3] === 'true' }))
  const names = { source: gitHead(), counts: counts.mapping, blockCategories: blockCategoryList, nav, rows }
  fs.mkdirSync(path.dirname(NAMES_OUT), { recursive: true })
  fs.writeFileSync(NAMES_OUT, JSON.stringify(names, null, 1) + '\n')
  console.log(`${NAMES_OUT}: ${rows.length} rows, ${fs.statSync(NAMES_OUT).size} bytes`)
}
