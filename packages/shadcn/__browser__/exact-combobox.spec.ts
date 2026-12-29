import test from 'node:test'
import { comboboxExact } from './exact-combobox.ts'

// the chevron: core's button icon is 1 em of the text colour, shadcn's is 16 px at half opacity (combobox-trigger-icon)
comboboxExact('new-york', [1033, 1013, 1033, 1013, 1033, 1013])

test.todo('gap combobox-trigger-icon: SOURCE.md, Gaps')
