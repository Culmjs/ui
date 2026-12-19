import type { BlockDef, Node } from '@culmjs/core'
import { buttonKit } from './button.ts'
import { c } from '../palette.ts'
import { descriptionBase, errorBase, legendBase, titleBase } from './field-text.ts'
import type { StyleName } from '../styles/index.ts'
import { fieldLayoutValues } from '../styles/field-layout.ts'

// shadcn.field-layout: the containers of shadcn v4 (new-york) field.tsx at c666d3cf, one look each, with sample parts inside (edit their words, add or remove nodes). gap-6 is 24, gap-7 28, gap-3 12, gap-1.5 6.
// FieldSet is a <fieldset>: its <legend> is not a flex item, so the 24 px gap does not follow it, and the legend's mb-3 stands alone. Here the legend is a column child, so it carries margin-bottom 12 - 24 = -12 and the description under it -6 on top (SOURCE.md, field-parts).
const text = (id: string, words: string, base: NonNullable<Node['style']>['base'], level = 'p'): Node => ({ id, kind: 'text', name: id[0].toUpperCase() + id.slice(1), slot: {}, props: { level, runs: [{ text: words }] }, style: { base } })
const description = (margin?: [number, number, number, number]) => text('description', 'Choose how we reach you.', { ...descriptionBase, ...(margin ? { margin } : {}) })
const column = (id: string, name: string, gap: number, children: Node[], extra: Record<string, unknown> = {}): Node => ({ id, kind: 'column', name, slot: {}, style: { base: { width: 'fill', gap, ...extra } }, children })

export function fieldLayoutKit(style: StyleName): BlockDef {
  const v = fieldLayoutValues[style]
  const { buttonStyle } = buttonKit(style)
  const title = (id: string, words: string) => text(id, words, titleBase)
  // FieldContent's `leading-snug` is of a 16 px base; nova and rhea name it (new-york's tree stays as it was)
  const modern = style !== 'new-york'
  // FieldContent: flex-1 flex-col gap-1.5 leading-snug.
  const content = (): Node => ({ ...column('content', 'Content', v.content, [title('title', 'Notifications'), description()]), slot: { grow: 1 }, style: { base: { gap: v.content, lineHeight: 1.375, ...(modern ? { size: 16 } : {}) } } })
  // the button of shadcn's docs: the default variant at the default size (R6)
  // [&>*]:w-full in a column: the button takes the Field's width (responsive, narrow)
  const action = (full = false): Node => {
    const style = structuredClone(buttonStyle)
    if (full) style.phone = { ...style.phone, width: 'fill' }
    return { id: 'action', kind: 'button', name: 'Action', slot: {}, props: { label: 'Save', link: { page: '/' } }, style }
  }

  // FieldError with an `errors` list: `ml-4 flex list-disc flex-col gap-1` in a text-sm destructive box. Core draws a list marker as a scaled glyph, which is a different bullet (54 px over), so a bullet is a 5 px circle in a row with the words, 16 px from their left (the browser's own disc, measured, is 5 px wide). The words start 16 px in, where ml-4 puts them.
  const error = (id: string, words: string): Node => ({
    id,
    kind: 'row',
    name: 'Error',
    slot: {},
    style: { base: { align: 'center' }, phone: { direction: 'row' } },
    children: [
      { id: `${id}b`, kind: 'box', name: 'Bullet', slot: {}, style: { base: { width: { n: 5, unit: 'px' }, height: { n: 5, unit: 'px' }, radius: 999, bg: c('destructive') } } },
      { id: `${id}t`, kind: 'text', name: 'Text', slot: {}, props: { level: 'span', runs: [{ text: words }] }, style: { base: { margin: [0, 0, 0, 11] } } },
    ],
  })
  const errors: Node = {
    id: 'root',
    kind: 'column',
    name: 'Field errors',
    slot: {},
    style: { base: { width: 'fill', ...errorBase } },
    children: [{ id: 'list', kind: 'list', name: 'Errors', slot: {}, props: { marker: 'none' }, style: { base: { gap: 4 } }, children: [error('first', 'Name is required.'), error('second', 'Name is too short.')] }],
  }

  const row = (id: string, name: string, phone: 'row' | 'column'): Node => ({
    id,
    kind: 'row',
    name,
    slot: {},
    // has-[>[data-slot=field-content]]:items-start
    style: { base: { width: 'fill', gap: v.field, align: 'start' }, phone: phone === 'row' ? { direction: 'row' } : { direction: 'column', align: 'stretch' } },
    children: [content(), action(phone === 'column')],
  })

  // nova and rhea: `flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto` in a `@container/field-group` FieldGroup: a column until the group is 448 px wide, then a row. Core's `queryWidth` marks the group and `atWidth` follows it (the viewport is not the test), so the look carries its FieldGroup (an `atWidth` with no `queryWidth` above it is refused).
  const responsive = (): Node => {
    const field = row('field', 'Field', 'column')
    field.style = { base: { width: 'fill', gap: v.field, direction: 'column', align: 'stretch' }, atWidth: [{ min: 448, decl: { direction: 'row', align: 'start' } }] }
    const save = field.children![1]
    save.style = { ...save.style, base: { ...save.style!.base, width: 'fill' }, atWidth: [{ min: 448, decl: { width: 'fit' } }] }
    delete (save.style as { phone?: unknown }).phone
    return column('root', 'Field group', v.group, [field], { queryWidth: true })
  }

  return {
    id: 'shadcn.field-layout',
    version: 2,
    name: 'Field layout',
    category: 'forms',
    guide:
      `The containers of a Field with sample parts to edit: set (FieldSet), group (FieldGroup, ${v.group} px between fields), content (title over description), errors (a FieldError list) and the Field orientations vertical, horizontal and responsive. Responsive is a row from 601 px and a column on a phone; shadcn's turns at a group 448 px wide, which core cannot ask. Put field-text, field-separator and input nodes inside. Safe in a surface: needs column, text, row, list, box, button and field-layout in blocks.`,
    looks: [
      { id: 'set', name: 'Set', tree: column('root', 'Field set', v.set, [text('legend', 'Address', { ...legendBase(16), margin: [0, 0, v.legendMb - v.set, 0] }), text('description', 'Where we send it.', { ...descriptionBase, margin: [-6, 0, 0, 0] }), column('group', 'Field group', v.group, [title('first', 'Street'), title('second', 'City')])]) },
      { id: 'group', name: 'Group', tree: column('root', 'Field group', v.group, [title('first', 'First'), title('second', 'Second')]) },
      { id: 'content', name: 'Content', tree: { ...content(), id: 'root', name: 'Field content', slot: {} } },
      { id: 'errors', name: 'Errors', tree: errors },
      { id: 'vertical', name: 'Vertical', tree: column('root', 'Field', v.field, [title('title', 'Notifications'), description()]) },
      { id: 'horizontal', name: 'Horizontal', tree: row('root', 'Field', 'row') },
      { id: 'responsive', name: 'Responsive', tree: modern ? responsive() : row('root', 'Field', 'column') },
    ],
    settings: [],
  }
}

export const fieldLayout: BlockDef = fieldLayoutKit('new-york')
