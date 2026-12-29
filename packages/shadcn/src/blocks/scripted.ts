import type { Node } from '@culmjs/core'

/** The island `shadcn-<name>` around a block's picture. Never a block's root: core refuses an island directly in a form. */
export const scripted = (name: string, children: Node[], base?: Record<string, unknown>, id = 'live'): Node => ({ id, kind: 'island', name: 'Script', slot: {}, props: { island: `shadcn-${name}` }, ...(base ? { style: { base } as never } : {}), children })
