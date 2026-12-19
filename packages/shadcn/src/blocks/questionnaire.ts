import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { questionnaireValues } from '../styles/questionnaire.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { merged } from './style.ts'

// shadcn.questionnaire: bases/base/ui/questionnaire.tsx at c666d3cf with registry/styles/style-<style>.css (.cn-questionnaire*); every number is in styles/questionnaire.ts.
// A questionnaire is a column of one question: a progress text, an item (title, description, choices) and the actions (Previous, Next, Submit). The primitive (@shadcn/react/questionnaire) is not in the pin: its states and
// text are the kit's own (core's states runtime, a script: `q` holds the choice of a single-choice question, `m1` to `m3` the choices of the multiple one).
// One look a question (`single`, `multiple`, `last`), not one look holding all three: the three questions on one page were 26,021 B of css, over core's 16,000 B per-page ceiling (core refuses that page); a question is about 8 KB. The step from one question to the next is not drawn (gap questionnaire-steps).
// A choice is shadcn's: a bordered row holding an indicator (a round dot, or a check in a square), the label and its description, and a transparent button over the whole row (`absolute inset-0 opacity-0`, shadcn's input).
// Not drawn (gaps): the steps between the questions, the freeform input, the skip, the answer shortcuts, validation and its error, a disabled choice, and the dialog and card compositions.
const px = (n: number) => ({ n, unit: 'px' as const })
const TRANSPARENT = '#00000000'

type Choice = { value: string; title: string; description: string }
const QUESTIONS: { title: string; description: string; multiple: boolean; choices: Choice[] }[] = [
  {
    title: 'What should we prototype next?',
    description: 'Choose one direction or write another answer.',
    multiple: false,
    choices: [
      { value: 'delegation', title: 'Sub-agent delegation', description: 'Show when work is delegated and what comes back.' },
      { value: 'questions', title: 'Question prompts', description: 'Show choices while the agent waits for input.' },
      { value: 'both', title: 'Both together', description: 'Explore one unified interaction pattern.' },
    ],
  },
  {
    title: 'Which signals matter most?',
    description: 'Select all that apply.',
    multiple: true,
    choices: [
      { value: 'progress', title: 'Progress', description: 'What the agent has finished so far.' },
      { value: 'decisions', title: 'Decisions', description: 'Choices the agent made for you.' },
      { value: 'risks', title: 'Risks', description: 'Anything that could go wrong.' },
    ],
  },
  {
    title: 'When do you need it?',
    description: 'Pick a rough timeline.',
    multiple: false,
    choices: [
      { value: 'week', title: 'This week', description: 'A quick prototype to react to.' },
      { value: 'cycle', title: 'This cycle', description: 'A considered pass with review.' },
      { value: 'later', title: 'Later', description: 'No rush: capture the idea for now.' },
    ],
  },
]

const set = (key: string, label: string, path: string | string[]): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export function questionnaireKit(style: StyleName): BlockDef {
  const v = questionnaireValues[style]
  const { styleOf } = buttonKit(style)
  const ring = { x: 0, y: 0, blur: 0, spread: 3, color: { style: 'shadcn-ring', alpha: 0.5 } }
  const text = (id: string, name: string, words: string, base: NonNullable<Node['style']>['base'], level: 'span' | 'h3' | 'p' = 'span'): Node => ({ id, kind: 'text', name, slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })

  const choice = (k: number, ch: Choice, multiple: boolean): Node => {
    const state = multiple ? `m${k + 1}` : 'q'
    const is = multiple ? 'on' : ch.value
    const id = `c${k + 1}`
    const when = (decl: NonNullable<Node['style']>['base']) => [{ state, is, decl: decl! }]
    const indicator: Node = {
      id: `${id}i`,
      kind: 'row',
      name: 'Indicator',
      slot: {},
      style: {
        base: { width: px(16), height: px(16), minWidth: px(16), align: 'center', justify: 'center', margin: [2, 0, 0, 0], radius: multiple ? v.indicator.radius : 999, border: { width: 1, color: v.indicator.border }, ...(v.indicator.bg ? { bg: v.indicator.bg } : {}) },
        dark: v.indicator.darkBg ? { bg: v.indicator.darkBg } : {},
        when: when({ bg: c('primary'), border: { width: 1, color: c('primary') } }),
        phone: { direction: 'row' },
      },
      children: [
        multiple
          ? { id: `${id}k`, kind: 'icon', name: 'Check', slot: {}, props: { name: 'check' }, style: { base: { size: 14, width: px(14), minWidth: px(14), hidden: true, color: c('primary-foreground') }, when: when({ hidden: false }) } }
          : { id: `${id}d`, kind: 'row', name: 'Dot', slot: {}, style: { base: { width: px(v.indicator.dot), height: px(v.indicator.dot), radius: 999, bg: c('primary-foreground'), hidden: true }, ...(v.indicator.darkDot ? { dark: { width: px(v.indicator.darkDot), height: px(v.indicator.darkDot) } } : {}), when: when({ hidden: false }), phone: { direction: 'row' } } },
      ],
    }
    return {
      id,
      kind: 'row',
      name: 'Choice',
      slot: {},
      style: {
        base: {
          position: 'relative',
          width: 'fill',
          minHeight: px(44),
          align: 'start',
          gap: v.choice.gap,
          padding: [v.choice.py, v.choice.px, v.choice.py, v.choice.px],
          border: { width: 1, color: v.choice.border },
          radius: v.choice.radius,
          size: 14,
          lineHeight: 20 / 14,
          transition: { what: 'colour', ms: 150, ease: 'smooth' },
        },
        hover: { bg: v.choice.hover },
        dark: { ...(v.choice.darkBg ? { bg: v.choice.darkBg } : {}) },
        // `dark:bg-input/20` is declared after `hover:bg-muted/50` at the same specificity, so in dark the hover paints nothing new where the dark fill is set
        darkHover: { bg: v.choice.darkBg ?? v.choice.hover },
        when: when({ bg: v.choice.checkedBg, border: { width: 1, color: v.choice.checkedBorder } }),
        phone: { direction: 'row' },
      },
      children: [
        indicator,
        {
          id: `${id}l`,
          kind: 'column',
          name: 'Label',
          slot: { grow: 1 },
          style: { base: { minWidth: px(0), gap: v.contentGap } },
          children: [text(`${id}t`, 'Title', ch.title, { weight: 500, size: 14, lineHeight: 1.375, color: c('foreground') }), text(`${id}d2`, 'Description', ch.description, { size: 14, lineHeight: 1.375, color: c('muted-foreground') })],
        },
        {
          id: `${id}b`,
          kind: 'button',
          name: 'Choose',
          slot: {},
          props: { label: ch.title },
          on: [{ on: 'click', do: multiple ? { toggle: state } : { set: state, to: ch.value } }],
          style: { base: { position: 'absolute', z: 10, inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, width: 'fill', height: 'fill', padding: 0, bg: TRANSPARENT, color: TRANSPARENT, radius: v.choice.radius }, focus: { shadow: [ring] } },
        },
      ],
    }
  }

  const edgeOf = (m: unknown): number => (typeof m === 'number' ? m : Array.isArray(m) && typeof m[0] === 'number' ? m[0] : 0)
  const withMinHeight = <S extends { base?: { margin?: unknown } }>(b: S) => ({ ...b, sm: { minHeight: px(44 - 2 * edgeOf(b.base?.margin)) } })
  const button = (id: string, label: string, variant: 'default' | 'outline', extra: Record<string, unknown> = {}): Node => ({
    id,
    kind: 'button',
    name: label,
    slot: {},
    props: { label, ...extra },
    // min-h-11 sm:min-h-0: 44 px tall under 640 px, the button's margin (an edge, where its fill is the box) inside that
    style: withMinHeight(merged(styleOf(variant, 'default'))),
  })

  const look = (q: number): Node => {
    const spec = QUESTIONS[q]
    const n = q + 1
    const last = q === QUESTIONS.length - 1
    const actions: Node[] = [...(q ? [button('prev', 'Previous', 'outline')] : []), last ? button('submit', 'Submit', 'default', { link: { page: '/' } }) : button('next', 'Next', 'default')]
    return {
      id: 'root',
      kind: 'column',
      name: 'Questionnaire',
      slot: {},
      state: spec.multiple
        ? [1, 2, 3].map((k) => ({ name: `m${k}`, values: 'on-off' as const, initial: 'off' }))
        : [{ name: 'q', values: ['none', ...spec.choices.map((ch) => ch.value)], initial: 'none' }],
      style: { base: { width: 'fill', maxWidth: px(512), gap: v.gap } },
      children: [
        text('progress', 'Progress', `Question ${n} of ${QUESTIONS.length}`, { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground'), minWidth: { n: 14, unit: 'ch' } }),
        {
          id: 'item',
          kind: 'column',
          name: 'Item',
          slot: {},
          style: { base: { gap: v.itemGap } },
          children: [
            text('title', 'Title', spec.title, { size: 16, lineHeight: v.titleLine / 16, weight: v.titleWeight, color: c('foreground') }, 'h3'),
            text('description', 'Description', spec.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }, 'p'),
            { id: 'choices', kind: 'column', name: 'Choices', slot: {}, style: { base: { gap: v.choicesGap } }, children: spec.choices.map((ch, k) => choice(k, ch, spec.multiple)) },
          ],
        },
        { id: 'actions', kind: 'row', name: 'Actions', slot: {}, style: { base: { width: 'fill', align: 'center', justify: q ? 'between' : 'end', gap: 8, minHeight: px(32) }, sm: { minHeight: px(44) }, phone: { direction: 'row' } }, children: actions },
      ],
    }
  }

  return {
    id: 'shadcn.questionnaire',
    version: 1,
    name: 'Questionnaire',
    category: 'forms',
    guide:
      'One question of a questionnaire, a look each: a single choice (Next), a multiple choice (Previous, Next) and the last question (Previous, Submit). A page script keeps the answer: site only. Settings: title, description, next, previous, submit, submitLink. Not drawn: the steps between the questions, freeform input, skip, shortcuts, validation.',
    looks: [
      { id: 'single', name: 'Single choice', tree: look(0) },
      { id: 'multiple', name: 'Multiple choice', tree: look(1) },
      { id: 'last', name: 'Last question', tree: look(2) },
    ],
    settings: [
      set('title', 'Question', 'title.props.runs'),
      set('description', 'Question description', 'description.props.runs'),
      set('next', 'Next label', 'next.props.label'),
      set('previous', 'Previous label', 'prev.props.label'),
      set('submit', 'Submit label', 'submit.props.label'),
      { key: 'submitLink', label: 'Submit link', type: 'link', actions: [{ do: 'set', path: 'submit.props.link' }] },
    ],
  }
}

export const questionnaireBlock: BlockDef = questionnaireKit('new-york')
