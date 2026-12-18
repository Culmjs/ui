// Part 2 of build-map.mjs: blocks, charts, themes, styles, fonts, icons, site routes, and where each preview's example lives.
import path from 'node:path'
import { V4, ROOT, read, exists, ls, evalTs, gitFile, gitFiles, gitList, uniq, sortBy } from './lib.mjs'

export const unparsed = []
const REG = `${V4}/registry`

const importsOf = (text) => [...text.matchAll(/(?:from|import)\s+["']([^"']+)["']/g)].map((m) => m[1])
const uiNames = (imports) => uniq(imports.map((i) => /\/ui\/([\w-]+)$/.exec(i)?.[1]).filter(Boolean)).sort()

// ---- blocks
export async function buildBlocks() {
  const { blocks } = await evalTs(read(`${REG}/new-york-v4/blocks/_registry.ts`))
  const out = blocks.map((b) => {
    const files = (b.files ?? []).map((f) => ({ path: f.path, type: f.type, target: f.target ?? null }))
    const imports = []
    for (const f of files) {
      const p = `${REG}/new-york-v4/${f.path}`
      if (exists(p) && p.endsWith('.tsx')) imports.push(...importsOf(read(p)))
      else if (!exists(p)) unparsed.push(`block ${b.name}: file ${f.path} listed in the registry is not in the checkout`)
    }
    const ui = uiNames(imports)
    const hooks = uniq(imports.map((i) => /registry\/new-york-v4\/hooks\/([\w-]+)/.exec(i)?.[1]).filter(Boolean)).sort()
    const external = uniq(imports.filter((i) => !i.startsWith('@/') && !i.startsWith('.') && !i.startsWith('react') && !i.startsWith('next')).map((i) => i.split('/').slice(0, i.startsWith('@') ? 2 : 1).join('/'))).sort()
    return {
      name: b.name,
      description: b.description ?? null,
      categories: b.categories ?? [],
      type: b.type,
      iframeHeight: b.meta?.iframeHeight ?? null,
      files,
      fileCount: files.length,
      registryDependencies: b.registryDependencies ?? [],
      usesUi: ui,
      usesHooks: hooks,
      usesPackages: external,
    }
  })
  return out
}

// Blocks that only the bases registries hold (the preview blocks the /create page draws).
export async function buildBaseBlocks(namesInMain) {
  const out = []
  for (const b of ['radix', 'base', 'aria']) {
    const p = `${REG}/bases/${b}/blocks/_registry.ts`
    if (!exists(p)) continue
    const { blocks } = await evalTs(read(p))
    for (const x of blocks) if (!namesInMain.includes(x.name)) out.push({ base: b, name: x.name, type: x.type, description: x.description ?? null, categories: x.categories ?? [], files: (x.files ?? []).map((f) => f.path), registryDependencies: x.registryDependencies ?? [] })
  }
  return out
}

// ---- charts
export async function buildCharts() {
  const text = read(`${REG}/new-york-v4/charts/_registry.ts`)
  const { charts } = await evalTs(text)
  const sectionOf = new Map()
  let section = null
  for (const line of text.split('\n')) {
    const s = /^\s*\/\/ (.+ Charts)\s*$/.exec(line)
    if (s) section = s[1]
    const n = /^\s*name: "([^"]+)"/.exec(line)
    if (n) sectionOf.set(n[1], section)
  }
  return charts.map((c) => {
    const cat = (c.categories ?? []).find((x) => x.startsWith('charts-')) ?? null
    const f = (c.files ?? []).map((x) => ({ path: x.path, type: x.type }))
    const imp = []
    for (const x of f) { const p = `${REG}/new-york-v4/${x.path}`; if (exists(p)) imp.push(...importsOf(read(p))) }
    return {
      name: c.name,
      category: cat ? cat.replace('charts-', '') : null,
      categories: c.categories ?? [],
      sectionComment: sectionOf.get(c.name) ?? null,
      type: c.type,
      files: f,
      registryDependencies: c.registryDependencies ?? [],
      usesUi: uiNames(imp),
      usesPackages: uniq(imp.filter((i) => !i.startsWith('@/') && !i.startsWith('.') && !i.startsWith('react')).map((i) => i.split('/').slice(0, i.startsWith('@') ? 2 : 1).join('/'))).sort(),
    }
  })
}

// ---- themes
const BASE_COLOUR_NAMES = (() => {
  const m = /\[("neutral"[^\]]*)\]\.includes/.exec(read(`${REG}/base-colors.ts`))
  return m ? JSON.parse('[' + m[1] + ']') : []
})()

export async function buildThemes() {
  const { THEMES } = await evalTs(read(`${REG}/themes.ts`))
  const mk = (t) => ({
    name: t.name,
    title: t.title ?? null,
    type: t.type,
    light: t.cssVars?.light ?? {},
    dark: t.cssVars?.dark ?? {},
    shared: t.cssVars?.theme ?? null,
    radius: t.cssVars?.light?.radius ?? t.cssVars?.theme?.radius ?? null,
    css: t.css ?? null,
    setsLight: Object.keys(t.cssVars?.light ?? {}),
    setsDark: Object.keys(t.cssVars?.dark ?? {}),
  })
  const baseColors = THEMES.filter((t) => BASE_COLOUR_NAMES.includes(t.name)).map(mk)
  const colorThemes = THEMES.filter((t) => !BASE_COLOUR_NAMES.includes(t.name)).map(mk)
  // the older (pre-v4) base colours and themes the site still holds for /colors and the legacy styles
  const legacyText = read(`${REG}/_legacy-base-colors.ts`)
  const legacyBase = [...legacyText.matchAll(/^\s{4}name: "([^"]+)",\s*\n\s{4}label: "([^"]+)"/gm)].map((m) => ({ name: m[1], label: m[2] }))
  const legacyColors = [...read(`${REG}/_legacy-colors.ts`).matchAll(/^  (?:"?([\w-]+)"?): \[/gm)].map((m) => m[1])
  return { baseColourNames: BASE_COLOUR_NAMES, baseColors, colorThemes, legacyBaseColors: legacyBase, legacyColorScales: uniq(legacyColors) }
}

// ---- styles, bases, fonts, icons, presets, site config
export async function buildStyles() {
  const text = read(`${REG}/styles.tsx`)
  const styles = [...text.matchAll(/name: "([a-z]+)",\s*title: "([^"]+)",\s*description:\s*"([^"]+)"/g)].map((m) => {
    const css = `${REG}/styles/style-${m[1]}.css`
    return { name: m[1], title: m[2], description: m[3], css: `apps/v4/registry/styles/style-${m[1]}.css`, cssBytes: exists(css) ? Buffer.byteLength(read(css)) : null }
  })
  const cfg = read(`${REG}/config.ts`)
  const dflt = /DEFAULT_CONFIG[^=]*= \{([\s\S]*?)\n\}/.exec(cfg)[1]
  const defaultConfig = Object.fromEntries([...dflt.matchAll(/^\s+(\w+): ("[^"]*"|true|false),?$/gm)].map((m) => [m[1], JSON.parse(m[2])]))
  const presets = [...cfg.matchAll(/^\s+name: "([a-z-]+)",\s*\n\s+title: "([^"]+)",\s*\n\s+description: "([^"]+)",\s*\n\s+base: "([^"]+)",\s*\n\s+style: "([^"]+)"/gm)].map((m) => ({ name: m[1], title: m[2], description: m[3], base: m[4], style: m[5] }))
  const { BASES } = await evalTs(read(`${REG}/bases.ts`))
  const bases = BASES.map((b) => ({ name: b.name, title: b.title, description: b.description, dependencies: b.dependencies }))
  const radii = [...cfg.matchAll(/\{ name: "(\w+)", label: "([^"]+)", value: "([^"]*)" \}/g)].map((m) => ({ name: m[1], label: m[2], value: m[3] }))
  const opts = (name) => [...(new RegExp(`${name} = \\[([\\s\\S]*?)\\] as const`).exec(cfg)?.[1] ?? '').matchAll(/\{ value: "([\w-]+)", label: "([^"]+)" \}/g)].map((m) => ({ value: m[1], label: m[2] }))
  return { styles, defaultConfig, presets, bases, radii, menuAccents: opts('MENU_ACCENTS'), menuColors: opts('MENU_COLORS') }
}

export async function buildFontsIcons() {
  const defs = gitFile('apps/v4/lib/font-definitions.ts')
  const fonts = [...defs.matchAll(/\{\s*name: "([^"]+)",\s*title: "([^"]+)",\s*type: "([^"]+)",\s*family: "((?:[^"\\]|\\.)*)"/g)].map((m) => ({ name: m[1], title: m[2], type: m[3], family: m[4] }))
  const libs = gitFile('packages/registry/src/icons/libraries.ts')
  const icons = [...libs.matchAll(/^\s{2}(\w+): \{\s*name: "([^"]+)",\s*title: "([^"]+)",\s*packages: \[([^\]]*)\]/gm)].map((m) => ({ name: m[2], title: m[3], packages: JSON.parse('[' + m[4].replace(/\s+/g, ' ').replace(/,\s*$/, '') + ']') }))
  const iconFiles = ls(`${REG}/icons`)
  return { fonts, icons, iconFiles }
}

export function buildSite() {
  const cfg = gitFile('apps/v4/lib/config.ts')
  const navItems = [...cfg.matchAll(/href: "([^"]+)",\s*label: "([^"]+)"/g)].map((m) => ({ href: m[1], label: m[2] }))
  const routes = gitList('apps/v4/app').filter((p) => /\/(page|route)\.tsx?$/.test(p)).map((p) => ({
    file: p,
    route: '/' + p.replace(/^apps\/v4\/app\//, '').replace(/\/(page|route)\.tsx?$/, '').split('/').filter((s) => !/^\(.*\)$/.test(s)).join('/'),
  })).map((r) => ({ ...r, route: r.route === '/' ? '/' : r.route.replace(/\/$/, '') }))
  const blocksPage = gitFile('apps/v4/app/(app)/blocks/page.tsx')
  const arr = (t) => JSON.parse(t.replace(/,\s*\]/g, ']'))
  const featured = arr(/FEATURED_BLOCKS = (\[[\s\S]*?\])/.exec(blocksPage)[1])
  const chartTypes = arr(/chartTypes = (\[[\s\S]*?\]) as const/.exec(gitFile('apps/v4/app/(app)/charts/[type]/page.tsx'))[1])
  return { navItems, routes: sortBy(routes, (r) => r.route), featuredBlocks: featured, chartTypes }
}

// ---- examples: the three places an example lives, and where each docs preview resolves
export async function buildExampleSources() {
  const registryEntries = async (p) => {
    const { examples } = await evalTs(read(p))
    return examples.map((e) => ({ name: e.name, title: e.title ?? null, registryDependencies: e.registryDependencies ?? [], files: (e.files ?? []).map((f) => f.path) }))
  }
  const ny = await registryEntries(`${REG}/new-york-v4/examples/_registry.ts`)
  const nyFiles = ls(`${REG}/new-york-v4/examples`).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, ''))
  const radixBases = await registryEntries(`${REG}/bases/radix/examples/_registry.ts`)
  const radixBasesFiles = ls(`${REG}/bases/radix/examples`).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, ''))
  return { ny, nyFiles, radixBases, radixBasesFiles }
}

// The registry indexes the site resolves a preview through when no apps/v4/examples file has its name
export async function buildIndexKeys() {
  const styleText = read(`${REG}/__index__.tsx`)
  const out = { styles: {}, bases: {} }
  for (const [text, key] of [[styleText, 'styles'], [read(`${REG}/bases/__index__.tsx`), 'bases']]) {
    // top-level keys are 2-space indented; item keys are 4-space indented; paths follow
    let cur = null
    for (const line of text.split('\n')) {
      const k = /^ {2}(?:"([^"]+)"|([\w-]+)): \{$/.exec(line)
      if (k) { cur = k[1] ?? k[2]; out[key][cur] = {}; continue }
      const i = /^ {4}(?:"([^"]+)"|([\w-]+)): \{$/.exec(line)
      if (i && cur) { out[key][cur].__last = i[1] ?? i[2]; out[key][cur][out[key][cur].__last] = { files: [] }; continue }
      const f = /^ {10}path: "([^"]+)"/.exec(line)
      if (f && cur) out[key][cur][out[key][cur].__last].files.push(f[1])
    }
    for (const k of Object.keys(out[key])) delete out[key][k].__last
  }
  return out
}
