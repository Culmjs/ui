import type { Cell5 } from './exact-n5.ts'

// The cells of the AI elements built after the pilot, by reference page (packages/base/gate/reference/shadcn-rhea/<page>.html): the n-th child of a page is the n-th cell. Shared by exact-ai2.rhea.spec.ts (pixels) and exact-ai-computed.rhea.spec.ts (computed styles and boxes).
const row = 'button, a'
export const CELLS: Record<string, Cell5[]> = {
  'ai-plan': [
    { name: 'plan, done', block: 'shadcn.ai.plan', look: 'done', states: ['rest', 'hover', 'focus-visible'], part: row },
    { name: 'plan, in progress', block: 'shadcn.ai.plan', look: 'in-progress' },
  ],  'ai-task': [
    { name: 'task, closed', block: 'shadcn.ai.task', look: 'task', states: ['rest', 'hover', 'focus-visible'], part: row },
    { name: 'task, open', block: 'shadcn.ai.task', look: 'open' },
  ],
  'ai-queue': [
    { name: 'queue, completed', block: 'shadcn.ai.queue', look: 'completed' },
    { name: 'queue, backlog', block: 'shadcn.ai.queue', look: 'backlog' },
    { name: 'queue, open', block: 'shadcn.ai.queue', look: 'open' },
  ],
  'ai-chain-of-thought': [
    { name: 'chain of thought, collapsed', block: 'shadcn.ai.chain-of-thought', look: 'collapsed' },
    { name: 'chain of thought, open', block: 'shadcn.ai.chain-of-thought', look: 'open' },
  ],
  'ai-terminal': [
    { name: 'terminal, runs', block: 'shadcn.ai.terminal', look: 'runs' },
    { name: 'terminal, open', block: 'shadcn.ai.terminal', look: 'open' },
    { name: 'terminal, failed', block: 'shadcn.ai.terminal', look: 'failed' },
  ],
  'ai-stack-trace': [
    { name: 'stack trace, reset', block: 'shadcn.ai.stack-trace', look: 'reset' },
    { name: 'stack trace, reset open', block: 'shadcn.ai.stack-trace', look: 'reset-open' },
    { name: 'stack trace, invoice', block: 'shadcn.ai.stack-trace', look: 'invoice' },
    { name: 'stack trace, invoice open', block: 'shadcn.ai.stack-trace', look: 'invoice-open' },
  ],
  'ai-test-results': [
    { name: 'test results, run', block: 'shadcn.ai.test-results', look: 'run' },
    { name: 'test results, suites', block: 'shadcn.ai.test-results', look: 'suites' },
  ],
  'ai-subagent': [
    { name: 'subagent, run', block: 'shadcn.ai.subagent', look: 'run' },
    { name: 'subagent, run open', block: 'shadcn.ai.subagent', look: 'run-open' },
    { name: 'subagent, running', block: 'shadcn.ai.subagent', look: 'running' },
    { name: 'subagent, details', block: 'shadcn.ai.subagent', look: 'details' },
  ],
  'ai-subagent': [
    { name: 'subagent, run', block: 'shadcn.ai.subagent', look: 'run' },
    { name: 'subagent, run open', block: 'shadcn.ai.subagent', look: 'run-open' },
    { name: 'subagent, running', block: 'shadcn.ai.subagent', look: 'running' },
    { name: 'subagent, details', block: 'shadcn.ai.subagent', look: 'details' },
  ],
}
