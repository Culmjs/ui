// The island modules core takes are text: each entry `packages/shadcn/src/islands/<name>.ts` is bundled (with what it imports from islands/lib/),
// minified and written to `islands/generated.ts`, which is committed. So the package needs no esbuild; `__tests__/islands.spec.ts` rebuilds and compares.
// Run after changing an entry or a helper: node --import tsx scripts/gen-islands.mts
import { readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
// esbuild is installed as a dependency of tsx; no dependency of its own
import { buildSync } from 'esbuild'

const DIR = fileURLToPath(new URL('../packages/shadcn/src/islands/', import.meta.url))

export function buildModule(entry: string): string {
  const out = buildSync({ entryPoints: [entry], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'inline', define: { PICKER: String(entry.endsWith('date-picker.ts')) } })
  return out.outputFiles[0].text.trimEnd()
}

/** The entries of `islands/`: every `.ts` file but the list, the types and the generated text. A helper goes in `islands/lib/`. */
export const entries = () => readdirSync(DIR).filter((f) => f.endsWith('.ts') && !['index.ts', 'types.ts', 'generated.ts'].includes(f)).sort()

export function generated(): string {
  const lines = entries().map((f) => `  ${JSON.stringify(f.slice(0, -3))}: ${JSON.stringify(buildModule(join(DIR, f)))},\n`)
  return `// Written by scripts/gen-islands.mts from the entries beside it. Do not edit.\nexport const MODULES: Record<string, string> = {\n${lines.join('')}}\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(join(DIR, 'generated.ts'), generated())
  for (const f of entries()) console.log(f, Buffer.byteLength(buildModule(join(DIR, f))), 'B')
}
