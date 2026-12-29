import type { BlockDef, Node, Setting } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import type { StyleName } from '../styles/index.ts'
import { chooseOf } from './style.ts'
import { controlKit } from './text-control.ts'
import { noLine } from './field.ts'
import { postsSetting } from './control.ts'
import { scripted } from './scripted.ts'

// shadcn.input-otp: shadcn v4 input-otp.tsx at c666d3cf (the `input-otp` library), the docs' previews (measured on ui.shadcn.com/docs/components/base/input-otp, 2026-12-28).
// One real field posts the code. The island `shadcn-input-otp` (src/islands/input-otp.ts) lays it, unseen, over a row of slots and writes each character into its slot; without script the row is not drawn and the field is a plain text control.
type Look = { name: string; groups: number[]; value?: string; label?: string; description?: string; disabled?: boolean; invalid?: boolean; pattern?: string }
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
}
/** What a character may be: the root's `data-s-chars`, which the island reads. */
const PATTERNS = ['digits', 'alphanumeric', 'any']
const EMPTY = '\u00a0'

const px = (n: number) => ({ n, unit: 'px' as const })
const pct = (n: number) => ({ n, unit: '%' as const })
const ready = (decl: Record<string, unknown>) => [{ state: 'ready', is: 'yes', decl }]

export function inputOtpKit(style: StyleName): BlockDef {
  const { values: v, controlLayers } = controlKit(style)
  const ny = style === 'new-york'
  const size = ny ? 36 : 32
  const tree = (look: string): Node => {
    const l = LOOKS[look]
    let at = 0
    const ring = (color: unknown) => [{ x: 0, y: 0, blur: 0, spread: 3, color }]
    const slot = (first: boolean, last: boolean): Node => {
      const i = at++
      const char = l.value?.[i]
      const radius = [first ? v.radius : 0, last ? v.radius : 0, last ? v.radius : 0, first ? v.radius : 0]
      const xs = v.xs ? [{ style: 'shadcn-shadow-xs' }] : []
      const lit = { borderColor: c('ring'), z: 1, shadow: [...ring(v.ring), ...xs] }
      return {
        id: `s${i}`,
        kind: 'column',
        name: 'Slot',
        slot: {},
        state: [{ name: 'at', values: ['off', 'caret', 'full'], initial: 'off' }],
        style: {
          base: {
            position: 'relative', width: px(size), height: px(size), justify: 'center', align: 'center', radius,
            border: { width: 1, color: l.invalid ? c('destructive') : c('input'), sides: first ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'bottom'] },
            bg: v.fill.light,
            ...(v.xs ? { shadow: xs[0] } : {}),
            transition: { what: 'all', ms: style === 'rhea' ? 200 : 150, ease: 'smooth' },
          },
          ...(v.fill.dark ? { dark: { bg: v.fill.dark } } : {}),
          when: ['caret', 'full'].map((is) => ({ state: 'at', is, decl: l.invalid ? { z: 1, shadow: [...ring(DESTRUCTIVE_TINT[20].light), ...xs] } : lit })),
        } as never,
        children: [
          { id: `s${i}t`, kind: 'text', name: 'Character', slot: {}, props: { level: 'p', runs: [{ text: char ?? EMPTY }] }, style: { base: { margin: 0, size: 14, lineHeight: 20 / 14, textAlign: 'center' } } },
          { id: `s${i}c`, kind: 'column', name: 'Caret', slot: {}, style: { base: { position: 'absolute', inset: { left: pct(50), top: pct(50) }, width: px(1), height: px(16), margin: [-8, 0, 0, 0], bg: c('foreground'), hidden: true }, when: [{ state: 'at', is: 'caret', decl: { hidden: false } }] } as never },
        ],
      }
    }
    const group = (n: number, k: number): Node => ({
      id: `g${k}`,
      kind: 'row',
      name: 'Group',
      slot: {},
      style: { base: { gap: 0, wrap: false, width: 'fit', radius: v.radius, ...(l.invalid && !ny ? { shadow: ring(DESTRUCTIVE_TINT[20].light) } : {}) }, ...(l.invalid && !ny ? { dark: { shadow: ring(DESTRUCTIVE_TINT[40].dark) } } : {}), phone: { direction: 'row' } } as never,
      children: Array.from({ length: n }, (_, j) => slot(j === 0, j === n - 1)),
    })
    // lucide's minus as a filled capsule: a shape's stroke has no round caps (shape-stroke-caps)
    const separator = (k: number): Node => ({
      id: `m${k}`,
      kind: 'shape',
      name: 'Separator',
      slot: {},
      props: { geometry: { type: 'path', d: 'M5 11h14a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2z', view: [24, 24] }, fill: 'currentColor', label: 'separator' },
      // New York's icon keeps lucide's own 24 px
      style: { base: { width: px(ny ? 24 : 16), height: px(ny ? 24 : 16) } },
    } as never)
    const text = (id: string, name: string, words: string, decl: Record<string, unknown>): Node => ({ id, kind: 'text', name, slot: {}, props: { level: 'p', runs: [{ text: words || EMPTY }] }, style: { base: { margin: 0, size: 14, ...decl, ...(words ? {} : { hidden: true }) } } as never })
    const stack: Node = {
      id: 'stack',
      kind: 'column',
      name: 'Code and words',
      slot: {},
      state: [
        { name: 'ready', values: ['no', 'yes'], initial: 'no' },
        { name: 'chars', values: PATTERNS, initial: l.pattern ?? 'any' },
        { name: 'bad', values: ['no', 'yes'], initial: l.invalid ? 'yes' : 'no' },
      ],
      style: { base: { gap: 8, width: 'fit', maxWidth: pct(100) } } as never,
      children: [
        text('label', 'Label', l.label ?? '', { weight: 500, lineHeight: 1.375 }),
        {
          id: 'box',
          kind: 'column',
          name: 'Code',
          slot: {},
          // shadcn's `has-disabled:opacity-50` is on the slots' container, not on the label
          style: { base: { position: 'relative', ...(l.disabled ? { opacity: 0.5 } : {}) } } as never,
          children: [
            {
              id: 'row',
              kind: 'row',
              name: 'Slots',
              slot: {},
              style: { base: { gap: 8, wrap: false, align: 'center', hidden: true }, phone: { direction: 'row' }, when: ready({ hidden: false }) } as never,
              children: l.groups.flatMap((n, k) => (k ? [separator(k), group(n, k)] : [group(n, k)])),
            },
            {
              id: 'code',
              kind: 'field',
              name: 'Code',
              slot: {},
              props: { name: 'name', input: 'text', placeholder: 'One-time password', ...(l.value ? { value: l.value } : {}), ...(l.disabled ? { disabled: true } : {}) },
              style: noLine(controlLayers({ minHeight: v.input.minHeight, padding: [v.input.py, v.input.px, v.input.py, v.input.px] })) as never,
            },
          ],
        },
        text('description', 'Description', l.description ?? '', { lineHeight: 20 / 14, textAlign: 'center' }),
      ],
    }
    return { id: 'root', kind: 'column', name: 'One-time password', slot: {}, style: { base: { width: 'fit', maxWidth: pct(100) } } as never, children: [scripted('input-otp', [stack])] }
  }
  const settings: Setting[] = [
    { key: 'label', label: 'Label', type: 'text', actions: [{ do: 'set', path: 'label.props.runs.0.text' }] },
    { key: 'pattern', label: 'Characters', type: 'select', options: PATTERNS.map((value) => ({ label: value, value })), actions: [{ do: 'set', path: 'stack.state.1.initial' }] },
    { key: 'disabled', label: 'Disabled', type: 'switch', actions: [{ do: 'choose', options: chooseOf({ true: { 'code.props.disabled': true, 'box.style.base.opacity': 0.5 }, false: {} }), default: 'false' }] },
    postsSetting('code.props.post'),
  ]
  return {
    id: 'shadcn.input-otp',
    version: 1,
    name: 'Input OTP',
    category: 'forms',
    guide:
      'A one-time code typed into slots, one real field that posts it (and takes a paste or the code a phone offers). It goes inside a shadcn.form. Looks: default, digits, separator, pattern, disabled, controlled, invalid, four-digits, alphanumeric. Settings: label, characters (digits, alphanumeric, any), disabled, posts. Without script it is a plain text field. Site only.',
    looks: Object.entries(LOOKS).map(([id, l]) => ({ id, name: l.name, tree: tree(id) })),
    settings,
  }
}

export const inputOtpBlock: BlockDef = inputOtpKit('new-york')
