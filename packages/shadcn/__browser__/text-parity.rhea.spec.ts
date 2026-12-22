import { textParity } from './text-parity.ts'
import { ENTRIES } from './text-parity-entries.ts'
import { GAPS, KNOWN } from './text-parity-known.ts'

// rhea: shadcn's pages in packages/base/gate/reference/shadcn-rhea/
textParity('rhea', ENTRIES, KNOWN.rhea, GAPS)
