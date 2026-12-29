import test from 'node:test'
import { comboboxExact, comboboxOpenExact } from './exact-combobox.ts'

// the chevron: core's button icon is 1 em of the text colour, shadcn's is 16 px at half opacity (combobox-trigger-icon)
comboboxExact('new-york', [847, 826, 847, 826, 847, 826])

test.todo('gap combobox-trigger-icon: SOURCE.md, Gaps')
comboboxOpenExact('new-york')
