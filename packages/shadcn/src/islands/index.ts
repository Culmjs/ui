// The kit's in-page modules (STYLES.md "Islands"). A block draws one as a node `{ kind: 'island', props: { island: 'shadcn-<name>' } }` whose
// children are the picture: the script only adds behaviour to them (`keep`), so without script they are what shows.
import type { IslandDef } from '@culmjs/core'
import { MODULES } from './generated.ts'

/** `<name>.ts` as the island `shadcn-<name>`. `bytes` is pinned to the built size (the test holds it equal), so a module cannot grow unseen. */
export const island = (name: string, bytes: number, rest: Pick<IslandDef, 'size' | 'guide'> & Partial<IslandDef>): IslandDef => ({
  name: `shadcn-${name}`,
  module: MODULES[name],
  budget: bytes,
  load: 'now',
  keep: true,
  ...rest,
})

/** One line per module. */
export const ISLANDS: IslandDef[] = [
  // size 1 px: core takes no 0, and a kept island reserves only a minimum height
  island('context-menu', 2157, { size: { h: 1 } }),
  island('input-otp', 2410, { size: { h: 1 } }),
  island('resizable', 2517, { size: { h: 1 }, settings: ['name', 'min', 'max'].map((key) => ({ key, label: { name: 'Handle name', min: 'Smallest first panel (%)', max: 'Largest first panel (%)' }[key]!, type: 'text' as const })) }),
]
