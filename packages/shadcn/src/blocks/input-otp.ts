import type { BlockDef, Node, Setting } from '@culmjs/core'
import { buttonKit } from './button.ts'
import { buttonValues } from '../styles/button.ts'
import { cardKit } from './card.ts'
import { cardValues } from '../styles/card.ts'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf } from './style.ts'
import { controlKit } from './text-control.ts'
import { noLine } from './field.ts'
import { postsSetting } from './control.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'
import { scripted } from './scripted.ts'

// shadcn.input-otp: shadcn v4 input-otp.tsx at c666d3cf (the `input-otp` library), the docs' previews (measured on ui.shadcn.com/docs/components/base/input-otp, 2026-12-28).
// One real field posts the code. The island `shadcn-input-otp` (src/islands/input-otp.ts) lays it, unseen, over a row of slots and writes each character into its slot; without script the row is not drawn and the field is a plain text control.
type Look = { name: string; groups: number[]; value?: string; label?: string; description?: string; disabled?: boolean; invalid?: boolean; pattern?: string; rtl?: boolean; form?: boolean }
const LOOKS: Record<string, Look> = {
  default: { name: 'Default', groups: [6], value: '123456' },
  digits: { name: 'Digits only', groups: [6], label: 'Digits Only', pattern: 'digits' },
  separator: { name: 'Separator', groups: [2, 2, 2] },
  pattern: { name: 'Pattern', groups: [3, 3], value: '123456', pattern: 'digits' },
  disabled: { name: 'Disabled', groups: [3, 3], value: '123456', disabled: true },
  controlled: { name: 'Controlled', groups: [6], description: 'Enter your one-time password.' },
  invalid: { name: 'Invalid', groups: [2, 2, 2], value: '000000', invalid: true },
  'four-digits': { name: 'Four digits', groups: [4], pattern: 'digits' },
  alphanumeric: { name: 'Alphanumeric', groups: [3, 3], pattern: 'alphanumeric' },
  // the docs' Arabic preview: the words and the slots read right to left
  rtl: { name: 'Right to left', groups: [6], label: 'رمز التحقق', value: '123456', rtl: true },
  form: { name: 'Form', groups: [3, 3], label: 'Verification code', description: 'I no longer have access to this email address.', form: true },
}
/** The slot counts the `layout` setting offers: every look holds all of them, and keeps one. */
const LAYOUTS: Record<string, number[]> = { '4': [4], '6': [6], '8': [8], '3+3': [3, 3], '2+2+2': [2, 2, 2], '4+4': [4, 4] }
/** The setting's words for each. */
const LAYOUT_NAMES: Record<string, string> = { '4': '4 slots', '6': '6 slots', '8': '8 slots', '3+3': '2 groups of 3', '2+2+2': '3 groups of 2', '4+4': '2 groups of 4' }
/** The ids of a layout's parts in the row: its groups and the dashes between them. */
const partsOfLayout = (key: string) => LAYOUTS[key].flatMap((_, k) => (k ? [`m${key.replaceAll('+', '')}x${k}`, `g${key.replaceAll('+', '')}x${k}`] : [`g${key.replaceAll('+', '')}x${k}`]))
/** What a character may be: the root's `data-s-chars`, which the island reads. */
const PATTERNS = ['digits', 'alphanumeric', 'any']
const EMPTY = '\u00a0'

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
// The form's slots are not a set width: each takes its share of the row and shrinks where the card is narrower than it (8 slots on a phone). Core never shrinks a set width, and live does not shrink at all (its slots stay 44 and its row is clipped): fitting is ours.
const share = (n: number) => ({ grow: 0, basis: px(n) })
/** The form's row at full size: 44 px slots, a 24 px dash between groups, 8 px around it. */
const rowWidth = (groups: number[]) => groups.reduce((a, n) => a + n * 44, 0) + (groups.length - 1) * 40
const ready = (decl: Record<string, unknown>) => [{ state: 'ready', is: 'yes', decl }]

export function inputOtpKit(style: StyleName): BlockDef {
  const { values: v, controlLayers } = controlKit(style)
  const ny = style === 'new-york'
  const size = ny ? 36 : 32
  const card = cardValues[style]
  const { styleOf } = buttonKit(style)
  const tree = (look: string): Node => {
    const l = LOOKS[look]
    // the form preview's slots are 44 x 48 with 20 px characters
    const [w, h, font] = l.form ? [44, 48, 20] : [size, size, 14]
    // the form preview's words stand in shadcn's Field: its gap (12, 8 and 12 px) between them, its description on a 1.5 line
    const gap = l.form ? fieldLayoutValues[style].field : 8
    let at = 0
    let key = ''
    const ring = (color: unknown) => [{ x: 0, y: 0, blur: 0, spread: 3, color }]
    const slot = (first: boolean, last: boolean): Node => {
      const i = at++
      const char = l.value?.[i]
      const radius = [first ? v.radius : 0, last ? v.radius : 0, last ? v.radius : 0, first ? v.radius : 0]
      const xs = v.xs ? [{ style: 'shadcn-shadow-xs' }] : []
      const lit = { borderColor: c('ring'), z: 1, shadow: [...ring(v.ring), ...xs] }
      return {
        id: `s${key}x${i}`,
        kind: 'column',
        name: 'Slot',
        slot: l.form ? share(w) : {},
        state: [{ name: 'at', values: ['off', 'on', 'bad'], initial: 'off' }],
        style: {
          base: {
            position: 'relative', ...(l.form ? {} : { width: px(w) }), height: px(h), justify: 'center', align: 'center', radius,
            border: { width: 1, color: c('input'), sides: first ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'bottom'] },
            bg: v.fill.light,
            ...(v.xs ? { shadow: xs[0] } : {}),
            transition: { what: 'all', ms: style === 'rhea' ? 200 : 150, ease: 'smooth' },
          },
          ...(v.fill.dark ? { dark: { bg: v.fill.dark } } : {}),
          // the stack's `bad` marks a wrong code, the slot's `at` lights it
          when: [
            { state: 'bad', is: 'yes', decl: { borderColor: c('destructive') } },
            { state: 'at', is: 'on', decl: lit },
            { state: 'at', is: 'bad', decl: { z: 1, borderColor: c('destructive'), shadow: [...ring(DESTRUCTIVE_TINT[20].light), ...xs] }, dark: { shadow: [...ring(DESTRUCTIVE_TINT[40].dark), ...xs] } },
          ],
        } as never,
        children: [
          { id: `s${key}x${i}t`, kind: 'text', name: 'Character', slot: {}, props: { level: 'p', runs: [{ text: char ?? EMPTY }] }, style: { base: { margin: 0, size: font, lineHeight: (font + 6) / font, textAlign: 'center' } } },
          // a border, not a fill: forced colours keep it. The module shows it.
          { id: `s${key}x${i}c`, kind: 'column', name: 'Caret', slot: {}, style: { base: { position: 'absolute', inset: { left: pct(50), top: pct(50) }, width: px(1), height: px(16), margin: [-8, 0, 0, 0], borderLeft: { width: 1, color: c('foreground') }, opacity: 0 } } as never },
        ],
      }
    }
    const group = (n: number, k: number): Node => ({
      id: `g${key}x${k}`,
      kind: 'row',
      name: 'Group',
      slot: l.form ? share(n * w) : {},
      style: { base: { gap: 0, wrap: false, ...(l.form ? {} : { width: 'fit' }), radius: v.radius }, ...(ny ? {} : { when: [{ state: 'bad', is: 'yes', decl: { shadow: ring(DESTRUCTIVE_TINT[20].light) }, dark: { shadow: ring(DESTRUCTIVE_TINT[40].dark) } }] }), phone: { direction: 'row' } } as never,
      children: Array.from({ length: n }, (_, j) => slot(j === 0, j === n - 1)),
    })
    // lucide's minus as a filled capsule: a shape's stroke has no round caps (shape-stroke-caps)
    const separator = (k: number): Node => ({
      id: `m${key}x${k}`,
      kind: 'shape',
      name: 'Separator',
      slot: {},
      props: { geometry: { type: 'path', d: 'M5 11h14a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2z', view: [24, 24] }, fill: 'currentColor', label: 'separator' },
      // New York's icon keeps lucide's own 24 px, and so does the form preview's
      style: { base: { width: px(ny || l.form ? 24 : 16), height: px(ny || l.form ? 24 : 16) } },
    } as never)
    const text = (id: string, name: string, words: string, decl: Record<string, unknown>, props: Record<string, unknown> = {}): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words || EMPTY }], ...props }, style: { base: { margin: 0, size: 14, ...decl, ...(words ? {} : { hidden: true }) } } as never })
    const slots = Object.entries(LAYOUTS).flatMap(([layout, groups]) => {
      key = layout.replaceAll('+', '')
      at = 0
      return groups.flatMap((n, k) => (k ? [separator(k), group(n, k)] : [group(n, k)]))
    })
    const label = text('label', 'Label', l.label ?? '', { weight: 500, lineHeight: 1.375, textAlign: 'start' }, l.rtl ? { dir: 'rtl' } : {})
    const box: Node = {
      id: 'box',
      kind: 'column',
      name: 'Code',
      // at the label's edge: a site's `centreMaxWidth` centres what has a maximum width and no alignment of its own
      slot: { align: 'start' },
      // shadcn's `has-disabled:opacity-50` is on the slots' container, not on the label
      style: { base: { position: 'relative', ...(l.form ? { width: pct(100), maxWidth: px(rowWidth(LAYOUTS[l.groups.join('+')])) } : { width: 'fit' }), ...(l.disabled ? { opacity: 0.5 } : {}) } } as never,
      children: [
        {
          id: 'row',
          kind: 'row',
          name: 'Slots',
          slot: {},
          // unseen until the script fills it, and there from the start: the field lies over it, at the slots' size, so nothing moves.
          // The docs' New York, Nova and Rhea: only New York's dash and the form preview's stand off the slots.
          style: { base: { gap: ny || l.form ? 8 : 0, wrap: false, align: 'center', ...(l.form ? { width: pct(100) } : {}), opacity: 0 }, phone: { direction: 'row' }, when: ready({ opacity: 1 }) } as never,
          children: slots,
        },
        {
          id: 'code',
          kind: 'field',
          name: 'Code',
          slot: {},
          props: { name: 'name', input: 'text', placeholder: 'One-time code', ...(l.value ? { value: l.value } : {}), ...(l.disabled ? { disabled: true } : {}) },
          style: (() => {
            const s = noLine(controlLayers({ minHeight: l.form ? h : v.input.minHeight, padding: [v.input.py, v.input.px, v.input.py, v.input.px] })) as { base: Record<string, unknown> }
            Object.assign(s.base, { position: 'absolute', inset: { left: px(0), top: px(0), right: px(0), bottom: px(0) }, margin: 0 })
            return s
          })() as never,
        },
      ],
    }
    const description = text('description', 'Description', l.description ?? '', { lineHeight: l.form ? 1.5 : 20 / 14, textAlign: l.form ? 'start' : 'center' })
    const stack = (children: Node[]): Node => ({
      id: 'stack',
      kind: 'column',
      name: 'Code and words',
      slot: {},
      state: [
        { name: 'ready', values: ['no', 'yes'], initial: 'no' },
        { name: 'chars', values: PATTERNS, initial: l.pattern ?? 'any' },
        { name: 'bad', values: ['no', 'yes'], initial: l.invalid ? 'yes' : 'no' },
        { name: 'rtl', values: ['no', 'yes'], initial: l.rtl ? 'yes' : 'no' },
      ],
      style: { base: { gap, width: l.form ? pct(100) : 'fit', maxWidth: pct(100) } } as never,
      children,
    })
    if (l.form) return formTree(stack, label, box, description, gap)
    return { id: 'root', kind: 'column', name: 'One-time password', slot: {}, style: { base: { width: 'fit', maxWidth: pct(100) } } as never, children: [scripted('input-otp', [stack([label, box, description])])] }
  }
  // the docs' form preview: a card that posts. Resend and the two other links go where the site points them.
  const formTree = (stack: (children: Node[]) => Node, label: Node, box: Node, description: Node, gap: number): Node => {
    const parts = card.padOn === 'parts'
    const sides: [number, number, number, number] = [0, card.pad, 0, card.pad]
    const shell = cardKit(style).looks[0].tree.style as { base: Record<string, unknown>; dark?: unknown }
    const muted = { margin: 0, size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }
    // as shadcn's FieldDescription link: muted and underlined, so the site's link colour stays out; no hover on a run (gap run-link-hover)
    const linked = (words: string) => ({ text: words, link: { page: '/' }, style: { underline: true, underlineOffset: 4, color: c('muted-foreground') } })
    description.props = { level: 'p', runs: [linked('I no longer have access to this email address.')] } as never
    Object.assign((description.style as { base: object }).base, { color: c('muted-foreground') })
    const resend: Node = {
      id: 'resend',
      kind: 'button',
      name: 'Resend',
      slot: {},
      props: { label: 'Resend Code', link: { page: '/' } },
      style: (() => {
        const s = styleOf('outline', 'xs') as { base: Record<string, unknown> }
        const [t, r, b] = s.base.padding as number[]
        // the icon stands in the left padding; New York's `has-[>svg]:px-1.5` is 6 px a side
        const side = ny ? 6 : r
        s.base.padding = [t, side, b, side + 16]
        // never narrower than its icon and words: the label wraps, as beside shadcn's `shrink-0` button
        s.base.minWidth = 'fit'
        return s
      })() as never,
      children: [
        {
          // lucide's refresh-cw at 12 px, behind the label
          id: 'resendicon',
          kind: 'shape',
          name: 'Icon',
          slot: {},
          placement: { mode: 'behind', x: 8, y: 5 },
          props: { geometry: { type: 'path', d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5', view: [24, 24] }, fill: 'none', stroke: { color: 'currentColor', width: 2 }, label: '' },
          style: { base: { width: px(12), height: px(12) } },
        } as never,
      ],
    }
    const band = card.footer === 'band'
    return {
      id: 'root',
      kind: 'form',
      name: 'Verification form',
      slot: {},
      props: { formId: 'verify' },
      style: { base: { ...shell.base, ...(band ? { padding: [card.pad, 0, 0, 0] } : {}), width: pct(100), maxWidth: px(448), gap: card.gap }, ...(shell.dark ? { dark: shell.dark } : {}) } as never,
      children: [
        {
          id: 'head',
          kind: 'column',
          name: 'Head',
          slot: {},
          style: { base: { gap: card.headGap, ...(parts ? { padding: sides } : {}) } },
          children: [
            { id: 'title', kind: 'text', name: 'Title', slot: {}, props: { level: 'h3', runs: [{ text: 'Verify your login' }] }, style: { base: { margin: 0, size: card.title.size, weight: card.title.weight, lineHeight: card.title.lineHeight } } },
            { id: 'intro', kind: 'text', name: 'Intro', slot: {}, props: { level: 'p', runs: [{ text: 'Enter the verification code we sent to your email address: ' }, { text: 'm@example.com', style: { weight: 500 } }, { text: '.' }] }, style: { base: muted } },
          ],
        },
        {
          id: 'content',
          kind: 'column',
          name: 'Content',
          slot: {},
          ...(parts ? { style: { base: { padding: sides } } } : {}),
          children: [scripted('input-otp', [stack([{ id: 'labelrow', kind: 'row', name: 'Label row', slot: {}, style: { base: { justify: 'between', align: 'center', gap: 8, wrap: false }, phone: { direction: 'row' } }, children: [label, resend] }, box, description])])],
        },
        {
          id: 'foot',
          kind: 'column',
          name: 'Footer',
          slot: {},
          style: { base: { gap, ...(band ? { padding: card.pad, bg: c('muted-50'), borderTop: { width: 1, color: c('border') }, radius: [0, 0, card.radius, card.radius] } : parts ? { padding: sides } : {}) } },
          children: [
            { id: 'verify', kind: 'button', name: 'Verify', slot: {}, props: { label: 'Verify', type: 'submit' }, style: (() => {
              const s = styleOf('default') as { base: Record<string, unknown> }
              // New York's button has no border to clip its fill inside, as the screens' submit
              Object.assign(s.base, { width: pct(100), minHeight: px(0), ...(buttonValues[style].clip ? {} : { borderWidth: 0 }) })
              return s
            })() as never },
            { id: 'help', kind: 'text', name: 'Help', slot: {}, props: { level: 'p', runs: [{ text: 'Having trouble signing in? ' }, linked('Contact support')] }, style: { base: muted } },
          ],
        },
      ],
    } as never
  }
  const settings: Setting[] = [
    // a blank label is not drawn, any words draw it
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs.0.text' }, { do: 'choose', options: { '': { write: { 'label.style.base.hidden': true } }, named: {} }, default: 'named' }] },
    { key: 'layout', label: 'Slots', type: 'select', options: Object.keys(LAYOUTS).map((value) => ({ label: LAYOUT_NAMES[value], value })), actions: [{ do: 'choose', options: Object.fromEntries(Object.keys(LAYOUTS).map((k) => [k, { parts: partsOfLayout(k), write: { 'box.style.base.maxWidth': px(rowWidth(LAYOUTS[k])) } }])), default: '6' }] },
    { key: 'pattern', label: 'Characters', type: 'select', options: PATTERNS.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: 'stack.state.1.initial' }] },
    { key: 'invalid', label: 'Invalid', type: 'switch', actions: [{ do: 'choose', options: chooseOf({ true: { 'stack.state.2.initial': 'yes' }, false: { 'stack.state.2.initial': 'no' } }), default: 'false' }] },
    { key: 'disabled', label: 'Disabled', type: 'switch', actions: [{ do: 'choose', options: chooseOf({ true: { 'code.props.disabled': true, 'box.style.base.opacity': 0.5 }, false: {} }), default: 'false' }] },
    postsSetting('code.props.post'),
  ]
  return {
    id: 'shadcn.input-otp',
    version: 1,
    name: 'Input OTP',
    category: 'forms',
    guide:
      'A one-time code in slots over a real field that posts and pastes. Put it in a shadcn.form; the form look is one (set its links). Looks: default, digits, separator, pattern, disabled, controlled, invalid, four-digits, alphanumeric, rtl, form. Settings: label, slots, characters, invalid, disabled, posts (as `name`, a name field\'s key too). Fewer slots: delete. Alphanumeric: letter keys. Form look: culm.json limits css 24000. No script: a text field, no invalid sign. Site only.',
    looks: Object.entries(LOOKS).map(([id, l]) => ({ id, name: l.name, tree: tree(id), optional: Object.keys(LAYOUTS).filter((k) => k !== l.groups.join('+')).flatMap(partsOfLayout) })),
    settings,
  }
}

export const inputOtpBlock: BlockDef = inputOtpKit('new-york')
