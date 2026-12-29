// The examples (and, through their first example, the pages) that names.json marks `have`, each as the exact blocks, looks and settings that draw it; an example of several blocks is a tree of groups (column, row, a gap, a width the source's classes give).
// names.json keeps a sentence for `settings`; this is the same thing as data. scripts/parity-site.mts builds a frame from each entry, and throws if a setting does not apply.
// Text in a frame is the kit's own (a block's default words, or a short sentence written here); the quoted labels are the variant names the sentence in names.json gives.

type Value = string | number | boolean | { url: string }
/** How a part sits in its parent, as the source's classes say: a width (px, or the parent's), a cap on it, flex-1, an own margin. A block's own settings never change; this is the arrangement's. */
export type Fit = { width?: number | 'fill' | `${number}%`; maxWidth?: number; grow?: boolean; margin?: [number, number, number, number] }
export type Block = Fit & { block: string; look: string; set?: Record<string, Value>; options?: [string, string][] }
export type Text = Fit & { text: string; level?: string; muted?: boolean; destructive?: boolean; bold?: boolean; size?: number; line?: number }
export type Group = Fit & { group: 'row' | 'column'; parts: Part[]; gap?: number; height?: number; minHeight?: number; padding?: [number, number, number, number]; align?: 'start' | 'center' | 'end' | 'stretch' }
export type Part = Block | Text | Group

/** The sample picture is a site asset (core takes no data: address), set by the site script. */
export const PICTURE = '/assets/parity-photo.svg'

const b = (block: string, look: string, set: Record<string, Value> = {}, options?: Block['options']): Block => ({ block, look, set, ...(options ? { options } : {}) })
const one = (block: string, look: string, set: Record<string, Value> = {}, options?: Block['options']): Group => ({ group: 'column', parts: [b(block, look, set, options)] })
const rowOf = (...parts: Part[]): Group => ({ group: 'row', parts, gap: 12 })
const colOf = (...parts: Part[]): Group => ({ group: 'column', parts, gap: 12 })
const t = (text: string, o: Partial<Text> = {}): Text => ({ text, ...o })
const button = (variant: string, label: string) => one('shadcn.button', 'default', { variant, label })
const link = (url: string) => ({ url })

const ACCORDION = { open: '1', group: 'faq-demo' }
const ALERT_DIALOG = { label: 'Show Dialog', title: 'Delete this file?', description: 'This cannot be undone.', cancelLabel: 'Cancel', actionLabel: 'Continue' }
const FRUIT: [string, string][] = [['apple', 'Apple'], ['banana', 'Banana'], ['blueberry', 'Blueberry']]
const crumbs = { label1: 'Home', link1: link('/'), label2: 'Components', link2: link('/docs/components'), page: 'Breadcrumb' }
const check = { label: 'Accept terms and conditions' }
const DENSITY: [string, string][] = [['one', 'Default'], ['two', 'Comfortable'], ['three', 'Compact']]
const typo = (look: string) => one('shadcn.typography', look)

// Field's containers, as the kit's own shadcn.field-layout draws them: a Field is 12 px between its parts, a FieldGroup 28, a FieldSet 24 (new-york; the styles lanes move these).
const FIELD = 12
const GROUP = 28
const SET = 24
/** A skeleton line or bar: its height is the block's setting, its width the arrangement's (w-full, w-3/4: the block's own width is a px number). */
const sk = (height: number, width: number | 'fill' | `${number}%`): Block => ({ ...b('shadcn.skeleton', 'line', { height, ...(typeof width === 'number' ? { width } : {}) }), ...(typeof width === 'number' ? {} : { width }) })
const col = (gap: number, parts: Part[], fit: Omit<Partial<Group>, 'group' | 'parts' | 'gap'> = {}): Group => ({ group: 'column', parts, gap, ...fit })
const field = (...parts: Part[]) => col(FIELD, parts)
const fieldGroup = (parts: Part[], fit: Omit<Partial<Group>, 'group' | 'parts' | 'gap'> = {}) => col(GROUP, parts, fit)
const description = (text: string, look = 'description') => b('shadcn.field-text', look, { text })
const control = (set: Record<string, Value>) => b('shadcn.input', 'default', set)

// The AI demos that are a thread, drawn as they load (the ones arranged here start on their finished transcript; confirmation-demo, tool-sheet and tool-approval load as a lone "Send message" button): `flex min-h-72 max-w-sm flex-col gap-4 py-6 text-sm` of the question (a muted bubble at the end), the answer (the element, `gap-4` from its words) and the demo's Replay button, which does nothing here. Replay is `mt-auto`: the kit has no auto margin, so the answer takes the room that is left.
const user = (text: string): Block => b('shadcn.bubble', 'default', { text, variant: 'muted', align: 'end' })
const said = (text: string): Text => t(text, { line: 20 })
const thread = (...parts: Part[]): Group => ({ group: 'column', gap: 16, maxWidth: 384, minHeight: 288, padding: [24, 0, 24, 0], parts })
const replay: Group = { group: 'row', parts: [b('shadcn.button', 'default', { variant: 'outline', size: 'sm', label: 'Replay' })] }
const turn = (question: string, element: Block, answer: string): Group => thread(user(question), col(16, [element, said(answer)], { grow: true }), replay)
const el = (name: string, look: string, set: Record<string, Value> = {}): Block => b(`shadcn.ai.${name}`, look, set)
const tool = (look: string, title: string, output?: string): Block => el('tool', look, { title, ...(look === 'ran' || look === 'failed' ? { rowName: title, output: output! } : {}) })

/** Keyed by the example's name in names.json. */
export const HAVE: Record<string, Group> = {
  // input otp
  'input-otp-demo': one('shadcn.input-otp', 'default'),
  'input-otp-pattern': one('shadcn.input-otp', 'pattern'),
  'input-otp-separator': one('shadcn.input-otp', 'separator'),
  'input-otp-disabled': one('shadcn.input-otp', 'disabled'),
  'input-otp-controlled': one('shadcn.input-otp', 'controlled'),
  'input-otp-invalid': one('shadcn.input-otp', 'invalid'),
  'input-otp-four-digits': one('shadcn.input-otp', 'four-digits'),
  'input-otp-alphanumeric': one('shadcn.input-otp', 'alphanumeric'),
  'input-otp-form': one('shadcn.input-otp', 'form'),
  'input-otp-rtl': one('shadcn.input-otp', 'rtl'),
  // resizable
  'resizable-demo': one('shadcn.resizable', 'default'),
  'resizable-handle': one('shadcn.resizable', 'handle'),
  'resizable-demo-with-handle': one('shadcn.resizable', 'default', { grip: true }),
  'resizable-vertical': one('shadcn.resizable', 'vertical'),
  'resizable-rtl': one('shadcn.resizable', 'rtl'),
  // context menu
  'context-menu-demo': one('shadcn.context-menu', 'default'),
  ...Object.fromEntries(['basic', 'submenu', 'shortcuts', 'groups', 'icons', 'checkboxes', 'radio', 'destructive'].map((look) => [`context-menu-${look}`, one('shadcn.context-menu', look)])),
  'context-menu-sides': col(16, [['top', 'right'], ['bottom', 'left']].map((sides): Group => ({ group: 'row', gap: 16, parts: sides.map((side): Block => ({ ...b('shadcn.context-menu', 'sides', { side, label: `Right click (${side})` }), width: 184 })) }))),
  // the sidebar: the docs' demo, and the screens that are built (sidebar-01, -03, -07; the other 13 wait for the pilot's review)
  'sidebar-demo': one('shadcn.sidebar', 'default'),
  'sidebar-01': one('shadcn.sidebar-01', 'default'),
  'sidebar-02': one('shadcn.sidebar-02', 'default'),
  'sidebar-05': one('shadcn.sidebar-05', 'default'),
  'sidebar-06': one('shadcn.sidebar-06', 'default'),
  'sidebar-08': one('shadcn.sidebar-08', 'default'),
  'sidebar-04': one('shadcn.sidebar-04', 'default'),
  'sidebar-14': one('shadcn.sidebar-14', 'default'),
  'sidebar-13': one('shadcn.sidebar-13', 'default'),
  'sidebar-10': one('shadcn.sidebar-10', 'default'),
  'sidebar-09': one('shadcn.sidebar-09', 'default'),
  'sidebar-11': one('shadcn.sidebar-11', 'default'),
  'sidebar-16': one('shadcn.sidebar-16', 'default'),
  'sidebar-03': one('shadcn.sidebar-03', 'default'),
  'sidebar-07': one('shadcn.sidebar-07', 'default'),
  // AI Elements: one Trace with `gap-2` is the element's blocks 8 px apart
  'tool-states': col(8, [tool('ran', 'Ran git status --short', ' M app/api/chat/route.ts\n M components/chat.tsx'), tool('failed', 'Failed to run pnpm dev', 'Command timed out after 120 seconds.'), tool('denied', 'Denied rm -rf dist'), tool('running', 'Running pnpm test')], { maxWidth: 384 }),
  'checkpoint-demo': thread(user('Rename the button component to action.'), said('Renamed Button to Action in components/ui/button.tsx.'), el('checkpoint', 'checkpoint'), user('Update the docs to match.'), said('Updated the Button page to say Action.')),
  'plan-demo': turn('Migrate the dialog components to Base UI.', el('plan', 'done'), 'Migrated Dialog and AlertDialog. The type checker passes.'),
  'task-demo': turn('Add Open Graph metadata to the home page.', el('task', 'task'), 'Added Open Graph defaults to app/layout.tsx and a title, description and image for the home page in app/page.tsx.'),
  'queue-demo': turn('Add dark mode to the settings page.', el('queue', 'completed'), 'Dark mode is in. The toggle is under Settings, Appearance.'),
  'chain-of-thought-demo': turn('Why is the checkout deploy so slow?', el('chain-of-thought', 'collapsed'), 'Image optimization takes almost four minutes because its cache key includes the commit hash. Key it on the image directory instead.'),
  'terminal-demo': turn('Run the checks, then build the app.', el('terminal', 'runs'), 'Lint and tests pass, and the build compiled both routes.'),
  'stack-trace-demo': turn('Reset the database and seed it.', el('stack-trace', 'reset'), 'The migrations ran, but the seed failed in seedUsers. One fixture has no profile, so profile.email is undefined.'),
  'test-results-demo': turn('Run the checkout tests.', el('test-results', 'run'), 'One test failed. The payment client does not retry a declined card, so the second charge attempt never happens.'),
  'subagent-demo': turn('Why does image optimization rerun on every deploy?', el('subagent', 'run'), 'Image optimization reruns because its cache is keyed on the commit SHA, which changes on every deploy. Key the cache on a hash of public/images instead, and unchanged images will be skipped.'),
  // screens (blocks of shadcn's /blocks): the whole screen, as the block draws it
  'login-01': one('shadcn.login-01', 'default'),
  'login-02': one('shadcn.login-02', 'default'),
  'login-03': one('shadcn.login-03', 'default'),
  'login-04': one('shadcn.login-04', 'default'),
  'login-05': one('shadcn.login-05', 'default'),
  'signup-01': one('shadcn.signup-01', 'default'),
  'signup-02': one('shadcn.signup-02', 'default'),
  'signup-03': one('shadcn.signup-03', 'default'),
  'signup-04': one('shadcn.signup-04', 'default'),
  'signup-05': one('shadcn.signup-05', 'default'),
  'popover-basic': one('shadcn.popover', 'default', { label: 'Open Popover', title: 'Dimensions', description: 'Set the dimensions for the layer.' }),
  'tooltip-demo': one('shadcn.tooltip', 'default', { label: 'Hover', text: 'Add to library' }),
  // docs: `flex flex-wrap gap-2`, the four triggers capitalised
  'tooltip-sides': { group: 'row', gap: 8, parts: [['left', 'Left'], ['default', 'Top'], ['bottom', 'Bottom'], ['right', 'Right']].map(([look, label]) => b('shadcn.tooltip', look, { label, text: 'Add to library' })) },
  'accordion-demo': one('shadcn.accordion', 'faq', ACCORDION),
  'accordion-basic': one('shadcn.accordion', 'faq', ACCORDION),
  'accordion-multiple': one('shadcn.accordion', 'faq', { open: '1', group: '' }), // an empty group lets several stay open
  'carousel-demo': one('shadcn.carousel', 'default'),
  'carousel-size': one('shadcn.carousel', 'size'),
  'carousel-spacing': one('shadcn.carousel', 'spacing'),
  'carousel-orientation': one('shadcn.carousel', 'vertical'),
  // the chart demos built so far (round 3): one block each, New York only; the pies, radar and radial are partial rows (no hover tooltip) and show their nearest block
  'chart-area-default': one('shadcn.chart-area-default', 'default'),
  'chart-bar-default': one('shadcn.chart-bar-default', 'default'),
  'chart-bar-label': one('shadcn.chart-bar-label', 'default'),
  'chart-bar-multiple': one('shadcn.chart-bar-multiple', 'default'),
  'chart-line-default': one('shadcn.chart-line-default', 'default'),
  'chart-line-dots': one('shadcn.chart-line-dots', 'default'),
  'chart-line-label': one('shadcn.chart-line-label', 'default'),
  'chart-tooltip-default': one('shadcn.chart-tooltip-default', 'default'),
  'chart-tooltip-indicator-line': one('shadcn.chart-tooltip-indicator-line', 'default'),
  'chart-tooltip-indicator-none': one('shadcn.chart-tooltip-indicator-none', 'default'),
  'chart-tooltip-label-none': one('shadcn.chart-tooltip-label-none', 'default'),
  'chart-tooltip-label-custom': one('shadcn.chart-tooltip-label-custom', 'default'),
  'chart-tooltip-label-formatter': one('shadcn.chart-tooltip-label-formatter', 'default'),
  'chart-area-icons': one('shadcn.chart-area-icons', 'default'),
  'chart-line-dots-custom': one('shadcn.chart-line-dots-custom', 'default'),
  'chart-tooltip-advanced': one('shadcn.chart-tooltip-advanced', 'default'),
  'chart-tooltip-formatter': one('shadcn.chart-tooltip-formatter', 'default'),
  'chart-tooltip-icons': one('shadcn.chart-tooltip-icons', 'default'),
  'chart-area-axes': one('shadcn.chart-area-axes', 'default'),
  'chart-bar-active': one('shadcn.chart-bar-active', 'default'),
  'chart-bar-negative': one('shadcn.chart-bar-negative', 'default'),
  'chart-line-dots-colors': one('shadcn.chart-line-dots-colors', 'default'),
  'chart-area-gradient': one('shadcn.chart-area-gradient', 'default'),
  'chart-area-legend': one('shadcn.chart-area-legend', 'default'),
  'chart-area-linear': one('shadcn.chart-area-linear', 'default'),
  'chart-area-stacked-expand': one('shadcn.chart-area-stacked-expand', 'default'),
  'chart-area-stacked': one('shadcn.chart-area-stacked', 'default'),
  'chart-area-step': one('shadcn.chart-area-step', 'default'),
  'chart-bar-stacked': one('shadcn.chart-bar-stacked', 'default'),
  'chart-line-label-custom': one('shadcn.chart-line-label-custom', 'default'),
  'chart-line-linear': one('shadcn.chart-line-linear', 'default'),
  'chart-line-multiple': one('shadcn.chart-line-multiple', 'default'),
  'chart-line-step': one('shadcn.chart-line-step', 'default'),
  'sonner-demo': one('shadcn.sonner', 'default', { label: 'Show Toast', title: 'Event has been created', description: 'Sunday, December 03, 2023 at 9:00 AM', actionLabel: 'Undo' }),
  'sonner-description': one('shadcn.sonner', 'default', { label: 'Show Toast', title: 'Event has been created', description: 'Monday, January 3rd at 6:00pm', showAction: '' }),
  'sonner-position': rowOf(...[['top-left', 'Top Left'], ['top-center', 'Top Center'], ['top-right', 'Top Right'], ['bottom-left', 'Bottom Left'], ['bottom-center', 'Bottom Center'], ['bottom-right', 'Bottom Right']].map(([position, label]) => b('shadcn.sonner', 'default', { position, label, title: 'Event has been created', showDescription: '', showAction: '' }))),
  'toast-demo': one('shadcn.toast', 'default', { label: 'Show Toast', title: 'Event created', description: 'Sunday, December 3 at 9:00 AM' }),
  'toast-types': rowOf(...[['success', 'Success', 'Event created'], ['info', 'Info', 'Be at the area 10 minutes before the event time'], ['warning', 'Warning', 'Event start time cannot be earlier than 8am'], ['error', 'Error', 'Event has not been created'], ['loading', 'Loading', 'Creating the event']].map(([type, label, title]) => b('shadcn.toast', 'default', { type, label, title, description: '' }))),
  'alert-action': one('shadcn.alert', 'with-icon', { variant: 'default', icon: 'alert-circle', title: 'The selected emails have been marked as spam.', description: 'This is a very long alert title that demonstrates how the component handles extended text content.', showAction: 'show', actionLabel: 'Undo' }),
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
  'radio-group-demo': one('shadcn.radio-group', 'default', { label: '', value: 'two' }, DENSITY),
  'radio-group-disabled': one('shadcn.radio-group', 'default', { label: '', value: 'two', disabled: true }, DENSITY),
  'switch-demo': one('shadcn.switch', 'default', { label: 'Airplane Mode' }),
  'switch-disabled': one('shadcn.switch', 'default', { label: 'Airplane Mode', disabled: true }),
  'switch-sizes': rowOf(b('shadcn.switch', 'default', { label: 'Default' }), b('shadcn.switch', 'default', { label: 'Small', size: 'sm' })),
  'slider-demo': one('shadcn.slider', 'default', { value: 50, min: 0, max: 100, step: 1 }),
  'slider-disabled': one('shadcn.slider', 'default', { value: 50, min: 0, max: 100, step: 1, disabled: true }),
  'input-basic': one('shadcn.input', 'default', { placeholder: 'Enter text' }),
  'input-demo': field(control({ label: 'API Key', type: 'password', placeholder: 'sk-...' }), description('Your API key is encrypted and stored securely.')),
  'input-field': field(control({ label: 'Username', placeholder: 'Enter your username' }), description('Choose a unique username for your account.')),
  'input-disabled': field(control({ label: 'Email', type: 'email', placeholder: 'Email', disabled: true }), description('This field is currently disabled.')),
  'input-invalid': field(control({ label: 'Invalid Input', placeholder: 'Error', invalid: true }), description('This field contains validation errors.')),
  'input-fieldgroup': fieldGroup([
    control({ label: 'Name', placeholder: 'Jordan Lee' }),
    field(control({ label: 'Email', type: 'email', placeholder: 'name@example.com' }), description("We'll send updates to this address.")),
    rowOf(b('shadcn.button', 'default', { variant: 'outline', label: 'Reset' }), b('shadcn.button', 'default', { label: 'Submit' })),
  ]),
  'input-inline': rowOf({ ...control({ type: 'search', placeholder: 'Search...' }), grow: true }, b('shadcn.button', 'default', { label: 'Search' })),
  'input-grid': { group: 'row', gap: GROUP, maxWidth: 384, width: 'fill', parts: [{ ...control({ label: 'First Name', placeholder: 'Jordan' }), grow: true }, { ...control({ label: 'Last Name', placeholder: 'Lee' }), grow: true }] },
  'field-input': col(SET, [fieldGroup([field(control({ label: 'Username', placeholder: 'Max Leiter' }), description('Choose a unique username for your account.')), field(b('shadcn.field-text', 'title', { text: 'Password' }), description('Must be at least 8 characters long.', 'description-above-control'), control({ type: 'password', placeholder: '••••••••' }))])], { width: 'fill', maxWidth: 320 }),
  'field-fieldset': col(SET, [{ ...b('shadcn.field-text', 'legend', { text: 'Address Information' }), margin: [0, 0, -12, 0] }, // the legend's mb-3 stands alone: the 24 px FieldSet gap does not follow a legend (as the kit's field-layout set look)
     b('shadcn.field-text', 'description-after-legend', { text: 'We need your address to deliver your order.' }), fieldGroup([control({ label: 'Street Address', placeholder: '123 Main St' }), { group: 'row', gap: 16, width: 'fill', parts: [{ ...control({ label: 'City', placeholder: 'New York' }), grow: true }, { ...control({ label: 'Postal Code', placeholder: '90502' }), grow: true }] }])], { width: 'fill', maxWidth: 384 }),
  'input-group-inline-start': col(FIELD, [b('shadcn.field-text', 'title', { text: 'Input' }), b('shadcn.input-group', 'icon', { placeholder: 'Search...' }), description('Icon positioned at the start.')], { width: 'fill', maxWidth: 384 }),
  'skeleton-text': col(8, [sk(16, 'fill'), sk(16, 'fill'), sk(16, '75%')], { width: 'fill', maxWidth: 320 }),
  'skeleton-form': col(28, [col(12, [sk(16, 80), sk(32, 'fill')]), col(12, [sk(16, 96), sk(32, 'fill')]), sk(32, 96)], { width: 'fill', maxWidth: 320 }),
  'skeleton-table': col(8, [0, 1, 2, 3, 4].map(() => ({ group: 'row', gap: 16, width: 'fill', parts: [{ ...sk(16, 'fill'), grow: true }, sk(16, 96), sk(16, 80)] }) as Group), { width: 'fill', maxWidth: 384 }),
  // toggle and tabs (lane n1)
  'tabs-line': one('shadcn.tabs', 'line', { label1: 'Overview', label2: 'Analytics', label3: 'Reports', text1: '', text2: '', text3: '' }),
  'tabs-vertical': one('shadcn.tabs', 'vertical', { label1: 'Account', label2: 'Password', label3: 'Notifications', text1: '', text2: '', text3: '' }),
  'tabs-disabled': one('shadcn.tabs', 'disabled', { text1: '' }),
  'tabs-icons': one('shadcn.tabs', 'icons', { label1: 'Preview', label2: 'Code', text1: '', text2: '' }),
  'toggle-demo': one('shadcn.toggle', 'default', { variant: 'outline', size: 'sm', icon: 'bookmark', label: 'Bookmark', fill: true }),
  'toggle-outline': { group: 'row', gap: 8, parts: [b('shadcn.toggle', 'default', { variant: 'outline', icon: 'italic', label: 'Italic' }), b('shadcn.toggle', 'default', { variant: 'outline', icon: 'bold', label: 'Bold' })] },
  'toggle-text': one('shadcn.toggle', 'default', { icon: 'italic', label: 'Italic' }),
  'toggle-sizes': { group: 'row', gap: 8, parts: [['sm', 'Small'], ['default', 'Default'], ['lg', 'Large']].map(([size, label]) => b('shadcn.toggle', 'default', { variant: 'outline', icon: 'none', size, label })) },
  'toggle-disabled': { group: 'row', gap: 8, parts: [b('shadcn.toggle', 'default', { icon: 'none', label: 'Disabled', disabled: true }), b('shadcn.toggle', 'default', { variant: 'outline', icon: 'none', label: 'Disabled', disabled: true })] },
  'toggle-group-demo': one('shadcn.toggle-group', 'multiple', { variant: 'outline' }),
  'toggle-group-vertical': one('shadcn.toggle-group', 'vertical', { variant: 'outline', size: 'sm' }),
  'toggle-group-disabled': one('shadcn.toggle-group', 'disabled'),
  'combobox-basic': one('shadcn.combobox', 'default'),
  'combobox-popup': one('shadcn.combobox', 'popup'),
  'combobox-clear': one('shadcn.combobox', 'clear'),
  'combobox-auto-highlight': one('shadcn.combobox', 'auto-highlight'),
  'combobox-disabled': one('shadcn.combobox', 'disabled'),
  'combobox-invalid': one('shadcn.combobox', 'invalid'),
  'command-demo': one('shadcn.command', 'default'),
  'command-basic': one('shadcn.command', 'basic'),
  'command-shortcuts': one('shadcn.command', 'shortcuts'),
  'command-groups': one('shadcn.command', 'groups'),
  'command-scrollable': one('shadcn.command', 'scrollable'),
  'command-rtl': one('shadcn.command', 'rtl'),
  ...Object.fromEntries(['demo', 'basic', 'range', 'booked-dates', 'custom-days', 'week-numbers'].map((look) => [`calendar-${look}`, one('shadcn.calendar', look)])),
  'calendar-caption': one('shadcn.calendar', 'demo'),
  'kbd-demo': col(16, [{ group: 'row', gap: 4, parts: ['⌘', '⇧', '⌥', '⌃'].map((label) => b('shadcn.kbd', 'key', { label })) }, { group: 'row', gap: 4, align: 'center', parts: [b('shadcn.kbd', 'key', { label: 'Ctrl' }), t('+'), b('shadcn.kbd', 'key', { label: 'B' })] }], { align: 'center' }),
  'kbd-group': col(16, [{ group: 'row', gap: 4, align: 'center', parts: [t('Use', { muted: true }), b('shadcn.kbd', 'key', { label: 'Ctrl + B' }), b('shadcn.kbd', 'key', { label: 'Ctrl + K' }), t('to open the command palette', { muted: true })] }], { align: 'center' }),
  'input-required': field({ group: 'row', gap: 4, parts: [b('shadcn.field-text', 'title', { text: 'Required Field' }), { text: '*', destructive: true }] }, control({ placeholder: 'This field is required', required: true }), description('This field must be filled out.')),
  'input-badge': field({ group: 'row', width: 'fill', align: 'center', gap: 8, parts: [{ ...b('shadcn.field-text', 'title', { text: 'Webhook URL' }), grow: true }, b('shadcn.badge', 'default', { variant: 'secondary', label: 'Beta' })] }, control({ placeholder: 'https://api.example.com/webhook' })),
  'textarea-field': field(b('shadcn.field-text', 'title', { text: 'Message' }), description('Enter your message below.', 'description-above-control'), b('shadcn.textarea', 'default', { placeholder: 'Type your message here.' })),
  'textarea-button': col(8, [b('shadcn.textarea', 'default', { placeholder: 'Type your message here.' }), { ...b('shadcn.button', 'default', { label: 'Send message' }), width: 'fill' }], { width: 'fill', align: 'stretch' }),
  'spinner-basic': col(32, [b('shadcn.spinner', 'default')], { align: 'center' }),
  'label-demo': one('shadcn.checkbox', 'default', check),
  'chart-example': { ...one('shadcn.chart', 'default'), width: 'fill' },
  'chart-example-grid': { ...one('shadcn.chart', 'grid'), width: 'fill' },
  'chart-example-axis': { ...one('shadcn.chart', 'axis'), width: 'fill' },
  'chart-example-tooltip': { ...one('shadcn.chart', 'tooltip'), width: 'fill' },
  'chart-example-legend': { ...one('shadcn.chart', 'legend'), width: 'fill' },
  'chart-tooltip': one('shadcn.chart', 'tooltips'),
  'marker-variants': colOf(
    b('shadcn.marker', 'default', { label: 'A default marker for inline notes.' }),
    b('shadcn.marker', 'separator', { label: 'A separator marker' }),
    b('shadcn.marker', 'border', { label: 'A border marker for row boundaries.' }),
  ),
  'marker-separator': colOf(...['Today', 'Worked for 42s', 'Conversation compacted'].map((label) => b('shadcn.marker', 'separator', { label }))),
  'select-demo': one('shadcn.select', 'default'),
  'select-groups': one('shadcn.select', 'groups'),
  'select-scrollable': one('shadcn.select', 'scrollable'),
  'select-rtl': one('shadcn.select', 'rtl'),
  'select-disabled': one('shadcn.select', 'default', { disabled: true }),
  'select-invalid': one('shadcn.select', 'default', { invalid: true, label: 'Fruit' }),
  'scroll-fade-demo': one('shadcn.scroll-fade', 'demo'),
  'scroll-fade-overflow': one('shadcn.scroll-fade', 'overflow'),
  'scroll-fade-horizontal': one('shadcn.scroll-fade', 'horizontal'),
  'scroll-fade-edge': one('shadcn.scroll-fade', 'edge'),
  'scroll-fade-size': one('shadcn.scroll-fade', 'size'),
  'scroll-fade-none': one('shadcn.scroll-fade', 'none'),
  'scroll-fade-rtl': one('shadcn.scroll-fade', 'rtl'),
  'shimmer-demo': one('shadcn.shimmer', 'demo'),
  'shimmer-color': one('shadcn.shimmer', 'color'),
  'shimmer-duration': one('shadcn.shimmer', 'duration'),
  'shimmer-spread': one('shadcn.shimmer', 'spread'),
  'shimmer-angle': one('shadcn.shimmer', 'angle'),
  'shimmer-none': one('shadcn.shimmer', 'none'),
  'shimmer-rtl': one('shadcn.shimmer', 'rtl'),
  'shimmer-marker': one('shadcn.shimmer', 'marker'),
  'shimmer-once': one('shadcn.shimmer', 'once'),
  'scroll-area-demo': one('shadcn.scroll-area', 'vertical'),
  'scroll-area-rtl': one('shadcn.scroll-area', 'rtl'),
  'native-select-demo': one('shadcn.native-select', 'default', { placeholder: 'Select status' }, [['todo', 'Todo'], ['in-progress', 'In Progress'], ['done', 'Done'], ['cancelled', 'Cancelled']]),
  'native-select-disabled': one('shadcn.native-select', 'default', { disabled: true, placeholder: 'Disabled' }, FRUIT),
  'native-select-invalid': one('shadcn.native-select', 'default', { invalid: true, placeholder: 'Error state' }, FRUIT),
  'pagination-demo': one('shadcn.pagination', 'default', { label1: '1', label2: '2', label3: '3', active: '2', link1: link('#'), link2: link('#'), link3: link('#'), previousLink: link('#'), nextLink: link('#') }),
  'progress-label': one('shadcn.progress', 'static', { label: 'Upload progress', valueText: '66%', value: 66 }),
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
  // lane n5: trace, code-block (the kit draws the docs' examples' structure; the code is the block's own sample words)
  'code-block-basic': one('shadcn.code-block', 'default'),
  'code-block-header': one('shadcn.code-block', 'header', { title: 'Terminal' }),
  'code-block-floating-actions': one('shadcn.code-block', 'actions'),
  'code-block-line-numbers': one('shadcn.code-block', 'line-numbers'),
  'code-block-highlighted-lines': one('shadcn.code-block', 'highlighted'),
  'code-block-diff': one('shadcn.code-block', 'diff'),
  'code-block-size': colOf(b('shadcn.code-block', 'default'), b('shadcn.code-block', 'small')),
  'code-block-destructive': one('shadcn.code-block', 'destructive'),
  'questionnaire-animated': one('shadcn.questionnaire', 'animated'),
  'message-pattern': { group: 'column', parts: [b('shadcn.ai.chat', 'exchange')], maxWidth: 448 },
  message: { group: 'column', parts: [b('shadcn.ai.chat', 'exchange')], maxWidth: 448 },
  'test-results-suites': one('shadcn.ai.test-results', 'suites'),
  'subagent-running': one('shadcn.ai.subagent', 'running'),
  'subagent-details': one('shadcn.ai.subagent', 'details'),
  'model-selector': one('shadcn.ai.model-selector', 'selector'),
  'prompt-input': one('shadcn.ai.prompt-input', 'prompt'),
  'model-selector-demo': one('shadcn.ai.model-selector', 'selector'),
  'prompt-input-demo': one('shadcn.ai.prompt-input', 'prompt'),
  'context-demo': one('shadcn.ai.context', 'context'),
  'chain-of-thought': turn('Why is the checkout deploy so slow?', el('chain-of-thought', 'collapsed'), 'Image optimization takes almost four minutes because its cache key includes the commit hash. Key it on the image directory instead.'),
  checkpoint: thread(user('Rename the button component to action.'), said('Renamed Button to Action in components/ui/button.tsx.'), el('checkpoint', 'checkpoint'), user('Update the docs to match.'), said('Updated the Button page to say Action.')),
  plan: turn('Migrate the dialog components to Base UI.', el('plan', 'done'), 'Migrated Dialog and AlertDialog. The type checker passes.'),
  queue: turn('Add dark mode to the settings page.', el('queue', 'completed'), 'Dark mode is in. The toggle is under Settings, Appearance.'),
  'stack-trace': turn('Reset the database and seed it.', el('stack-trace', 'reset'), 'The migrations ran, but the seed failed in seedUsers. One fixture has no profile, so profile.email is undefined.'),
  subagent: turn('Why does image optimization rerun on every deploy?', el('subagent', 'run'), 'Image optimization reruns because its cache is keyed on the commit SHA, which changes on every deploy. Key the cache on a hash of public/images instead, and unchanged images will be skipped.'),
  task: turn('Add Open Graph metadata to the home page.', el('task', 'task'), 'Added Open Graph defaults to app/layout.tsx and a title, description and image for the home page in app/page.tsx.'),
  terminal: turn('Run the checks, then build the app.', el('terminal', 'runs'), 'Lint and tests pass, and the build compiled both routes.'),
  'test-results': turn('Run the checkout tests.', el('test-results', 'run'), 'One test failed. The payment client does not retry a declined card, so the second charge attempt never happens.'),
  context: one('shadcn.ai.context', 'context'),
  'file-tree-demo': one('shadcn.ai.file-tree', 'open'),
  'file-tree': one('shadcn.ai.file-tree', 'open'),
  'plan-description': one('shadcn.ai.plan', 'in-progress'),
  'queue-descriptions': one('shadcn.ai.queue', 'backlog'),
  'terminal-error': one('shadcn.ai.terminal', 'failed'),
  'stack-trace-frames': one('shadcn.ai.stack-trace', 'invoice'),
  'reasoning-duration': one('shadcn.ai.reasoning', 'duration', { title: 'Thought', duration: '12s' }),
  'trace-static': one('shadcn.trace', 'line'),
  'trace-status': col(8, ([['none', 'Searched for minimumReleaseAge', 'search'], ['running', 'Running pnpm build', 'terminal'], ['error', 'Failed to run pnpm lint', 'terminal'], ['pending', 'Run pnpm test', 'terminal']] as const).map(([status, title, icon]) => b('shadcn.trace', 'line', { status, title, icon }))),
  'trace-description': one('shadcn.trace', 'with-description'),
  'trace-collapsible': one('shadcn.trace', 'collapsible'),
  'trace-link': one('shadcn.trace', 'link'),
  'trace-group': one('shadcn.trace', 'group'),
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
