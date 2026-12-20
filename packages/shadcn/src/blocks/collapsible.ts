import type { BlockDef, Motion, Node, Setting } from '@culmjs/core'
import { c } from '../palette.ts'
import { buttonKit } from './button.ts'
import { collapsibleValues } from '../styles/collapsible.ts'
import type { StyleName } from '../styles/index.ts'

// shadcn.collapsible: shadcn v4 (new-york) collapsible.tsx at c666d3cf, arranged as the docs demo (collapsible-demo.tsx). Collapsible, its trigger and its content are Radix's with no class string; the demo's are:
// a root `flex w-[350px] flex-col gap-2`; a header `flex items-center justify-between gap-4 px-4` of an h4 `text-sm font-semibold` and the trigger, a ghost icon Button `size-8` holding lucide ChevronsUpDown (size-4) and an sr-only "Toggle";
// an item that is always shown, then the content `flex flex-col gap-2`; each item `rounded-md border px-4 py-2 font-mono text-sm`.
// The root holds the state `expanded` (core's states runtime, a script); the button toggles it and the content is shown by a `style.when` layer. Core writes `aria-expanded` on the button, and the content is display: none while closed, so it is out of the accessibility tree.
// There is no chevrons-up-down icon, so it is a `shape`, lucide 0.474.0's two chevrons (`m7 15 5 5 5-5` and `m7 9 5-5 5 5`, stroke 2) as four filled round-capped strokes (a shape's stroke has butt caps), the way pagination draws its chevrons.
// The shape carries the button's name (its `label`, shadcn's sr-only "Toggle"): the button's own label is empty, because a label shows beside a shape and `iconOnly` hides it only for an icon.
// The fade is not shadcn's (its CollapsibleContent opens instantly, with no class): a departure by the owner's rule that what moves is animated. A transition cannot do it, because `hidden` is display: none and a transition does not run from there (style/decl.ts:915);
// a motion bound to the state is a css animation that starts when the content is shown. A surface refuses a motion (validate/surface.ts:280), so the `default` look is site only and `still` (no fade) is surface-safe, as the spinner's and the skeleton's.
const MONO = 'sys:mono'
const px = (n: number) => ({ n, unit: 'px' as const })
// lucide 0.474.0 chevrons-up-down, in a 24-unit view: each stroke of width 2 as a capsule (the outline of a round-capped line), in the order down chevron, up chevron
const CHEVRONS =
  'M6.2929 15.7071 L11.2929 20.7071 A1 1 0 0 0 12.7071 19.2929 L7.7071 14.2929 A1 1 0 0 0 6.2929 15.7071 Z M12.7071 20.7071 L17.7071 15.7071 A1 1 0 0 0 16.2929 14.2929 L11.2929 19.2929 A1 1 0 0 0 12.7071 20.7071 Z M7.7071 9.7071 L12.7071 4.7071 A1 1 0 0 0 11.2929 3.2929 L6.2929 8.2929 A1 1 0 0 0 7.7071 9.7071 Z M11.2929 4.7071 L16.2929 9.7071 A1 1 0 0 0 17.7071 8.2929 L12.7071 3.2929 A1 1 0 0 0 11.2929 4.7071 Z'

const item = (id: string, name: string, words: string): Node => ({
  id,
  kind: 'text',
  name,
  slot: {},
  props: { level: 'p', runs: [{ text: words }] },
  style: { base: { border: { width: 1, color: c('border') }, radius: 8, padding: [8, 16, 8, 16], font: MONO, size: 14, lineHeight: 20 / 14, weight: 400, color: c('foreground') } },
})

const fade = (): Motion => ({ trigger: { state: 'expanded', is: 'on' }, steps: [{ target: 'self', from: { opacity: 0 }, to: { opacity: 1 }, durationMs: 150, ease: 'ease-out' }] })

// The trigger is the style's ghost icon button at size-8 (styles/collapsible.ts); everything else is the same classes in every style. The 16 px icon is centred in the button's own box.
const tree = (style: StyleName, still = false): Node => {
  const v = collapsibleValues[style]
  const trigger = buttonKit(style).styleOf('ghost', v.trigger)
  // a placement is measured from inside the button's border (nova and rhea draw a 1 px transparent one)
  const at = ((trigger.base!.width as { n: number }).n - 16) / 2 - ((trigger.base!.border as { width: number } | undefined)?.width ?? 0)
  return {
  id: 'root',
  kind: 'column',
  name: 'Collapsible',
  slot: {},
  state: [{ name: 'expanded', values: 'on-off', initial: 'off' }],
  style: { base: { maxWidth: px(350), gap: 8 } },
  children: [
    {
      id: 'head',
      kind: 'row',
      name: 'Header',
      slot: {},
      // a row stacks on a phone unless it says otherwise
      style: { base: { align: 'center', justify: 'between', gap: 16, padding: [0, 16, 0, 16] }, phone: { direction: 'row' } },
      children: [
        {
          id: 'title',
          kind: 'text',
          name: 'Title',
          slot: {},
          props: { level: 'h4', runs: [{ text: '@peduarte starred 3 repositories' }] },
          style: { base: { size: 14, lineHeight: 20 / 14, weight: 600, color: c('foreground') } },
        },
        {
          id: 'toggle',
          kind: 'button',
          name: 'Toggle',
          slot: {},
          props: { label: '' },
          style: v.expandedFill ? { ...trigger, when: [{ state: 'expanded', is: 'on', decl: { bg: c('muted'), color: c('foreground') }, darkHover: { bg: c('muted-50') } }] } : trigger,
          on: [{ on: 'click', do: { toggle: 'expanded' } }],
          children: [{ id: 'chevrons', kind: 'shape', name: 'Chevrons', slot: {}, placement: { mode: 'behind', x: at, y: at }, props: { geometry: { type: 'path', d: CHEVRONS, view: [24, 24] }, fill: c('foreground'), label: 'Toggle' }, style: { base: { width: px(16), height: px(16) } } }],
        },
      ],
    },
    item('first', 'Item 0', '@radix-ui/primitives'),
    {
      id: 'content',
      kind: 'column',
      name: 'Content',
      slot: {},
      style: { base: { gap: 8, hidden: true }, when: [{ state: 'expanded', is: 'on', decl: { hidden: false } }] },
      ...(still ? {} : { motion: fade() }),
      children: [item('item1', 'Item 1', '@radix-ui/colors'), item('item2', 'Item 2', '@stitches/react')],
    },
  ],
  }
}

const text = (key: string, label: string, path: string): Setting => ({ key, label, type: 'text', actions: [{ do: 'set', path }] })

export const collapsibleKit = (style: StyleName): BlockDef => ({
  id: 'shadcn.collapsible',
  version: 2,
  name: 'Collapsible',
  category: 'content',
  guide:
    "shadcn's demo: a heading with a chevrons icon button that shows or hides two items below an always-visible first one. Core's states runtime (a script) toggles it; it starts closed and the button is Enter and Space too. Looks: default fades the items in over 150 ms (site only: surface.motion), still has no fade (surface-safe). Safe in a surface (still): the column, row, text, button and shape kinds and shadcn.collapsible in blocks. Settings: title, first, item1 and item2.",
  looks: [
    { id: 'default', name: 'Default', tree: tree(style) },
    { id: 'still', name: 'Still', tree: tree(style, true) },
  ],
  settings: [text('title', 'Title', 'title.props.runs'), text('first', 'First item', 'first.props.runs'), text('item1', 'Item 1', 'item1.props.runs'), text('item2', 'Item 2', 'item2.props.runs')],
})

export const collapsible: BlockDef = collapsibleKit('new-york')
