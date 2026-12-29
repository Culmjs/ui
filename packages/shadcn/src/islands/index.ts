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
  // 1 px: core takes no 0, and a kept island reserves only a minimum height
  island('calendar', 9206, {
    size: { h: 1 },
    // the block's settings live here: core takes no setting an island does not declare. The last group is read only by the block, to draw the picture.
    settings: [
      ...['mode', 'month', 'selected', 'booked', 'calendar', 'locale', 'weekStart', 'price', 'weekendPrice', 'min', 'max', 'presets', 'rtl', 'presetLabels', 'startLabel', 'endLabel', 'prevLabel', 'nextLabel', 'monthLabel', 'yearLabel', 'todayWord', 'selectedWord', 'pick', 'own'].map((key) => ({ key, label: key, type: 'text' as const })),
      ...['fixedWeeks', 'longMonth', 'weekNumbers'].map((key) => ({ key, label: key, type: 'switch' as const })),
      ...['caption', 'months', 'frame', 'footer'].map((key) => ({ key, label: key, type: 'text' as const })),
      { key: 'cell', label: 'cell', type: 'number' },
    ],
  }),
]
