import type { BlockDef, Node, Size } from '@culmjs/core'
import { c, DESTRUCTIVE_TINT } from '../palette.ts'
import { alertValues } from '../styles/alert.ts'
import type { StyleName } from '../styles/index.ts'
import { buttonKit } from './button.ts'
import { chooseOf, labels, paths, type Layers } from './style.ts'

const px = (n: number): Size => ({ n, unit: 'px' })

// shadcn.alert: shadcn v4 (new-york) alert.tsx at c666d3cf. Every number is one of its Tailwind classes (px-4 is 16, py-3 is 12, gap-y-0.5 is 2, gap-x-3 is 12, rounded-lg is 10, text-sm is 14 over 20).
// A row folds to a column on a phone unless its phone layer says row; shadcn's grid never folds.
const phoneRow = { phone: { direction: 'row' as const } }

export function alertKit(style: StyleName): BlockDef {
  const v = alertValues[style]
  // AlertTitle: line-clamp-1 font-medium tracking-tight (new-york; nova and rhea: font-medium). AlertDescription: text-sm text-muted-foreground. Both sit under the alert's text-sm (14 over 20).
  const title: Node = {
    id: 'title',
    kind: 'text',
    name: 'Title',
    slot: {},
    props: { level: 'p', runs: [{ text: 'Heads up!' }] },
    style: { base: { size: 14, lineHeight: 20 / 14, weight: 500, ...(v.titleClamp ? { letterSpacing: -0.025, clampLines: 1, minWidth: { n: 0, unit: 'px' as const } } : {}) } },
  }
  // `dark` is always present, empty where the variant sets nothing there: choosing a variant clears paths but leaves the layer, so the tree must start with it.
  const body: Node = {
    id: 'body',
    kind: 'text',
    name: 'Description',
    slot: {},
    props: { level: 'p', runs: [{ text: 'You can add components and dependencies to your app using the cli.' }] },
    // text-balance md:text-pretty (nova, rhea): balanced up to 767 px, the md layer; `pretty` above is the greedy wrap
    style: { base: { size: 14, lineHeight: 20 / 14, color: c('muted-foreground') }, dark: {}, ...(v.balance ? { md: { balance: true } } : {}) },
  }

  // bg-card text-card-foreground; or bg-card text-destructive with the description at destructive/90 (the tint's dark value goes in the dark layer: the palette has no destructive-90).
  const variants: Record<string, Record<string, Layers>> = {
    default: { $root: { base: { bg: c('card'), color: c('card-foreground') } }, body: { base: { color: c('muted-foreground') } } },
    destructive: {
      $root: { base: { bg: c('card'), color: c('destructive') } },
      body: { base: { color: DESTRUCTIVE_TINT[90].light }, dark: { color: DESTRUCTIVE_TINT[90].dark } },
    },
  }

  // AlertAction (Nova and Rhea): `absolute top-2 right-2` (top-2.5 right-3), holding a Button (the example's is `size="xs"`). An optional part (core's `looks[].optional`: absent until the `showAction` setting puts it in, so a page without it carries none of its css, 1.5 KB); the alert then has `has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18`,
  // a `has` layer on the action's kind (a column: no other direct child of the alert is one). New York has none (STYLE_ONLY in styles.spec.ts).
  const action: Node[] = v.action
    ? [
        {
          id: 'action',
          kind: 'column',
          name: 'Action',
          slot: {},
          style: { base: { position: 'absolute', inset: { top: px(v.action.top), right: px(v.action.right) } } },
          children: [{ id: 'actionbutton', kind: 'button', name: 'Action button', slot: {}, props: { label: 'Undo', link: { page: '/' } }, style: buttonKit(style).styleOf('default', 'xs') }],
        },
      ]
    : []

  // Alert: relative grid w-full items-start rounded-lg border px-4 py-3 text-sm. The grid is two columns (16 px icon, 1fr) only when an svg is there.
  const alert = (children: Node[]): Node => ({
    id: 'root',
    kind: 'column',
    name: 'Alert',
    slot: {},
    props: { as: 'aside' },
    style: {
      base: {
        gap: 2,
        padding: [v.padY, v.padX, v.padY, v.padX],
        radius: v.radius,
        border: { width: 1, color: c('border') },
        bg: c('card'),
        color: c('card-foreground'),
      },
      ...(action.length ? { has: [{ child: 'column' as const, decl: { position: 'relative' as const, padding: [v.padY, 72, v.padY, v.padX] as [number, number, number, number] } }] } : {}),
    },
    children: [...children, ...structuredClone(action)],
  })

  // [&>svg]:size-4 [&>svg]:translate-y-0.5: a 16 px icon, 2 px down. It takes the alert's colour (text-current). Its width is fixed, or a long text shrinks it on a phone (min-width is 0 on every node).
  const icon: Node = { id: 'icon', kind: 'icon', name: 'Icon', slot: {}, props: { name: 'alert-circle' }, style: { base: { size: 16, width: { n: 16, unit: 'px' }, minWidth: { n: 16, unit: 'px' }, move: { x: { n: 0, unit: 'px' }, y: { n: 2, unit: 'px' } } } } }
  // With an icon the alert's grid is two columns, 16 px and 1fr, gap-x-3: a row inside the column root (an aside takes no row kind), the title and description stacked as column 2.
  const texts: Node = { id: 'texts', kind: 'column', name: 'Text', slot: {}, style: { base: { gap: 2 } }, children: [structuredClone(title), structuredClone(body)] }
  const withIcon: Node = { id: 'inner', kind: 'row', name: 'Inner', slot: {}, style: { base: { gap: v.iconGap, align: 'start' }, ...phoneRow }, children: [icon, texts] }

  return {
    id: 'shadcn.alert',
    version: 1,
    name: 'Alert',
    category: 'content',
    guide:
      'A notice box with a title and a description. Variants: default, destructive (red text). Looks: default (column and text kinds) and with-icon (adds row and icon). Safe in a surface: the profile needs those kinds and shadcn.alert in blocks. It is an aside with no alert role, so screen readers do not announce it.',
    looks: [
      { id: 'default', name: 'Default', tree: alert([structuredClone(title), structuredClone(body)]), ...(action.length ? { optional: ['action'] } : {}) },
      { id: 'with-icon', name: 'With icon', tree: alert([withIcon]), ...(action.length ? { optional: ['action'] } : {}) },
    ],
    settings: [
      { key: 'title', label: 'Title', type: 'text', actions: [{ do: 'set', path: 'title.props.runs' }] },
      { key: 'description', label: 'Description', type: 'text', actions: [{ do: 'set', path: 'body.props.runs' }] },
      // an icon name; the default look has no icon and skips it
      { key: 'icon', label: 'Icon', type: 'text', actions: [{ do: 'set', path: 'icon.props.name' }] },
      // Nova and Rhea only (STYLE_ONLY): the AlertAction
      ...(action.length
        ? [
            { key: 'showAction', label: 'Action', type: 'select' as const, options: [{ label: 'Show', value: 'show' }, { label: 'Hide', value: '' }], actions: [{ do: 'choose' as const, options: { '': { parts: [] as string[] }, show: { parts: ['action'] } }, default: '' }] },
            { key: 'actionLabel', label: 'Action label', type: 'text' as const, actions: [{ do: 'set' as const, path: 'actionbutton.props.label' }] },
          ]
        : []),
      {
        key: 'variant',
        label: 'Variant',
        type: 'select',
        options: labels(variants),
        actions: [
          {
            do: 'choose',
            options: chooseOf(Object.fromEntries(Object.entries(variants).map(([k, nodes]) => [k, Object.assign({}, ...Object.entries(nodes).map(([id, l]) => paths(l, id)))]))),
            default: 'default',
          },
        ],
      },
    ],
  }
}

export const alertBlock: BlockDef = alertKit('new-york')
