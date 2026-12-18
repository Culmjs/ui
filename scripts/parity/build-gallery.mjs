// The site's gallery: the app routes that are not in content/docs (/blocks, /charts, /colors, /create, /examples, /typeset, /sera, the iframe routes).
// Read from the pinned commit's app source (git objects; the checkout is sparse). Nothing here is guessed: each fact names the file it came from.
import { V4, read, exists, ls, gitFiles, gitList, evalTs, uniq } from './lib.mjs'

const REG = `${V4}/registry`
const APP = 'apps/v4/app/(app)'
const VIEW = 'apps/v4/app/(view)'
export const unparsed = []

const one = (text, re) => re.exec(text)?.[1] ?? null
const meta = (text) => ({
  title: one(text, /(?:^|\n)\s*title: "([^"]+)"/) ?? one(text, /const title =\s*"([^"]+)"/),
  description: one(text, /description: "([^"]+)"/) ?? one(text, /const description =\s*\n?\s*"([^"]+)"/),
})

// ui trees a set of files imports from: @/registry/<tree>/ui/<x>, @/styles/<style>/ui/<x>
function treesOf(paths) {
  const files = gitFiles(paths)
  const by = {}
  for (const [p, text] of files) {
    if (!text) { unparsed.push(`gallery: ${p} not readable`); continue }
    for (const m of text.matchAll(/from "@\/(registry|styles)\/((?:bases\/)?[\w-]+)\/(ui|ui-rtl)\/([\w-]+)"/g)) {
      const tree = m[1] === 'styles' ? `styles/${m[2]}/${m[3]}` : `${m[2]}${m[3] === 'ui-rtl' ? '/ui-rtl' : ''}`
      ;(by[tree] ??= new Set()).add(m[4])
    }
  }
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, [...v].sort()]))
}
const dirFiles = (dir) => gitList(dir).filter((f) => /\.(tsx?|css)$/.test(f))

// ---- registry block sets per tree
async function blockSet(registryPath, exportName, treeLabel, root) {
  const { [exportName]: items } = await evalTs(read(registryPath))
  return items.map((b) => {
    const files = (b.files ?? []).map((f) => f.path)
    let ui = []
    for (const f of files) {
      const p = `${root}/${f}`
      if (exists(p) && p.endsWith('.tsx')) ui.push(...[...read(p).matchAll(/from "@\/registry\/(?:bases\/)?[\w-]+\/ui\/([\w-]+)"/g)].map((m) => m[1]))
    }
    const iconPlaceholder = files.some((f) => { const p = `${root}/${f}`; return exists(p) && p.endsWith('.tsx') && /icon-placeholder/.test(read(p)) })
    return { name: b.name, type: b.type, categories: b.categories ?? [], fileCount: files.length, usesUi: uniq(ui).sort(), usesIconPlaceholder: iconPlaceholder, tree: treeLabel }
  })
}

export async function buildGallery({ nyBlocks, nyCharts, themes, styles, fontsIcons, site, bases }) {
  const g = { routes: [], trees: {}, findings: [] }

  // ----- which registry tree holds blocks and charts
  const nyB = await blockSet(`${REG}/new-york-v4/blocks/_registry.ts`, 'blocks', 'new-york-v4', `${REG}/new-york-v4`)
  const baseBlocks = {}
  for (const b of ['radix', 'base', 'aria', 'ui-sdk']) baseBlocks[b] = await blockSet(`${REG}/bases/${b}/blocks/_registry.ts`, 'blocks', b, `${REG}/bases/${b}`)
  const nyNames = new Set(nyB.map((b) => b.name))
  const blockTrees = {
    'new-york-v4': { dir: 'apps/v4/registry/new-york-v4/blocks', count: nyB.length, names: nyB.map((b) => b.name), legacyStyle: true, blocksUsingIconPlaceholder: nyB.filter((b) => b.usesIconPlaceholder).length },
  }
  for (const [b, list] of Object.entries(baseBlocks)) {
    const names = list.map((x) => x.name)
    const shared = list.filter((x) => nyNames.has(x.name))
    blockTrees[b] = {
      dir: `apps/v4/registry/bases/${b}/blocks`,
      count: list.length,
      names,
      sameNamesAsNewYorkV4: shared.length,
      onlyInThisBase: list.filter((x) => !nyNames.has(x.name)).map((x) => x.name),
      missingFromThisBase: nyB.filter((x) => !names.includes(x.name)).map((x) => x.name),
      categoriesDifferFromNewYorkV4: shared.filter((x) => JSON.stringify([...x.categories].sort()) !== JSON.stringify([...nyB.find((y) => y.name === x.name).categories].sort())).map((x) => x.name),
      fileCountDiffers: shared.filter((x) => x.fileCount !== nyB.find((y) => y.name === x.name).fileCount).map((x) => x.name),
      uiOfThisBaseDiffersFromNewYorkV4: shared.filter((x) => JSON.stringify(x.usesUi) !== JSON.stringify(nyB.find((y) => y.name === x.name).usesUi)).map((x) => x.name),
      blocksUsingIconPlaceholder: list.filter((x) => x.usesIconPlaceholder).length,
      types: Object.fromEntries(uniq(list.map((x) => x.type)).map((t) => [t, list.filter((x) => x.type === t).length])),
    }
  }
  const baseChartDirs = ['radix', 'base', 'aria', 'ui-sdk'].filter((b) => exists(`${REG}/bases/${b}/charts`))
  const chartNamedInBases = {}
  for (const b of ['radix', 'base', 'aria', 'ui-sdk']) {
    const hits = []
    for (const dir of ['examples', 'blocks', 'ui', 'components', 'internal']) {
      const reg = `${REG}/bases/${b}/${dir}/_registry.ts`
      if (exists(reg)) for (const m of read(reg).matchAll(/^\s{4}name: "(chart[\w-]*)"/gm)) hits.push(`${dir}/${m[1]}`)
    }
    chartNamedInBases[b] = hits
  }
  g.trees = {
    blocks: blockTrees,
    charts: {
      'new-york-v4': { dir: 'apps/v4/registry/new-york-v4/charts', count: nyCharts.length, legacyStyle: true },
      bases: { chartsDirectoryExists: baseChartDirs, chartNamedItemsInBases: chartNamedInBases, note: 'none of bases/radix, bases/base, bases/aria, bases/ui-sdk has a charts directory; the only chart-named item in a base is the example chart-example (one chart on the chart component page)' },
    },
    legacyStyles: { file: 'apps/v4/registry/_legacy-styles.ts', styles: ['new-york-v4', 'base-nova', 'radix-nova', 'aria-nova', 'ui-sdk-nova'], active: 'new-york-v4', rule: 'getActiveStyle() returns legacyStyles[0], new-york-v4, always ("in the future, this can read from cookies")' },
    styleIndex: 'apps/v4/registry/__index__.tsx holds 32 style keys. Only new-york-v4 has blocks (97 registry:block items: the 27 page blocks plus the 70 charts) and examples (239); every other style key holds only registry:ui items (61 to 64).',
    basesIndex: 'apps/v4/registry/bases/__index__.tsx: base 30 blocks and 68 examples, aria 30 and 65, radix 30 and 67, ui-sdk 2 and 6.',
  }

  // ----- /blocks and /blocks/[...categories]
  const blocksPage = gitFiles([`${APP}/blocks/page.tsx`, `${APP}/blocks/layout.tsx`, `${APP}/blocks/[...categories]/page.tsx`, 'apps/v4/lib/blocks.ts', 'apps/v4/lib/categories.ts', 'apps/v4/components/blocks-nav.tsx', 'apps/v4/components/block-display.tsx'])
  const featured = [...(blocksPage.get(`${APP}/blocks/page.tsx`).match(/FEATURED_BLOCKS = \[([\s\S]*?)\]/)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1])
  const cats = [...blocksPage.get('apps/v4/lib/categories.ts').matchAll(/name: "([^"]+)",\s*slug: "([^"]+)",\s*hidden: (true|false)/g)].map((m) => ({ name: m[1], slug: m[2], hidden: m[3] === 'true' }))
  const catBlocks = (slug) => nyB.filter((b) => b.categories.includes(slug)).map((b) => b.name)
  const hasHelpers = /baseRegistry, radixRegistry|registry as baseRegistry/.test(blocksPage.get('apps/v4/lib/blocks.ts'))
  g.routes.push({
    route: '/blocks',
    files: [`${APP}/blocks/page.tsx`, `${APP}/blocks/layout.tsx`, 'apps/v4/components/block-display.tsx'],
    lists: `the featured blocks, each as a BlockDisplay (live preview iframe plus code): ${featured.join(', ')}; then a "Browse more blocks" link to /blocks/sidebar`,
    items: featured.length,
    itemNames: featured,
    tree: 'new-york-v4',
    how: 'BlockDisplay name={name} styleName={getActiveStyle().name}; getActiveStyle() is the hard-coded legacy style new-york-v4, so every block is read from registry/new-york-v4/blocks',
    title: meta(blocksPage.get(`${APP}/blocks/layout.tsx`)).title,
  })
  g.routes.push({
    route: '/blocks/[...categories]',
    files: [`${APP}/blocks/[...categories]/page.tsx`, 'apps/v4/lib/blocks.ts', 'apps/v4/lib/categories.ts', 'apps/v4/components/blocks-nav.tsx'],
    lists: 'every block with the category, in registry order, each as a BlockDisplay',
    categories: cats.map((c) => ({ ...c, inNav: !c.hidden, blocks: catBlocks(c.slug), count: catBlocks(c.slug).length })),
    tree: 'new-york-v4 (what is displayed); the block NAMES come from getAllBlocks',
    how: `getAllBlockIds(["registry:block"], categories) = getAllBlocks: it merges the items of bases/base and bases/radix registry (${hasHelpers ? 'confirmed in lib/blocks.ts' : 'not confirmed'}) and every style index entry, keyed type:name, drops names starting "chart-", and keeps the ones whose categories match. BlockDisplay then reads each name from new-york-v4 (getRegistryItem(name, "new-york-v4")); a name with no new-york-v4 entry renders nothing. generateStaticParams covers all five categories, including the two hidden from the nav (dashboard, authentication).`,
    note: 'bases/base and bases/radix hold the same 27 names as new-york-v4 (plus preview, preview-02, preview-03, which have no category) so they add no new block here: the display source is new-york-v4 alone',
  })

  // ----- /charts/[type]
  const chartsTsx = gitFiles([`${APP}/charts/charts.tsx`, `${APP}/charts/[type]/page.tsx`, 'apps/v4/components/chart-display.tsx', 'apps/v4/components/charts-nav.tsx']).get(`${APP}/charts/charts.tsx`)
  const body = chartsTsx.slice(chartsTsx.indexOf('export const charts'))
  const byType = {}
  let cur = null
  for (const line of body.split('\n')) {
    const h = /^ {2}(\w+): \[$/.exec(line)
    if (h) { cur = h[1]; byType[cur] = []; continue }
    const id = /id: "([^"]+)"/.exec(line)
    if (id && cur) byType[cur].push(id[1])
  }
  const SLOTS = Number(/Array\.from\(\{ length: (\d+) \}\)/.exec(gitFiles([`${APP}/charts/[type]/page.tsx`]).get(`${APP}/charts/[type]/page.tsx`))?.[1])
  const chartIdsRoute = Object.values(byType).flat()
  const registryNames = nyCharts.map((c) => c.name)
  g.routes.push({
    route: '/charts/[type]',
    files: [`${APP}/charts/charts.tsx`, `${APP}/charts/[type]/page.tsx`, 'apps/v4/components/chart-display.tsx', 'apps/v4/components/charts-nav.tsx'],
    lists: `charts of one type (${Object.keys(byType).join(', ')}), each in an iframe of /view/new-york-v4/<chart>; the page draws ${SLOTS} slots per type and fills them in the order of charts.tsx`,
    types: Object.fromEntries(Object.entries(byType).map(([t, ids]) => [t, { count: ids.length, shown: ids.slice(0, SLOTS), notShownBecauseOnlyTheFirstSlotsAreDrawn: ids.slice(SLOTS) }])),
    totalInCharts: chartIdsRoute.length,
    inRegistryNotInRoute: registryNames.filter((n) => !chartIdsRoute.includes(n)),
    inRouteNotInRegistry: chartIdsRoute.filter((n) => !registryNames.includes(n)),
    tree: 'new-york-v4 (imports @/registry/new-york-v4/charts/*; the iframe src is /view/${styleName}/${chart.name} with styleName = new-york-v4)',
    how: 'The page indexes prefetchedCharts[0..SLOTS-1]; a type with more charts than slots loses the rest from the site.',
  })

  // ----- /colors
  const { colors } = await evalTs(read(`${REG}/_legacy-colors.ts`))
  const palettes = Object.entries(colors).filter(([, v]) => Array.isArray(v) || (v && typeof v === 'object' && !v.hex))
  const arrays = Object.entries(colors).filter(([, v]) => Array.isArray(v)).map(([k, v]) => ({ name: k, scales: v.map((x) => x.scale) }))
  g.routes.push({
    route: '/colors',
    files: [`${APP}/colors/page.tsx`, `${APP}/colors/layout.tsx`, 'apps/v4/lib/colors.ts', 'apps/v4/components/color-palette.tsx'],
    lists: `the Tailwind colour palettes, each as a row of swatches with hex, rgb, hsl, oklch, class and variable formats: ${arrays.map((a) => a.name).join(', ')} (${arrays.length} palettes, ${uniq(arrays.map((a) => a.scales.length)).join('/')} steps each)`,
    palettes: arrays,
    tree: 'registry/_legacy-colors.ts (not a style; the Tailwind colours)',
    how: 'getColors() keeps only entries that are arrays; inherit, current, transparent, black and white are dropped',
    droppedKeys: Object.keys(colors).filter((k) => !Array.isArray(colors[k])),
    unusedObjectEntries: palettes.length - arrays.length,
  })

  // ----- /create
  const createFiles = gitList(`${APP}/(create)`)
  const bi = read(`${REG}/bases/__index__.tsx`)
  const perBase = {}
  {
    let curBase = null, item = null
    for (const line of bi.split('\n')) {
      const k = /^ {2}"?([\w-]+)"?: \{$/.exec(line)
      if (k) { curBase = k[1]; perBase[curBase] = []; continue }
      const i = /^ {4}"?([\w-]+)"?: \{$/.exec(line)
      if (i && curBase) { item = { name: i[1], type: null }; perBase[curBase].push(item); continue }
      const t = /^ {6}type: "([^"]+)"/.exec(line)
      if (t && item) item.type = t[1]
    }
  }
  const createItems = Object.fromEntries(Object.entries(perBase).map(([b, items]) => {
    const kept = items.filter((x) => ['registry:block', 'registry:example'].includes(x.type) && x.name !== 'component-example' && !/\d+$/.test(x.name))
    return [b, { all: items.length, shown: kept.length, blocks: kept.filter((x) => x.type === 'registry:block').map((x) => x.name), examples: kept.filter((x) => x.type === 'registry:example').length }]
  }))
  const fontsCreate = [...gitFiles([`${APP}/(create)/lib/fonts.ts`]).get(`${APP}/(create)/lib/fonts.ts`).matchAll(/createFontOption\("([\w-]+)"\)/g)].map((m) => m[1])
  const cfg = styles
  g.routes.push({
    route: '/create',
    files: [`${APP}/(create)/create/page.tsx`, `${APP}/(create)/create/layout.tsx`, `${APP}/(create)/components/*`, `${APP}/(create)/lib/api.ts`, 'apps/v4/registry/config.ts'],
    fileCount: createFiles.length,
    lists: 'the design-system picker (left or right panel) and a live preview iframe (/preview/[base]/[item]); one picker per setting',
    pickers: {
      base: { source: 'BASES (registry/bases.ts)', count: cfg.bases.length, names: cfg.bases.map((b) => b.name) },
      style: { source: 'STYLES (registry/styles.tsx)', count: cfg.styles.length, names: cfg.styles.map((s) => s.name) },
      preset: { source: 'PRESETS (registry/config.ts), listed for the current base', count: cfg.presets.length },
      baseColor: { source: 'BASE_COLORS (registry/base-colors.ts)', count: themes.baseColors.length, names: themes.baseColors.map((t) => t.name) },
      theme: { source: 'THEMES (registry/themes.ts) from getThemesForBaseColor; the base colours first, then the colour themes', count: themes.colorThemes.length + themes.baseColors.length },
      chartColor: { source: 'same lists as theme (getThemesForBaseColor)', count: themes.colorThemes.length + themes.baseColors.length },
      font: { source: 'FONTS in (create)/lib/fonts.ts, built from lib/font-definitions', count: fontsCreate.length, names: fontsCreate, registryFontsFile: `registry/fonts.ts holds ${fontsIcons.fonts.length}` },
      iconLibrary: { source: 'iconLibraries from shadcn/icons', count: fontsIcons.icons.length, names: fontsIcons.icons.map((i) => i.name) },
      radius: { source: 'RADII (registry/config.ts)', count: cfg.radii.length, names: cfg.radii.map((r) => r.name) },
      menuAccent: { source: 'MENU_ACCENTS', count: cfg.menuAccents.length, names: cfg.menuAccents.map((m) => m.value) },
      menuColor: { source: 'menu-picker.tsx MENU_OPTIONS (type MenuColorValue)', count: cfg.menuColors.length, names: cfg.menuColors.map((m) => m.value) },
    },
    itemExplorer: {
      source: 'getAllItems(): for each base, BasesIndex[base] items of type registry:block or registry:example, minus "component-example" and minus names ending in a digit',
      perBase: createItems,
      previewSwitcher: 'preview and preview-02 (labels 02 and 01) when the item is a preview block; /preview/[base]/[name] statically builds only preview and preview-02 for every base',
    },
    tree: 'bases/<base> (the iframe renders bases/<base>/blocks and bases/<base>/examples with the chosen style, theme, font, icons); not new-york-v4',
    defaultConfig: cfg.defaultConfig,
  })

  // ----- /examples/*
  const exRoutes = []
  const exDirs = ['authentication', 'dashboard', 'playground', 'rtl', 'tasks']
  for (const d of exDirs) {
    const files = dirFiles(`${APP}/examples/${d}`)
    const page = gitFiles([`${APP}/examples/${d}/page.tsx`]).get(`${APP}/examples/${d}/page.tsx`)
    const m = meta(page)
    exRoutes.push({
      route: `/examples/${d}`,
      files: [`${APP}/examples/${d}/page.tsx`],
      fileCount: files.length,
      title: m.title ?? null,
      description: m.description ?? null,
      lists: 'one hand-written application page built from the components (the site shows a screenshot on small screens and the live page from md)',
      uiTrees: treesOf(files.filter((f) => f.endsWith('.tsx'))),
    })
  }
  const exNav = gitFiles(['apps/v4/components/examples-nav.tsx']).get('apps/v4/components/examples-nav.tsx')
  g.routes.push({ route: '/examples', files: [`${APP}/examples/layout.tsx`, 'apps/v4/components/examples-nav.tsx'], lists: 'the examples nav: ' + ([...(exNav ?? '').matchAll(/name: "([^"]+)",\s*href: "([^"]+)"/g)].map((m) => `${m[1]} (${m[2]})`).join(', ') || '(not parsed)'), children: exRoutes, tree: 'new-york-v4/ui for authentication, dashboard, playground and tasks (they import @/registry/new-york-v4/ui/*); the rtl page imports @/styles/base-nova/ui-rtl/* (a generated right-to-left copy of the base-nova components)' })
  g.routes.push({ route: '/examples/[base]/[name]', files: [`${VIEW}/examples/[base]/[name]/page.tsx`], lists: 'a single apps/v4/examples/<base>/<name>.tsx file, rendered alone in an iframe (the docs previews use it); ExamplesIndex[base][name]', tree: 'apps/v4/examples/<base> (radix, base, aria, ui-sdk)' })

  // ----- /typeset
  const typesetFiles = dirFiles(`${APP}/(typeset)`)
  const fixtures = typesetFiles.filter((f) => f.includes('/lib/fixtures/') && !f.endsWith('index.ts')).map((f) => f.split('/').pop().replace(/\.ts$/, ''))
  const typesetMeta = meta(gitFiles([`${APP}/(typeset)/typeset/page.tsx`]).get(`${APP}/(typeset)/typeset/page.tsx`))
  g.routes.push({
    route: '/typeset',
    files: [`${APP}/(typeset)/typeset/page.tsx`],
    fileCount: typesetFiles.length,
    title: typesetMeta.title,
    description: typesetMeta.description,
    lists: `a typography designer: pick fonts and sizes, see them on sample content (${fixtures.join(', ')}), copy the CSS (get-code drawer); also /preview/typeset/[name]`,
    fixtures,
    tree: 'its own (typeset.css and the typeset components); not a registry tree. The page chrome uses styles/radix-luma',
  })

  // ----- /sera
  const seraFiles = dirFiles(`${APP}/(styles)/sera`)
  const seraPage = gitFiles([`${APP}/(styles)/sera/page.tsx`]).get(`${APP}/(styles)/sera/page.tsx`)
  g.routes.push({
    route: '/sera',
    files: [`${APP}/(styles)/sera/page.tsx`],
    fileCount: seraFiles.length,
    title: one(seraPage, /const title = "([^"]+)"/),
    description: one(seraPage, /const description =\s*"([^"]+)"/),
    lists: `the launch page of the Sera style: hero, an image preview, AudienceAnalytics, and LazyPreview of ${[...seraPage.matchAll(/LazyPreview name="(\w+)"/g)].map((m) => m[1]).join(', ')}; a button opens /create?preset=b4xFeBLg4O`,
    tree: 'styles/radix-sera (generated) plus its own components',
  })

  // ----- /
  const rootFiles = dirFiles(`${APP}/(root)`)
  g.routes.push({ route: '/', files: [`${APP}/(root)/page.tsx`], fileCount: rootFiles.length, lists: 'the home page: hero and CardsDemo (a grid of cards built from the components)', uiTrees: treesOf(rootFiles.filter((f) => f.endsWith('.tsx'))), tree: 'styles/radix-luma for the page chrome; the cards use whatever tree the files import (uiTrees)' })

  // ----- docs and iframe routes
  g.routes.push({ route: '/docs/[[...slug]]', files: [`${APP}/docs/[[...slug]]/page.tsx`], lists: 'every mdx page of content/docs (the docs sections of the map)', tree: 'content/docs; previews by styleName (see the styleName section)' })
  g.routes.push({ route: '/docs/changelog', files: [`${APP}/docs/changelog/page.tsx`], lists: 'all 57 pages of content/docs/changelog together, newest first, with an RSS link', tree: 'content/docs/changelog' })
  g.routes.push({ route: '/view/[style]/[name]', files: [`${VIEW}/view/[style]/[name]/page.tsx`], lists: 'one registry item (block, chart, example, component, internal) of a LEGACY style in an iframe; static params come from StylesIndex of the legacy styles that have an entry', tree: 'legacy styles (_legacy-styles.ts): new-york-v4 holds the blocks, the charts and 239 examples' })
  g.routes.push({ route: '/preview/[base]/[name]', files: [`${VIEW}/preview/[base]/[name]/page.tsx`], lists: 'one item of bases/<base> inside the DesignSystemProvider, for /create; static params only preview and preview-02 per base', tree: 'bases/<base>' })
  g.routes.push({ route: '/preview/typeset/[name]', files: [`${VIEW}/preview/typeset/[name]/page.tsx`], lists: 'a typeset fixture in an iframe', tree: 'typeset fixtures' })

  g.siteHeader = site.navItems
  // findings the lead asked for, as plain sentences
  const charts = g.routes.find((r) => r.route === '/charts/[type]')
  const hidden = Object.entries(charts.types).flatMap(([t, v]) => v.notShownBecauseOnlyTheFirstSlotsAreDrawn.map((n) => `${t}: ${n}`))
  g.findings = [
    `Blocks and charts live in registry/new-york-v4, a legacy style (registry/_legacy-styles.ts). bases/radix, bases/base and bases/aria each hold their own blocks set: ${blockTrees.radix.count}, ${blockTrees.base.count}, ${blockTrees.aria.count} items (27 page blocks with the same names as new-york-v4, plus preview, preview-02, preview-03). bases/ui-sdk holds ${blockTrees['ui-sdk'].count} (${blockTrees['ui-sdk'].names.join(', ')}). No base has a charts directory.`,
    `The /blocks and /blocks/[category] routes display new-york-v4 only (getActiveStyle is hard-coded to new-york-v4). The bases' block sets feed the /create preview and the names list of getAllBlocks, nothing else.`,
    `The /charts/[type] routes display new-york-v4 charts only (iframe /view/new-york-v4/<chart>).`,
    `/charts draws ${SLOTS} slots per type, so ${hidden.length} charts in charts.tsx are not shown on the site: ${hidden.join(', ') || 'none'}.`,
    `Block differences between new-york-v4 and bases: categories differ for ${blockTrees.radix.categoriesDifferFromNewYorkV4.length} blocks in radix, ${blockTrees.base.categoriesDifferFromNewYorkV4.length} in base, ${blockTrees.aria.categoriesDifferFromNewYorkV4.length} in aria; file counts differ for ${blockTrees.radix.fileCountDiffers.length}, ${blockTrees.base.fileCountDiffers.length}, ${blockTrees.aria.fileCountDiffers.length}; ui used differs for ${blockTrees.radix.uiOfThisBaseDiffersFromNewYorkV4.length}, ${blockTrees.base.uiOfThisBaseDiffersFromNewYorkV4.length}, ${blockTrees.aria.uiOfThisBaseDiffersFromNewYorkV4.length}.`,
  ]
  return g
}
