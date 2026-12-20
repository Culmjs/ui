import { textParity } from './text-parity.ts'
import { FAMILIES } from './text-parity-entries2.ts'
import { GAPS2, KNOWN2 } from './text-parity-known2.ts'

// the controls family in new-york: the entries are in text-parity-entries2.ts, what is found and understood in text-parity-known2.ts
textParity('new-york', FAMILIES.controls, KNOWN2['new-york'], GAPS2)
