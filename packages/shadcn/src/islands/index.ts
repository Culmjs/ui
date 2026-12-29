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
  island('data-table', 5077, { size: { h: 1 } }),
  island('message-replay', 8474, { size: { h: 1 } }),
  island('message-scroller', 4702, { size: { h: 1 } }),
]
