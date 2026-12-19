// The page recipes of lane n5 (trace, code-block, questionnaire), kept apart from build-style-reference.ts so the lanes that add pages do not edit the same lines.
// build-style-reference.ts merges `N5_PAGES` into `PAGES`. Types only are imported from it (no cycle at run time).
import type { Classes } from './build-style-reference.ts'

type Of = (component: string) => Classes
type Entry = { note: string; page: (of: Of, head: string) => string; css?: string[] }

/** Lucide's drawings of the icons the kit's `icon` node draws (core's ICONS table), as the svg the Base IconPlaceholder renders (stroke 2, round caps, 24 view). */
const ICON: Record<string, string> = {
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  terminal: '<path d="M12 19h8"/><path d="m4 17 6-6-6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
}
export const svg = (name: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${ICON[name]}</svg>`

// ---------- trace ----------
const TRACE_TITLE = 'Searched for minimumReleaseAge'
export const trace: Entry = {
  note: `Base UI's markup: a Collapsible's trigger is a button with aria-expanded (and data-panel-open when open), its panel has data-open (a closed one data-closed and hidden). The shimmer, scroll-fade and scrollbar utilities are attachment-utilities.css (the pin has no globals.css). The pages are static, so the running title is shot at t=0 (the gate's \`pause: 0\`).
     Children of a flex flex-col gap-4 p-6 column: 1 a line, 2 a running line, 3 an error line, 4 a pending line, 5 a line with a description, 6 a collapsible row (closed), 7 the same open, 8 a group of three lines, 9 a link row (the docs' snippet: a title and an arrow-up-right icon, no icon before the title).`,
  css: ['attachment-utilities.css'],
  page: (of, head) => {
    const t = of('trace')
    const icon = (name: string, extra = '') => `<span data-slot="trace-icon" aria-hidden="true" class="${t.slot('trace-icon')}${extra}">${svg(name)}</span>`
    const title = (words: string) => `<span data-slot="trace-title" class="${t.slot('trace-title')}">${words}</span>`
    const line = (name: string, words: string, status = '', description = '', trailing = '') =>
      `<span data-slot="trace-line"${status ? ` data-status="${status}"` : ''} class="${t.slot('trace-line')}">${icon(name)}${title(words)}${description ? `<span data-slot="trace-description" class="${t.slot('trace-description')}">${description}</span>` : ''}${trailing}</span>`
    const root = (inner: string) => `    <div data-slot="trace" class="${t.slot('trace')}">${inner}</div>`
    const chevron = `<span data-slot="trace-icon" aria-hidden="true" class="${t.merge(t.slot('trace-icon'), 'transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90')}">${svg('chevron-right')}</span>`
    const row = (open: boolean) =>
      root(`<div data-slot="trace-collapsible"${open ? ' data-open' : ''} class="${t.slot('trace-collapsible')}"><button type="button" data-slot="trace-collapsible-trigger" aria-expanded="${open}"${open ? ' data-panel-open' : ''} class="${t.slot('trace-collapsible-trigger')}">${line('terminal', 'Ran node --version')}${chevron}</button><div data-slot="trace-collapsible-content" ${open ? 'data-open' : 'data-closed hidden'} class="${t.slot('trace-collapsible-content')}"><div data-slot="trace-collapsible-content-inner" class="${t.slot('trace-collapsible-content-inner')}">v24.18.0</div></div></div>`)
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${root(line('search', TRACE_TITLE))}
${root(line('terminal', 'Running pnpm build', 'running'))}
${root(line('terminal', 'Failed to run pnpm lint', 'error'))}
${root(line('terminal', 'Run pnpm test', 'pending'))}
${root(line('file', 'Edited trace.tsx', '', '+12 -3'))}
${row(false)}
${row(true)}
${root([line('search', TRACE_TITLE), line('file', 'Read package.json'), line('terminal', 'Ran pnpm install')].join(''))}
${root(`<a href="https://docs.astro.build" target="_blank" rel="noreferrer"><span data-slot="trace-line" class="${t.slot('trace-line')}">${title('Install Astro')}${icon('external')}</span></a>`)}
  </div>
</main>
`
  },
}


// ---------- code-block ----------
// Plain text in place of shadcn's highlighted tokens (the docs' useHighlightedCode is the app's shiki): the kit draws the same text in one colour, so the page does too.
const BUILD = ['$ pnpm build', '> next build', '', '   ▲ Next.js 16.0.0', '   Creating an optimized production build ...', ' ✓ Compiled successfully in 4.2s', ' ✓ Generating static pages (12/12)']
const INSTALL = ['$ pnpm add ai @ai-sdk/react zod', 'Progress: resolved 412, reused 398, downloaded 14, added 14, done', 'dependencies:', '+ @ai-sdk/react 3.0.12', '+ ai 6.0.12', '+ zod 4.1.12', 'Done in 2.8s using pnpm v10.18.0']
const ERROR = ["TypeError: Cannot read properties of undefined (reading 'map')", '    at MessageList (components/message-list.tsx:18:22)', '    at renderWithHooks (react-dom.development.js:16305:18)']
const SOURCE = ['import { streamText } from "ai"', '', 'export async function POST(request: Request) {', '  const { messages } = await request.json()', '', '  const result = streamText({', '    model: "anthropic/claude-sonnet-4.5",', '    messages,', '  })', '', '  return result.toUIMessageStreamResponse()', '}']
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const codeBlock: Entry = {
  note: `Base UI's markup (bases/base/ui/code-block.tsx) with registry/styles/style-<style>.css. The docs' examples draw their lines with shiki tokens, which are the app's: the lines here are plain text, one colour, as the kit draws them. The shimmer, scroll-fade and scrollbar utilities are attachment-utilities.css (the pin has no globals.css).
     Children of a flex flex-col gap-4 p-6 column: 1 plain, 2 header (an icon title and a copy button), 3 destructive (header and copy button), 4 line numbers, 5 diff (a header, numbered lines, one removed and one added), 6 highlighted lines (four), 7 small (a header), 8 floating actions (no header: the copy button is \`absolute\`, shown always: the kit has no reveal on hover and focus-within).`,
  css: ['attachment-utilities.css'],
  page: (of, head) => {
    const t = of('code-block')
    const b = of('button')
    const root = (inner: string, o: { variant?: string; size?: string } = {}) =>
      `    <div data-slot="code-block" data-variant="${o.variant ?? 'default'}" data-size="${o.size ?? 'default'}" class="${t.cva('codeBlockVariants', { variant: o.variant ?? 'default' })}">${inner}</div>`
    const copy = `<button type="button" data-slot="button" aria-label="Copy" class="${t.merge(b.variant('ghost', 'icon-xs'), t.slot('code-block-copy-button'))}">${svg('copy')}</button>`
    const header = (title: string, icon = '', actions = true) =>
      `<div data-slot="code-block-header" class="${t.slot('code-block-header')}"><div data-slot="code-block-title" class="${t.slot('code-block-title')}">${icon ? svg(icon) : ''}${title}</div>${actions ? `<div data-slot="code-block-actions" class="${t.slot('code-block-actions')}">${copy}</div>` : ''}</div>`
    const plain = (lines: string[]) => `<pre data-slot="code-block-content" dir="ltr" tabindex="0" style="counter-reset: line 0" class="${t.slot('code-block-content')}"><code data-slot="code-block-code" class="${t.slot('code-block-code')}">${esc(lines.join('\n'))}</code></pre>`
    const line = (text: string, variant = 'default') =>
      `<span data-slot="code-block-line" data-variant="${variant}" class="${t.cva('codeBlockLineVariants', { variant })}"><span data-slot="code-block-line-content" class="min-w-0">${text === '' ? '\n' : esc(text)}</span></span>`
    const numbered = (lines: [string, string?][]) => `<pre data-slot="code-block-content" data-numbered dir="ltr" tabindex="0" style="counter-reset: line 0" class="${t.slot('code-block-content')}"><code data-slot="code-block-code" class="${t.slot('code-block-code')}">${lines.map(([x, v]) => line(x, v)).join('')}</code></pre>`
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${root(plain(BUILD))}
${root(header('Terminal', 'terminal') + plain(INSTALL))}
${root(header('Error', '') + plain(ERROR), { variant: 'destructive' })}
${root(numbered(SOURCE.map((x) => [x])))}
${root(header('components/greeting.tsx', '', false) + numbered([['export function Greeting() {'], ['  return <h1>Hello</h1>', 'removed'], ['  return <h1>Hello, world</h1>', 'added'], ['}']]))}
${root(numbered(SOURCE.map((x, i): [string, string] => [x, i >= 5 && i <= 8 ? 'highlighted' : 'default'])))}
${root(header('Terminal', 'terminal') + plain(INSTALL), { size: 'sm' })}
${root(`<div data-slot="code-block-actions" class="${t.slot('code-block-actions')}">${copy}</div>${plain(BUILD)}`)}
  </div>
</main>
`
  },
}


// ---------- questionnaire ----------
// The primitive (@shadcn/react/questionnaire) is not in the pin: the attributes it writes (data-type, data-checked) and its progress text are the kit's reading of the class strings, which ask for them
// (`group-data-[type=radio]/questionnaire-choice`, `data-checked:`), and the questions are the docs' example's.
type Choice = [title: string, description: string]
const QUESTIONS: { title: string; description: string; multiple: boolean; choices: Choice[] }[] = [
  { title: 'What should we prototype next?', description: 'Choose one direction or write another answer.', multiple: false, choices: [['Sub-agent delegation', 'Show when work is delegated and what comes back.'], ['Question prompts', 'Show choices while the agent waits for input.'], ['Both together', 'Explore one unified interaction pattern.']] },
  { title: 'Which signals matter most?', description: 'Select all that apply.', multiple: true, choices: [['Progress', 'What the agent has finished so far.'], ['Decisions', 'Choices the agent made for you.'], ['Risks', 'Anything that could go wrong.']] },
  { title: 'When do you need it?', description: 'Pick a rough timeline.', multiple: false, choices: [['This week', 'A quick prototype to react to.'], ['This cycle', 'A considered pass with review.'], ['Later', 'No rush: capture the idea for now.']] },
]
export const questionnaire: Entry = {
  note: `Base UI's markup for the styles (bases/base/ui/questionnaire.tsx with registry/styles/style-<style>.css), the primitive's own attributes written as the class strings read them. Children of a flex flex-col gap-4 p-6 column, each a Questionnaire at max-w-lg showing one question: 1 the first question, nothing chosen; 2 the first question with the first choice chosen; 3 the second (multiple) question with the first and third chosen, Previous and Next; 4 the third question with Submit.
     Not on the page: the freeform input, the skip, the shortcuts, the error (the kit has none of them).`,
  page: (of, head) => {
    const t = of('questionnaire')
    const b = of('button')
    const choice = (title: string, description: string, multiple: boolean, checked: boolean) =>
      `<label data-slot="questionnaire-choice" data-type="${multiple ? 'checkbox' : 'radio'}"${checked ? ' data-checked' : ''} class="${t.slot('questionnaire-choice')}"><input data-slot="questionnaire-choice-input" type="${multiple ? 'checkbox' : 'radio'}"${checked ? ' checked' : ''} class="${t.expand('cn-questionnaire-choice-input absolute inset-0 z-10 size-full cursor-pointer opacity-0')}"><span aria-hidden="true" data-slot="questionnaire-choice-indicator" class="${t.slot('questionnaire-choice-indicator')}"><span data-slot="questionnaire-choice-indicator-dot" class="${t.slot('questionnaire-choice-indicator-dot')}"></span>${svg('check', ` data-slot="questionnaire-choice-indicator-check" class="${t.slot('questionnaire-choice-indicator-check')}"`)}</span><span data-slot="questionnaire-choice-label" class="${t.expand('cn-questionnaire-choice-label cn-questionnaire-choice-content flex min-w-0 flex-1 flex-col leading-snug')}"><span class="font-medium">${title}</span><span data-slot="questionnaire-choice-description" class="${t.slot('questionnaire-choice-description')}">${description}</span></span></label>`
    const button = (variant: string, col: string, slot: string, label: string) =>
      `<button type="button" data-slot="questionnaire-${slot}" class="${t.merge(b.variant(variant, 'default'), t.expand(`cn-questionnaire-${slot} ${col} row-start-1 min-h-11 sm:min-h-0`))}">${label}</button>`
    const cell = (q: number, checked: number[], last = false) => {
      const spec = QUESTIONS[q]
      const actions = `${q ? button('outline', 'col-start-1 justify-self-start', 'previous', 'Previous') : ''}${last ? button('default', 'col-start-3 justify-self-end', 'submit', 'Submit') : button('default', 'col-start-3 justify-self-end', 'next', 'Next')}`
      return `    <div data-slot="questionnaire" class="${t.merge(t.slot('questionnaire'), 'max-w-lg')}"><div data-slot="questionnaire-progress" class="${t.slot('questionnaire-progress')}">Question ${q + 1} of 3</div><div data-slot="questionnaire-item" class="${t.slot('questionnaire-item')}"><h3 data-slot="questionnaire-title" class="${t.slot('questionnaire-title')}">${spec.title}</h3><p data-slot="questionnaire-description" class="${t.slot('questionnaire-description')}">${spec.description}</p><div data-slot="questionnaire-choices" class="${t.slot('questionnaire-choices')}">${spec.choices.map(([title, description], k) => choice(title, description, spec.multiple, checked.includes(k))).join('')}</div></div><div data-slot="questionnaire-actions" class="${t.slot('questionnaire-actions')}">${actions}</div></div>`
    }
    return `${head}
<main>
  <div class="flex flex-col gap-4 p-6">
${cell(0, [])}
${cell(0, [0])}
${cell(1, [0, 2])}
${cell(2, [], true)}
  </div>
</main>
`
  },
}

/** `cn-*` names of trace, code-block and questionnaire that have no rule in style-nova.css or style-rhea.css (read both: the rules are .cn-trace, -collapsible-trigger, -line, -icon, -collapsible-content, -collapsible-content-inner; .cn-code-block, -variant-default, -variant-destructive, -header, -footer, -title, -actions, -copy-button, -content, -line, -line-variant-highlighted, -added, -removed; .cn-questionnaire, -progress, -item, -title, -description, -choices, -choice, -choice-indicator, -dot, -check, -choice-content, -choice-description, -shortcut, -input-wrapper, -input, -error, -actions). */
export const N5_HOOKS = [
  'cn-trace-title', 'cn-trace-description', 'cn-trace-collapsible',
  'cn-code-block-code', 'cn-code-block-line-variant-default',
  'cn-questionnaire-choice-input', 'cn-questionnaire-choice-label', 'cn-questionnaire-choice-shortcut', 'cn-questionnaire-previous', 'cn-questionnaire-skip', 'cn-questionnaire-next', 'cn-questionnaire-submit',
]

export const N5_PAGES: Record<string, Entry> = { trace, 'code-block': codeBlock, questionnaire }
