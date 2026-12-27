import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { questionnaireValues } from '../styles/questionnaire.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { merged } from './style.ts'

// shadcn.questionnaire: bases/base/ui/questionnaire.tsx at c666d3cf with registry/styles/style-<style>.css (.cn-questionnaire*); every number is in styles/questionnaire.ts.
// A questionnaire is a column of one question at a time: a progress text, an item (title, description, choices) and the actions (Previous, Next, Submit). The primitive (@shadcn/react/questionnaire) is not in the pin: its states and
// text are the kit's own (core's states runtime, a script: `step` holds the question shown, `q1` and `q3` the choice of a single-choice question, `m1` to `m3` the choices of the multiple one).
// A choice is shadcn's: a bordered row holding an indicator (a round dot, or a check in a square), the label and its description, and a transparent button over the whole row (`absolute inset-0 opacity-0`, shadcn's input).
// Not drawn (gaps): the freeform input, the skip, the answer shortcuts, validation and its error, a disabled choice, and the dialog and card compositions; Next always goes on.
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

  // Two `when` nodes a choice (the checked layer and the filled disc) carry the whole checked look, so the row, the indicator and the label share their classes across the nine choices: css per node is what the page ceiling counts.
  // The layer lies over the row's fill and border (inset -1, drawn above the non-positioned indicator); the filled indicator with its dot or check lies over both; the label is positioned so it paints over the layer.
  // The layer, the disc, the dot and the indicator are columns: each is empty or holds one child that fills it, so it draws as a row would, and a row costs about 27 B a node more for its phone rule.
  // A pick eases over 150 ms as shadcn's `transition-colors` does: the layer (fill and border) is always there at `opacity: 0` and fades in, which over the same row draws shadcn's colours part way (within a few levels at 37, 75 and 112 ms); the disc is above it, in the indicator, and does not ease. Easing the fill and border as well (`all`) flashes the border dark part way.
  const choice = (q: number, k: number, ch: Choice, multiple: boolean): Node => {
    const state = multiple ? `m${k + 1}` : `q${q + 1}`
    const is = multiple ? 'on' : ch.value
    const id = `c${q + 1}${k + 1}`
    const discRadius = multiple ? v.indicator.radius : 999
    const checked: Node = {
      id: `${id}o`,
      kind: 'column',
      name: 'Checked',
      slot: {},
      style: {
        // a translucent fill (Rhea) stops at the border (bgClip padding): the layer's border lies over the row's own border and not over its own fill too. The row's border still shows through it, which the reference's fill hides: Rhea light is within 2 levels and dark 10 lighter along the outline, Nova is off at the rounded corners only, 3 to 10 levels (gap questionnaire-checked-border)
        base: { position: 'absolute', inset: { top: px(-1), right: px(-1), bottom: px(-1), left: px(-1) }, radius: v.choice.radius, opacity: 0, bg: v.choice.checkedBg, border: { width: 1, color: v.choice.checkedBorder }, transition: { what: 'opacity', ms: 150, ease: 'smooth' }, ...(v.choice.clipChecked ? { bgClip: 'padding' as const } : {}) },
        when: [{ state, is, decl: { opacity: 1 } }],
      },
    }
    // The filled disc is inside the indicator, not in the layer, so it shows at once as shadcn's does (no transition) and sits where the indicator is in both directions. Its -1 margin covers the indicator's border (the column stretches it to 16 px wide); positioned, it paints over the layer.
    // A checkbox's disc holds its check. A radio's disc is its own dot, what a thick border of primary leaves of a primary-foreground fill: one node less, which pairs of blocks need under the page ceiling (gap questionnaire-radio-ring).
    // Where dark has its own dot size (Rhea) the dot is a child: its two sizes are then written once, and not on each choice's own class.
    const mark: Node | undefined = multiple
      ? { id: `${id}k`, kind: 'icon', name: 'Check', slot: {}, props: { name: 'check' }, style: { base: { size: 14, width: px(14), color: c('primary-foreground') } } }
      : v.indicator.darkDot
        ? { id: `${id}d`, kind: 'column', name: 'Dot', slot: {}, style: { base: { width: px(v.indicator.dot), height: px(v.indicator.dot), radius: 999, bg: c('primary-foreground') }, dark: { width: px(v.indicator.darkDot), height: px(v.indicator.darkDot) } } }
        : undefined
    const filled = { bg: c('primary'), border: { width: 1, color: c('primary') } }
    const disc: Node = {
      id: `${id}f`,
      kind: 'column',
      name: 'Filled indicator',
      slot: {},
      style: {
        base: { position: 'relative', margin: -1, radius: discRadius, opacity: 0, ...(multiple ? filled : mark ? { height: px(16), align: 'center' as const, justify: 'center' as const, ...filled } : { height: px(16), bg: c('primary-foreground'), border: { width: (16 - v.indicator.dot) / 2, color: c('primary') } }) },
        when: [{ state, is, decl: { opacity: 1 } }],
      },
      ...(mark ? { children: [mark] } : {}),
    }
    const indicator: Node = {
      id: `${id}i`,
      kind: 'column',
      name: 'Indicator',
      slot: {},
      style: {
        base: { width: px(16), height: px(16), margin: [2, 0, 0, 0], radius: discRadius, border: { width: 1, color: v.indicator.border }, ...(v.indicator.bg ? { bg: v.indicator.bg } : {}) },
        dark: v.indicator.darkBg ? { bg: v.indicator.darkBg } : {},
      },
      children: [disc],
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
        phone: { direction: 'row' },
      },
      children: [
        checked,
        indicator,
        {
          id: `${id}l`,
          kind: 'column',
          name: 'Label',
          slot: { grow: 1 },
          style: { base: { position: 'relative', minWidth: px(0), gap: v.contentGap } },
          children: [text(`${id}t`, 'Title', ch.title, { weight: 500, size: 14, lineHeight: 1.375, color: c('foreground') }), text(`${id}d2`, 'Description', ch.description, { size: 14, lineHeight: 1.375, color: c('muted-foreground') })],
        },
        {
          id: `${id}b`,
          kind: 'button',
          name: 'Choose',
          slot: {},
          props: { label: ch.title, icon: 'chevron-right', iconOnly: true }, // iconOnly: the label is a visually hidden span, so culm check reads no transparent text (as shadcn.item's cover)
          on: [{ on: 'click', do: multiple ? { toggle: state } : { set: state, to: ch.value } }],
          style: { base: { position: 'absolute', z: 10, inset: { top: px(0), right: px(0), bottom: px(0), left: px(0) }, width: 'fill', height: 'fill', padding: 0, bg: TRANSPARENT, color: TRANSPARENT, radius: v.choice.radius }, focus: { outline: 'none', shadow: [ring] } },
        },
      ],
    }
  }

  const edgeOf = (m: unknown): number => (typeof m === 'number' ? m : Array.isArray(m) && typeof m[0] === 'number' ? m[0] : 0)
  const withMinHeight = <S extends { base?: { margin?: unknown } }>(b: S) => ({ ...b, sm: { minHeight: px(44 - 2 * edgeOf(b.base?.margin)) } })
  const button = (id: string, label: string, variant: 'default' | 'outline', on: Node['on'], extra: Record<string, unknown> = {}): Node => ({
    id,
    kind: 'button',
    name: label,
    slot: {},
    props: { label, ...extra },
    ...(on ? { on } : {}),
    // min-h-11 sm:min-h-0: 44 px tall under 640 px, the button's margin (an edge, where its fill is the box) inside that
    style: withMinHeight(merged(styleOf(variant, 'default'))),
  })

  /** a wrapper hidden on one step (or shown only on it): one `when`, and the buttons inside keep the one class their style gives them */
  const hiddenOn = (id: string, step: string, hidden: boolean, child: Node, slot: Node['slot'] = {}): Node => ({ id, kind: 'row', name: child.name, slot, style: { base: hidden ? {} : { hidden: true }, when: [{ state: 'step', is: step, decl: { hidden } }], phone: { direction: 'row' } }, children: [child] })

  const panel = (q: number, animated: boolean): Node => {
    const spec = QUESTIONS[q]
    const n = q + 1
    return {
      id: `panel${n}`,
      kind: 'column',
      name: `Question ${n}`,
      slot: {},
      style: { base: { gap: v.gap, ...(q ? { hidden: true } : {}) }, when: [1, 2, 3].map((s) => ({ state: 'step', is: String(s), decl: { hidden: s !== n } })) },
      children: [
        text(`progress${n}`, 'Progress', `Question ${n} of ${QUESTIONS.length}`, { size: 12, lineHeight: 16 / 12, weight: 500, color: c('muted-foreground'), minWidth: { n: 14, unit: 'ch' } }),
        {
          id: `item${n}`,
          kind: 'column',
          name: 'Item',
          slot: {},
          style: { base: { gap: v.itemGap } },
      // shadcn's docs example `questionnaire-animated`: the active item fades in and rises 8 px over 300 ms (`data-active:animate-in fade-in-0 slide-in-from-bottom-2 duration-300`), entry only; the progress text and the buttons stay still (the classes are on Questionnaire.Item). shadcn's animate-in runs on var(--tw-ease, ease); core's ease-out is the closest curve (gap dialog-ease-curve)
          ...(animated ? { motion: { trigger: { state: 'step', is: String(n) }, steps: [{ target: 'self' as const, from: { opacity: 0, yPx: 8 }, to: { opacity: 1, yPx: 0 }, durationMs: 300, ease: 'ease-out' as const }] } } : {}),
          children: [
            text(`title${n}`, 'Title', spec.title, { size: 16, lineHeight: v.titleLine / 16, weight: v.titleWeight, color: c('foreground') }, 'h3'),
            text(`description${n}`, 'Description', spec.description, { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }, 'p'),
            { id: `choices${n}`, kind: 'column', name: 'Choices', slot: {}, style: { base: { gap: v.choicesGap } }, children: spec.choices.map((ch, k) => choice(q, k, ch, spec.multiple)) },
          ],
        },
      ],
    }
  }

  const treeOf = (animated: boolean): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Questionnaire',
    slot: {},
    state: [
      { name: 'step', values: ['1', '2', '3'], initial: '1' },
      { name: 'q1', values: ['none', 'delegation', 'questions', 'both'], initial: 'none' },
      { name: 'm1', values: 'on-off', initial: 'off' },
      { name: 'm2', values: 'on-off', initial: 'off' },
      { name: 'm3', values: 'on-off', initial: 'off' },
      { name: 'q3', values: ['none', 'week', 'cycle', 'later'], initial: 'none' },
    ],
    style: { base: { width: 'fill', maxWidth: px(512), gap: v.gap } },
    children: [
      ...[0, 1, 2].map((q) => panel(q, animated)),
      // one Previous, Next and Submit outside the panels, stepping by one: the focused button stays on the page across a step (shadcn moves focus to the new question, core has no focus action: gap questionnaire-step-focus is only for the buttons that give way, Previous on the first question and Next on the last)
      {
        id: 'actions',
        kind: 'row',
        name: 'Actions',
        slot: {},
        style: { base: { width: 'fill', align: 'center', justify: 'end', gap: 8, minHeight: px(32) }, sm: { minHeight: px(44) }, phone: { direction: 'row' } },
        children: [
          hiddenOn('prevw', '1', true, button('prev', 'Previous', 'outline', [{ on: 'click', do: { step: 'step', by: -1, over: ['1', '2', '3'] } }]), { grow: 1 }),
          hiddenOn('nextw', '3', true, button('next', 'Next', 'default', [{ on: 'click', do: { step: 'step', by: 1, over: ['1', '2', '3'] } }])),
          hiddenOn('submitw', '3', false, button('submit', 'Submit', 'default', undefined, { link: { page: '/' } })),
        ],
      },
    ],
  })

  return {
    id: 'shadcn.questionnaire',
    version: 1,
    name: 'Questionnaire',
    category: 'forms',
    guide:
      'Three questions, one at a time (single, multiple, single choice) with Previous, Next and Submit; look animated fades each in. Site only. Settings: title, description (first question), next, previous, submit, submitLink. Not drawn: freeform input, skip, shortcuts, validation. Submit is a link: it does not validate or send the answers. Answers are page states, not exposed to a screen reader as checked.',
    looks: [{ id: 'steps', name: 'Three questions', tree: treeOf(false) }, { id: 'animated', name: 'Three questions, animated', tree: treeOf(true) }],
    settings: [
      set('title', 'First question', 'title1.props.runs'),
      set('description', 'First question description', 'description1.props.runs'),
      set('next', 'Next label', 'next.props.label'),
      set('previous', 'Previous label', 'prev.props.label'),
      set('submit', 'Submit label', 'submit.props.label'),
      { key: 'submitLink', label: 'Submit link', type: 'link', actions: [{ do: 'set', path: 'submit.props.link' }] },
    ],
  }
}

export const questionnaireBlock: BlockDef = questionnaireKit('new-york')
