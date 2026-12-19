// What shadcn's /colors page shows, taken by running the page's own code. `apps/v4/lib/colors.ts` (getColors) at the pin turns each swatch of `registry/_legacy-colors.ts` into the page's data:
// rgb "250 250 250", hsl "0 0% 98%", oklch "oklch(0.99 0.00 0)", plus className, var and foreground. The checkout is sparse, so a file that is not on disk is read from the git objects
// (`git -C <pinned> cat-file -p HEAD:<path>`). Shared by build-colors.mjs and the unit test.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export type Swatch = { id: string; className: string; var: string; scale: number; hex: string; rgb: string; hsl: string; oklch: string; foreground: string }
export type Palette = { name: string; swatches: Swatch[] }

/** A file of the pinned checkout: from disk if it is there, else from the git objects at HEAD. */
export function shadcnFile(src: string, rel: string): string {
  const onDisk = path.join(src, rel)
  return fs.existsSync(onDisk) ? fs.readFileSync(onDisk, 'utf8') : execFileSync('git', ['-C', src, 'cat-file', '-p', `HEAD:${rel}`], { encoding: 'utf8' })
}

/** Runs the pinned `getColors()`: the legacy colours file and lib/colors.ts are put in one module (zod is a stub whose `parse` returns its input) and imported. */
export async function sourceColors(src: string): Promise<Palette[]> {
  const legacy = shadcnFile(src, 'apps/v4/registry/_legacy-colors.ts')
  const lib = shadcnFile(src, 'apps/v4/lib/colors.ts').replace(/^import .*$/gm, '')
  const stub = 'const z: any = new Proxy(function () {}, { get: (_t, k) => (k === "parse" ? (x: unknown) => x : z), apply: () => z })\n'
  const code = legacy.slice(0, legacy.indexOf('export const colorMapping')) + '\n' + stub + lib
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shadcn-colors-'))
  try {
    const file = path.join(dir, 'colors.mts')
    fs.writeFileSync(file, code)
    const { getColors } = (await import(pathToFileURL(file).href)) as { getColors: () => { name: string; colors: (Swatch & { name: string })[] }[] }
    return getColors().map((p) => ({ name: p.name, swatches: p.colors.map((c) => ({ id: c.id, className: c.className, var: c.var, scale: c.scale, hex: c.hex, rgb: c.rgb, hsl: c.hsl, oklch: c.oklch, foreground: c.foreground })) }))
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}
