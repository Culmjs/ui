import test from 'node:test'
import { commandExact } from './exact-command.ts'

// What is left is the icons: core's shape stroke is butt-capped and mitred where lucide's is round (shape-stroke-caps)
commandExact('new-york', [92, 92, 92, 92, 92, 92])

for (const gap of ['command-filter-order', 'command-no-script-input', 'command-dialog-place', 'command-open-ungated']) test.todo(`gap ${gap}: SOURCE.md, Gaps`)
