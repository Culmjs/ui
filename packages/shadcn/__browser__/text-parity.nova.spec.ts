import { textParity } from './text-parity.ts'
import { ENTRIES } from './text-parity-entries.ts'
import { GAPS, KNOWN } from './text-parity-known.ts'

// nova: shadcn's pages in packages/base/gate/reference/shadcn-nova/
textParity('nova', ENTRIES, KNOWN.nova, GAPS)
