// The styles the kit draws a block in, by block id: a list of 'nova', 'rhea', 'new-york'.
// Every block is drawn in New York; a block in the kit's CONVERTED list, or one of its COMPOSED AI elements (they hold converted blocks), is drawn in Nova and Rhea too. Read from the built kit (run `npm run prepack` in packages/shadcn first).
// shortcut: judged by the row's kitId only, so an arrangement that also draws an unconverted block counts as converted; check every block it draws once arrangements use converted blocks with others.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dist = new URL('../../packages/shadcn/dist/index.js', import.meta.url)
if (!existsSync(fileURLToPath(dist))) throw new Error('styles-built: packages/shadcn/dist is missing; run `npm run prepack` in packages/shadcn first')
const { CONVERTED, COMPOSED } = await import(dist.href)

export const stylesBuilt = (blockId) => (CONVERTED.includes(blockId) || COMPOSED.includes(blockId) ? ['nova', 'rhea', 'new-york'] : ['new-york'])
