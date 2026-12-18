// Helpers for build-map.mjs: reading the pinned shadcn checkout and the git objects outside it, parsing mdx, evaluating registry .ts files.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

// No path is fixed here: the shadcn checkout and the site's route files come from the environment, the kit is the repo this script sits in.
if (!process.env.SHADCN_SRC || !process.env.SHADCN_APP) {
  console.error('Set SHADCN_SRC to a shadcn-ui/ui checkout at the pinned commit and SHADCN_APP to the folder that holds its apps/v4/app files (see scripts/parity/README.md).')
  process.exit(1)
}
export const ROOT = path.resolve(process.env.SHADCN_SRC)
export const APP_FILES = path.resolve(process.env.SHADCN_APP)
export const V4 = `${ROOT}/apps/v4`
export const KIT_ROOT = path.resolve(import.meta.dirname, '../..')

export const read = (p) => fs.readFileSync(p, 'utf8')
export const exists = (p) => fs.existsSync(p)
export const ls = (p) => (exists(p) ? fs.readdirSync(p) : [])
export const readJson = (p) => JSON.parse(read(p))

// ---- git: files outside the sparse checkout. One batch call; objects missing locally are fetched by git itself.
const gitCache = new Map()
export function gitFiles(paths) {
  const want = paths.filter((p) => !gitCache.has(p))
  for (const p of want) if (p.startsWith('apps/v4/app/') && exists(`${APP_FILES}/${p}`)) gitCache.set(p, read(`${APP_FILES}/${p}`))
  const fromGit = want.filter((p) => !gitCache.has(p))
  if (fromGit.length) {
    const input = fromGit.map((p) => `HEAD:${p}\n`).join('')
    const r = spawnSync('git', ['-C', ROOT, 'cat-file', '--batch'], { input, maxBuffer: 1 << 30, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } }) // local objects only: no network
    if (r.status !== 0) throw new Error(`git cat-file failed: ${r.stderr}`)
    const buf = r.stdout
    let pos = 0
    for (const p of fromGit) {
      const nl = buf.indexOf(10, pos)
      const header = buf.toString('utf8', pos, nl)
      pos = nl + 1
      if (header.endsWith(' missing')) { gitCache.set(p, null); continue }
      const size = Number(header.split(' ')[2])
      gitCache.set(p, buf.toString('utf8', pos, pos + size))
      pos += size + 1
    }
  }
  return new Map(paths.map((p) => [p, gitCache.get(p)]))
}
export const gitFile = (p) => gitFiles([p]).get(p)
export const gitList = (dir) => execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '--name-only', 'HEAD', dir], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(Boolean)
export const gitHead = () => execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

// ---- mdx
export function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!m) return { data: {}, body: text }
  const data = {}
  for (const line of m[1].split(/\r?\n/)) {
    const k = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
    if (!k) continue
    let v = k[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    data[k[1]] = v
  }
  return { data, body: text.slice(m[0].length) }
}

// The text with fenced code blocks blanked (same length), so a tag or heading inside a fence is not read.
export function blankFences(text) {
  let out = ''
  let fence = null
  for (const line of text.split('\n')) {
    const f = /^\s*(`{3,}|~{3,})/.exec(line)
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      out += ' '.repeat(line.length) + '\n'
    } else out += (fence ? ' '.repeat(line.length) : line) + '\n'
  }
  return out
}

// End of a JSX tag that starts at `start`: the index just after `/>` or `>` outside quotes and braces.
function tagEnd(text, start) {
  let q = null, depth = 0
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (q) { if (ch === q) q = null; continue }
    if (ch === '"' || ch === "'" || ch === '`') { q = ch; continue }
    if (ch === '{') depth++
    else if (ch === '}') depth--
    else if (ch === '>' && depth === 0) return i + 1
  }
  return -1
}

export function parseAttrs(tag) {
  const attrs = {}
  const re = /([A-Za-z_][\w-]*)(?:=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\}))?/g
  const inner = tag.replace(/^<\w+/, '').replace(/\/?>$/, '')
  let m
  while ((m = re.exec(inner))) attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? true
  return attrs
}

export function tagsOf(text, name) {
  const out = []
  const re = new RegExp(`<${name}(?=[\\s/>])`, 'g')
  let m
  while ((m = re.exec(text))) {
    const end = tagEnd(text, m.index)
    if (end < 0) continue
    out.push({ offset: m.index, text: text.slice(m.index, end) })
    re.lastIndex = end
  }
  return out
}

export function headingsOf(clean) {
  const out = []
  const re = /^(#{1,6})[ \t]+(.+?)[ \t]*$/gm
  let m
  while ((m = re.exec(clean))) out.push({ offset: m.index, level: m[1].length, text: m[2].replace(/\s*\{#[^}]+\}\s*$/, '').replace(/[`*]/g, '') })
  return out
}

// Every ComponentPreview of a page, in order, with the heading it sits under.
export function previewsOf(body) {
  const clean = blankFences(body)
  const heads = headingsOf(clean)
  return tagsOf(clean, 'ComponentPreview').map((t, i) => {
    const a = parseAttrs(t.text)
    let h = null
    for (const x of heads) if (x.offset < t.offset) h = x
    return {
      order: i + 1,
      name: a.name,
      styleName: a.styleName ?? null,
      type: a.type ?? null,
      direction: a.direction ?? null,
      // every other attribute on the tag, as written (previewClassName, align, hideCode, className ...)
      attrs: Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'name' && k !== 'styleName')),
      nestedBraces: /\{[^}]*\{/.test(t.text),
      heading: h ? h.text : null,
      headingLevel: h ? h.level : null,
    }
  })
}

// Every ComponentSource of a page (it also carries a styleName; the plain grep of styleName counts both tags).
export function sourcesOf(body) {
  return tagsOf(blankFences(body), 'ComponentSource').map((t) => { const a = parseAttrs(t.text); return { name: a.name ?? null, title: a.title ?? null, styleName: a.styleName ?? null } })
}

// ---- evaluating a registry .ts file: drop imports and type annotations, import the rest as a module
let evalCount = 0
export async function evalTs(text) {
  let code = text
    .replace(/^import[\s\S]*?from\s+["'][^"']+["'];?[ \t]*$/gm, '')
    .replace(/^import\s+["'][^"']+["'];?[ \t]*$/gm, '')
    .replace(/^export type [\s\S]*?\n(?=\S|$)/gm, '')
    .replace(/^type [\s\S]*?\n(?=\S|$)/gm, '')
    .replace(/(export const \w+)\s*:\s*[^=\n]+=/g, '$1 =')
    .replace(/\s+satisfies\s+[\w\[\]<>"', ]+/g, '')
    .replace(/\s+as const/g, '')
  code += `\n// ${evalCount++}\n`
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
}

export const uniq = (a) => [...new Set(a)]
export const sortBy = (a, f) => [...a].sort((x, y) => (f(x) < f(y) ? -1 : f(x) > f(y) ? 1 : 0))
