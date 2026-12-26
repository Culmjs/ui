import type { Entry, Kid } from './text-parity.ts'

// The entries of the text parity test: a reference page of shadcn and the kit's page built for it, as the exact specs build them (a column of padding 24 and gap 16, or a `shadcn.form` for fields). A `click` opens a layer on the kit's page; the reference's `-open` pages are static markup.
const B = { placeholder: ' ' } // a blank placeholder: the control draws no placeholder text (the reference's empty inputs)
const ALERT_DIALOG = (ref: string, set: Record<string, string>, styles?: Entry['styles']): Entry => ({ id: `alert-dialog ${ref}`, ref, kids: [['shadcn.alert-dialog', 'default', set]], click: ['main button'], ...(styles ? { styles } : {}) })
const SIDES = (side: string, ref: string): Entry => ({ id: `sheet ${side}`, ref, kids: [['shadcn.sheet', side]], click: ['main button'] })
// button.html: 6 variants at the default size, then 8 sizes of the default variant (an icon size holds one icon and no words)
const BUTTONS: Kid[] = [
  ...['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'].map((variant): Kid => ['shadcn.button', 'default', { variant, size: 'default', label: 'Button' }, { link: { page: '/' } }]),
  ...['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'].map((size): Kid => ['shadcn.button', 'default', { variant: 'default', size, label: 'Button' }, { link: { page: '/' }, ...(size.startsWith('icon') ? { icon: 'star', iconOnly: true } : {}) }]),
]
const col = (block: string, looks: [string, Record<string, string | boolean>?][]): Kid[] => looks.map(([l, s]) => [block, l, s])

// No chart has an entry: the charts are New York only, and every one of the 70 demos has its own `exact-chart-*.spec.ts`, which compares the whole card's pixels, its text too, with the live site's capture at 1280 and 390 px in both schemes.
export const ENTRIES: Entry[] = [
  // layers
  { id: 'sheet closed', ref: 'sheet', kids: [['shadcn.sheet', 'right']] },
  SIDES('right', 'sheet-open'),
  SIDES('left', 'sheet-left-open'),
  SIDES('top', 'sheet-top-open'),
  SIDES('bottom', 'sheet-bottom-open'),
  { id: 'sheet no X', ref: 'sheet-no-x-open', kids: [['shadcn.sheet', 'right', { showClose: '' }]], click: ['main button'] },
  { id: 'sheet fields', ref: 'sheet-form-open', kids: [['shadcn.sheet', 'right', { fields: 'show' }]], root: { centre: true }, click: ['main button'] },
  { id: 'dialog closed', ref: 'dialog', kids: [['shadcn.dialog', 'default']] },
  { id: 'dialog open', ref: 'dialog-open', kids: [['shadcn.dialog', 'default']], click: ['main button'] },
  { id: 'dialog no X', ref: 'dialog-no-x-open', kids: [['shadcn.dialog', 'default', { showClose: '' }]], click: ['main button'] },
  { id: 'dialog footer close', ref: 'dialog-footer-close-open', kids: [['shadcn.dialog', 'default', { footerClose: 'show' }]], click: ['main button'] },
  { id: 'dialog fields', ref: 'dialog-form-open', kids: [['shadcn.dialog', 'default', { fields: 'show' }]], root: { centre: true }, click: ['main button'] },
  { id: 'alert-dialog closed', ref: 'alert-dialog', kids: [['shadcn.alert-dialog', 'default']] },
  ALERT_DIALOG('alert-dialog-open', {}),
  ALERT_DIALOG('alert-dialog-sm-open', { size: 'sm' }),
  ALERT_DIALOG('alert-dialog-media-open', { media: 'show' }),
  ALERT_DIALOG('alert-dialog-sm-media-open', { size: 'sm', media: 'show' }),
  ALERT_DIALOG('alert-dialog-destructive-open', { actionVariant: 'destructive' }, ['new-york']),
  ALERT_DIALOG('alert-dialog-sm-destructive-open', { size: 'sm', actionVariant: 'destructive' }, ['new-york']),
  ALERT_DIALOG('alert-dialog-sm-outline-open', { size: 'sm', actionVariant: 'outline' }, ['new-york']),
  // fields
  {
    id: 'input',
    ref: 'input',
    wrap: 'form',
    kids: [['shadcn.input', 'default', B], ['shadcn.input', 'default', { ...B, disabled: true }], ['shadcn.input', 'default', { ...B, invalid: true }], ['shadcn.input', 'default', { ...B, type: 'number' }], ['shadcn.input', 'default', { placeholder: 'Email' }], ['shadcn.input', 'default', { ...B, type: 'date' }]],
  },
  { id: 'textarea', ref: 'textarea', wrap: 'form', css: 'form textarea{height:64px!important}', // core's textarea has 3 rows (gap textarea-rows), as the pixel spec pins it
    kids: [['shadcn.textarea', 'default', B], ['shadcn.textarea', 'default', { ...B, disabled: true }], ['shadcn.textarea', 'default', { ...B, invalid: true }], ['shadcn.textarea', 'default', { placeholder: 'Message' }]] },
  {
    id: 'native-select',
    ref: 'native-select',
    wrap: 'form',
    kids: [['shadcn.native-select', 'default', { ...B, label: '' }], ['shadcn.native-select', 'default', { ...B, label: '', size: 'sm' }], ['shadcn.native-select', 'default', { ...B, label: '', disabled: true }], ['shadcn.native-select', 'default', { ...B, label: '', invalid: true }], ['shadcn.native-select', 'default', { placeholder: 'Choose one', label: '' }]],
  },
  { id: 'field', ref: 'field', wrap: 'form', kids: [['shadcn.field', 'text', B], ['shadcn.field', 'text', { ...B, disabled: true }], ['shadcn.field', 'text', { ...B, invalid: true }]] },
  // the label of input and textarea (14 px, weight 500: the reference pages of the controls have none): field.html's first two Name fields (rest, disabled) against input, and its first against textarea
  { id: 'input labelled', ref: 'field', wrap: 'form', refCss: 'main > div > :nth-child(3){display:none!important}', kids: [['shadcn.input', 'default', { label: 'Name', placeholder: ' ' }], ['shadcn.input', 'default', { label: 'Name', placeholder: ' ', disabled: true }]] },
  { id: 'textarea labelled', ref: 'field', wrap: 'form', refCss: 'main > div > :nth-child(n+2){display:none!important}', css: (style) => `form textarea{min-height:0!important;height:${style === 'new-york' ? 36 : 32}px!important}`, kids: [['shadcn.textarea', 'default', { label: 'Name', placeholder: ' ' }]] },
  { id: 'label', ref: 'label', kids: [['shadcn.label', 'default', { disabled: false }], ['shadcn.label', 'default', { disabled: true }]] },
  { id: 'form error', ref: 'form-error', styles: ['new-york'], kids: [['shadcn.form', 'with-error']], root: { centre: true }, css: 'main form > :not(:has(input[name=email])):not(input){display:none!important}' }, // the reference page holds the failed Email field alone (the exact spec measures that field)
  { id: 'input-group', ref: 'input-group', wrap: 'form', kids: [['shadcn.input-group', 'start', B], ['shadcn.input-group', 'end', B], ['shadcn.input-group', 'start', { ...B, disabled: true }], ['shadcn.input-group', 'start', { ...B, invalid: true }]] },
  { id: 'input-group blocks', ref: 'input-group-blocks', wrap: 'form', kids: col('shadcn.input-group', [['block-start'], ['block-end'], ['textarea'], ['icon']]) },
  // display
  { id: 'button', ref: 'button', root: { align: 'start' }, kids: BUTTONS },
  { id: 'alert', ref: 'alert', styles: ['new-york'], kids: col('shadcn.alert', [['default'], ['default', { variant: 'destructive' }], ['with-icon'], ['with-icon', { variant: 'destructive' }]]) },
  { id: 'card', ref: 'card', kids: col('shadcn.card', [['with-action'], ['with-card-action']]) },
  { id: 'empty', ref: 'empty', kids: col('shadcn.empty', [['default'], ['icon'], ['icon', { showAction: '' }]]) },
  { id: 'kbd', ref: 'kbd', kids: [['shadcn.kbd', 'key', { label: 'K' }], ['shadcn.kbd', 'key', { label: 'Ctrl' }], ['shadcn.kbd', 'group', { label: 'Ctrl', label2: 'Shift', label3: 'K' }]] },
  { id: 'marker', ref: 'marker', kids: [['shadcn.marker', 'default', { label: 'Today' }], ['shadcn.marker', 'with-icon', { label: 'Today at 9:41' }], ['shadcn.marker', 'separator', { label: 'New messages' }], ['shadcn.marker', 'border', { label: 'Yesterday' }], ['shadcn.marker', 'link', { linkLabel: 'Jump to latest' }]] },
  { id: 'table', ref: 'table', kids: col('shadcn.table', [['simple'], ['full'], ['simple', { selected: '2' }]]) },
  { id: 'item-group', ref: 'item-group', styles: ['new-york'], kids: col('shadcn.item-group', [['default'], ['separated']]) },
  { id: 'pagination', ref: 'pagination', kids: col('shadcn.pagination', [['default'], ['numbers']]) },
  { id: 'breadcrumb', ref: 'breadcrumb', kids: col('shadcn.breadcrumb', [['default'], ['ellipsis'], ['default', { label2: 'A section with a rather long name', page: 'A page whose name is long enough to wrap onto a second line' }]]) },
  { id: 'accordion', ref: 'accordion', kids: [['shadcn.accordion', 'faq', { group: 'g1', open: 'none' }], ['shadcn.accordion', 'faq', { group: 'g2', open: '2' }], ['shadcn.accordion', 'faq', { group: '', open: 'none' }]], click: ['main > div > :nth-child(3) > details:nth-child(1) > summary', 'main > div > :nth-child(3) > details:nth-child(3) > summary'] },
  ...['01', '02', '03', '04', '05'].flatMap((n) => [
    { id: `login-${n}`, ref: `login-${n}`, kids: [[`shadcn.login-${n}`, 'default']], root: { padding: 0, gap: 0 } } as Entry,
    { id: `signup-${n}`, ref: `signup-${n}`, kids: [[`shadcn.signup-${n}`, 'default']], root: { padding: 0, gap: 0 } } as Entry,
  ]),
  { id: 'navigation-menu', ref: 'navigation-menu', kids: [['shadcn.navigation-menu', 'default']] },
  { id: 'drawer closed', ref: 'drawer', kids: [['shadcn.drawer', 'default']] },
  { id: 'collapsible', ref: 'collapsible', kids: col('shadcn.collapsible', [['default'], ['default']]), click: ['main > div > :nth-child(2) button'] },
]
