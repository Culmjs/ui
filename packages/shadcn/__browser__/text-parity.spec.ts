import { textParity } from './text-parity.ts'
import { ENTRIES } from './text-parity-entries.ts'
import { GAPS, KNOWN } from './text-parity-known.ts'

// New York: shadcn's pages in packages/base/gate/reference/shadcn/ (new-york-v4)
textParity('new-york', ENTRIES, KNOWN['new-york'], GAPS)
