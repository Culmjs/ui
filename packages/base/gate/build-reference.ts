import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const here = dirname(fileURLToPath(import.meta.url))
const CLI = join(dirname(createRequire(import.meta.url).resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs')

/** A self-contained HTML page: the Tailwind v4 CLI run over `html`, with `themeCss` (the theme, mappings and base rules, no `@import`) after it. The page puts the `dark` class on <html> while prefers-color-scheme is dark. */
export async function buildReference(html: string, themeCss: string): Promise<string> {
  // inside the package so `@import "tailwindcss"` resolves from node_modules
  const dir = await mkdtemp(join(here, '.build-'))
  try {
    await writeFile(join(dir, 'page.html'), html)
    await writeFile(join(dir, 'in.css'), `@import "tailwindcss";\n@source "./page.html";\n${themeCss}`)
    await promisify(execFile)(process.execPath, [CLI, '-i', join(dir, 'in.css'), '-o', join(dir, 'out.css')])
    const css = await readFile(join(dir, 'out.css'), 'utf8')
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>shadcn reference</title><script>const m=matchMedia('(prefers-color-scheme: dark)'),f=()=>document.documentElement.classList.toggle('dark',m.matches);f();m.addEventListener('change',f)</script><style>${css}</style></head><body>${html}</body></html>`
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
