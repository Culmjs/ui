// The 56 examples (and, through their first example, the 11 pages) that names.json marks `have`, each as the exact blocks, looks and settings that draw it.
// names.json keeps a sentence for `settings`; this is the same thing as data. scripts/parity-site.mts builds a frame from each entry, and throws if a setting does not apply.
// Text in a frame is the kit's own (a block's default words, or a short sentence written here); the quoted labels are the variant names the sentence in names.json gives.

type Value = string | number | boolean | { url: string }
export type Block = { block: string; look: string; set?: Record<string, Value>; tweak?: (root: any) => void }
export type Text = { text: string; level?: string; muted?: boolean; bold?: boolean }
export type Group = { group: 'row' | 'column'; parts: Part[]; gap?: number; height?: number; align?: 'start' | 'center' }
export type Part = Block | Text | Group

/** The sample picture is a site asset (core takes no data: address), set by the site script. */
export const PICTURE = '/assets/parity-photo.svg'

const b = (block: string, look: string, set: Record<string, Value> = {}, tweak?: Block['tweak']): Block => ({ block, look, set, ...(tweak ? { tweak } : {}) })
const one = (block: string, look: string, set: Record<string, Value> = {}, tweak?: Block['tweak']): Group => ({ group: 'column', parts: [b(block, look, set, tweak)] })
const rowOf = (...parts: Part[]): Group => ({ group: 'row', parts, gap: 12 })
const colOf = (...parts: Part[]): Group => ({ group: 'column', parts, gap: 12 })
const t = (text: string, o: Partial<Text> = {}): Text => ({ text, ...o })
const button = (variant: string, label: string) => one('shadcn.button', 'default', { variant, label })
const link = (url: string) => ({ url })

const ACCORDION = { open: '1', group: 'faq-demo' }
const ALERT_DIALOG = { label: 'Show Dialog', title: 'Delete this file?', description: 'This cannot be undone.', cancelLabel: 'Cancel', actionLabel: 'Continue' }
const options = (...o: [string, string][]) => (root: any) => { root.props.options = o.map(([value, label]) => ({ value, label })) }
const FRUIT = options(['apple', 'Apple'], ['banana', 'Banana'], ['blueberry', 'Blueberry'])
const crumbs = { label1: 'Home', link1: link('/'), label2: 'Components', link2: link('/docs/components'), page: 'Breadcrumb' }
const check = { label: 'Accept terms and conditions' }
const typo = (look: string) => one('shadcn.typography', look)

/** Keyed by the example's name in names.json. */
export const HAVE: Record<string, Group> = {
  'accordion-demo': one('shadcn.accordion', 'faq', ACCORDION),
  'accordion-basic': one('shadcn.accordion', 'faq', ACCORDION),
  'accordion-multiple': one('shadcn.accordion', 'faq', { open: '1', group: '' }), // an empty group lets several stay open
  'alert-destructive': one('shadcn.alert', 'with-icon', { variant: 'destructive', icon: 'alert-circle', title: 'Payment failed', description: 'Check the card details and try again.' }),
  'alert-dialog-demo': one('shadcn.alert-dialog', 'default', ALERT_DIALOG),
  'alert-dialog-basic': one('shadcn.alert-dialog', 'default', ALERT_DIALOG),
  'alert-dialog-small': one('shadcn.alert-dialog', 'default', { ...ALERT_DIALOG, size: 'sm', title: 'Allow the accessory to connect?', description: 'It can then see this device.', cancelLabel: "Don't allow", actionLabel: 'Allow' }),
  'aspect-ratio-demo': one('shadcn.aspect-ratio', '16-9', { src: PICTURE, alt: 'Photo' }),
  'aspect-ratio-square': one('shadcn.aspect-ratio', '1-1', { src: PICTURE, alt: 'Photo' }),
  'aspect-ratio-portrait': one('shadcn.aspect-ratio', '16-9', { ratio: 0.5625, src: PICTURE, alt: 'Photo' }),
  'attachment-sizes': colOf(
    b('shadcn.attachment', 'default', { size: 'default', title: 'report.pdf', description: '2.4 MB' }),
    b('shadcn.attachment', 'default', { size: 'sm', title: 'notes.txt', description: '12 KB' }),
    b('shadcn.attachment', 'default', { size: 'xs', title: 'draft.md', descriptionShown: '' }),
  ),
  'badge-demo': rowOf(...[['default', 'Badge'], ['secondary', 'Secondary'], ['destructive', 'Destructive'], ['outline', 'Outline']].map(([variant, label]) => b('shadcn.badge', 'default', { variant, label }))),
  'badge-variants': rowOf(...[['default', 'Default'], ['secondary', 'Secondary'], ['destructive', 'Destructive'], ['outline', 'Outline'], ['ghost', 'Ghost']].map(([variant, label]) => b('shadcn.badge', 'default', { variant, label }))),
  'breadcrumb-basic': one('shadcn.breadcrumb', 'default', { ...crumbs, separator: 'chevron-right' }),
  'breadcrumb-ellipsis': one('shadcn.breadcrumb', 'ellipsis', crumbs),
  'breadcrumb-link': one('shadcn.breadcrumb', 'default', crumbs),
  'bubble-alignment': colOf(
    b('shadcn.bubble', 'default', { variant: 'muted', align: 'start', text: 'Is the build green?' }),
    b('shadcn.bubble', 'default', { variant: 'default', align: 'end', text: 'Yes, shipping now.' }),
  ),
  'button-default': button('default', 'Button'),
  'button-outline': button('outline', 'Outline'),
  'button-secondary': button('secondary', 'Secondary'),
  'button-ghost': button('ghost', 'Ghost'),
  'button-destructive': button('destructive', 'Destructive'),
  'button-link': button('link', 'Link'),
  'button-aschild': one('shadcn.button', 'default', { label: 'Login', link: link('/login') }),
  'checkbox-invalid': one('shadcn.checkbox', 'default', { ...check, invalid: true }),
  'checkbox-basic': one('shadcn.checkbox', 'default', check),
  'checkbox-disabled': one('shadcn.checkbox', 'default', { label: 'Enable notifications', disabled: true }),
  'input-basic': one('shadcn.input', 'default', { placeholder: 'Enter text' }),
  'label-demo': one('shadcn.checkbox', 'default', check),
  'marker-variants': colOf(
    b('shadcn.marker', 'default', { label: 'A default marker for inline notes.' }),
    b('shadcn.marker', 'separator', { label: 'A separator marker' }),
    b('shadcn.marker', 'border', { label: 'A border marker for row boundaries.' }),
  ),
  'marker-separator': colOf(...['Today', 'Worked for 42s', 'Conversation compacted'].map((label) => b('shadcn.marker', 'separator', { label }))),
  'native-select-demo': one('shadcn.native-select', 'default', { placeholder: 'Select status' }, options(['todo', 'Todo'], ['in-progress', 'In Progress'], ['done', 'Done'], ['cancelled', 'Cancelled'])),
  'native-select-disabled': one('shadcn.native-select', 'default', { disabled: true, placeholder: 'Disabled' }, FRUIT),
  'native-select-invalid': one('shadcn.native-select', 'default', { invalid: true, placeholder: 'Error state' }, FRUIT),
  'pagination-demo': one('shadcn.pagination', 'default', { label1: '1', label2: '2', label3: '3', active: '2', link1: link('#'), link2: link('#'), link3: link('#'), previousLink: link('#'), nextLink: link('#') }),
  'progress-demo': one('shadcn.progress', 'default', { value: 66 }), // the look grows from 13 on load, as the docs demo does
  'separator-demo': colOf(t('Blocks for Culm', { bold: true }), t('A kit of ready parts.', { muted: true }), b('shadcn.separator', 'default', { orientation: 'horizontal' }), t('Every block is plain data: no script, no extra css.')),
  'separator-vertical': { group: 'row', gap: 16, height: 20, align: 'center', parts: [t('Blog'), b('shadcn.separator', 'default', { orientation: 'vertical' }), t('Docs'), b('shadcn.separator', 'default', { orientation: 'vertical' }), t('Source')] },
  'separator-list': colOf(
    rowOf(t('Item'), t('Value', { muted: true })),
    b('shadcn.separator', 'default', { orientation: 'horizontal' }),
    rowOf(t('Item'), t('Value', { muted: true })),
    b('shadcn.separator', 'default', { orientation: 'horizontal' }),
    rowOf(t('Item'), t('Value', { muted: true })),
  ),
  'skeleton-demo': rowOf(b('shadcn.skeleton', 'circle', { width: 48, height: 48 }), colOf(b('shadcn.skeleton', 'line', { width: 250, height: 16 }), b('shadcn.skeleton', 'line', { width: 200, height: 16 }))),
  'skeleton-avatar': rowOf(b('shadcn.skeleton', 'circle', { width: 40, height: 40 }), colOf(b('shadcn.skeleton', 'line', { width: 150, height: 16 }), b('shadcn.skeleton', 'line', { width: 100, height: 16 }))),
  'textarea-demo': one('shadcn.textarea', 'default', { placeholder: 'Type your message here.' }),
  'textarea-disabled': one('shadcn.textarea', 'default', { label: 'Message', placeholder: 'Type your message here.', disabled: true }),
  'typography-h1': typo('h1'),
  'typography-h2': typo('h2'),
  'typography-h3': typo('h3'),
  'typography-h4': typo('h4'),
  'typography-p': typo('p'),
  'typography-blockquote': typo('blockquote'),
  'typography-table': typo('table'),
  'typography-list': typo('list'),
  'typography-inline-code': typo('code'),
  'typography-lead': typo('lead'),
  'typography-large': typo('large'),
  'typography-small': typo('small'),
  'typography-muted': typo('muted'),
}
