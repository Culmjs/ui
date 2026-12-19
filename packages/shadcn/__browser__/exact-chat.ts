import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'
import { buildReference, gate, MAX_OVER, openPage, type Cell, type State } from '@culmjs/ui-base'
import { PIN_SLACK, type Gap } from './exact-style.ts'
import { PHOTO, PLACEHOLDER } from './photo.ts'
import { RING_OF, withCss } from './pins.ts'

// The exact specs of attachment, attachment-group, bubble and message in Nova and Rhea: the kit's build for the style against the style's reference pages (packages/base/gate/reference/shadcn-<style>/), made from the New York pages
// (gate/restyle.ts), so the cells, the widths and the markup are the New York specs' (exact-attachment.spec.ts, exact-bubble.spec.ts, exact-message.spec.ts). One thin spec file per style and block calls these.
// A cell core cannot draw is pinned, never dropped: `gap(name, cell)` is the pixels over measured when the gap was recorded (STYLES.md, step 8), and a cell fails above max(MAX_OVER, pin + PIN_SLACK).

const REF = (style: string) => new URL(`../../base/gate/reference/shadcn-${style}/`, import.meta.url)
const NEW_YORK = new URL('../../base/gate/reference/shadcn/', import.meta.url)
const refPage = (style: string, name: string, utilities?: string) =>
  buildReference(readFileSync(new URL(`${name}.html`, REF(style)), 'utf8'), readFileSync(new URL('theme.css', REF(style)), 'utf8') + (utilities ? '\n' + readFileSync(new URL(utilities, NEW_YORK), 'utf8') : ''))

/** The cells that are over their limit: the gate's MAX_OVER, or the cell's pin plus PIN_SLACK. `CULM_PINS=1` prints every cell over the gate as `PIN <label> <state> <scheme> <width> <over>`. */
function over(cells: Cell[], pin: (c: Cell) => number | undefined, label: string): string[] {
  return cells.flatMap((c) => {
    if (process.env.CULM_PINS && c.over > MAX_OVER) console.log(`PIN ${label} ${c.state} ${c.scheme} ${c.width} ${c.over}`)
    const p = pin(c)
    const limit = p === undefined ? MAX_OVER : Math.max(MAX_OVER, p + PIN_SLACK)
    return c.over > limit ? [`${c.width}px ${c.scheme} ${c.state}: ${c.over} px over${p === undefined ? '' : ` (pinned ${p}, limit ${limit})`}`] : []
  })
}

type Part = { block?: string; look?: string; set?: Record<string, string>; pad?: boolean }
type Opts = { gap?: Gap; todos?: string[] }

/** The kit of a style, its registry, and the page the specs build: one column of blocks, padding 24, gap 16. */
function world(style: StyleName, defaultBlock: string) {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const look = plugin.looks!.find((l) => l.id === 'shadcn-neutral')!
  function block(id: string, p: Part): Node {
    const r = insertBlock(registry, p.block ?? defaultBlock, p.look ?? 'default', id)
    assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
    let root = r.root
    for (const [k, v] of Object.entries(p.set ?? {})) {
      const s = applySetting(registry, root, k, v)
      assert.ok(s.ok, s.ok ? '' : `${k}=${v} ${JSON.stringify(s.problems)}`)
      root = s.root
    }
    // the reference holds the part in a py-6 div, so its overhang is inside the clip
    return p.pad ? ({ id: `${id}w`, kind: 'box', name: 'Wrap', slot: {}, style: { base: { padding: [24, 0, 24, 0] } }, children: [root] } as Node) : root
  }
  function page(parts: Part[], column: NonNullable<Node['style']> = { base: { padding: 24, gap: 16 } }, photo = false): string {
    const site = emptySite('Ada', look)
    const root = site.pages[0].root
    root.style = column
    root.children = parts.map((p, i) => block(`b${i + 1}`, p))
    const compiled = compilePage(site, 'home', { registry })
    assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled))
    return photo ? compiled.html.replaceAll(PLACEHOLDER, PHOTO) : compiled.html
  }
  return { registry, block, page }
}
const nth = (n: number) => `main > div > :nth-child(${n})`

// ---------- attachment ----------
type Item = [name: string, part: Part]
const fill = { width: 'fill' }
const remove = (title: string) => ({ a2Label: `Remove ${title}` })
const none = { actions: '' }
const STATE_CARDS: Item[] = [
  ['idle', { set: { state: 'idle', ...fill, title: 'selected-file.pdf', description: 'Ready to upload', ...remove('selected-file.pdf') } }],
  ['uploading', { set: { state: 'uploading', ...fill, title: 'design-system.zip', description: 'Uploading · 64%', a2Label: 'Cancel upload' } }],
  ['processing', { set: { state: 'processing', ...fill, title: 'market-research.pdf', description: 'Processing document', ...remove('market-research.pdf') } }],
  ['error', { set: { state: 'error', ...fill, title: 'financial-model.xlsx', description: 'Upload failed. Try again.', copy: 'show', a1Label: 'Copy link', ...remove('financial-model.xlsx') } }],
  ['done', { set: { state: 'done', ...fill, title: 'uploaded-report.pdf', description: 'Uploaded · 1.8 MB', ...remove('uploaded-report.pdf') } }],
]
const SIZE_CARDS: Item[] = [
  ['default', { set: { ...fill, ...none, title: 'Default attachment', description: 'PDF · 2.4 MB' } }],
  ['sm', { set: { size: 'sm', ...fill, ...none, title: 'Small attachment', description: 'PDF · 2.4 MB' } }],
  ['xs without a description', { set: { size: 'xs', ...fill, ...none, descriptionShown: '', title: 'Extra small attachment' } }],
  ['xs with an action', { set: { size: 'xs', ...fill, title: 'Extra small attachment', description: 'PDF · 2.4 MB', a2Label: 'Remove' } }],
  ['default w-fit with an action', { set: { title: 'sales-dashboard.pdf', description: 'PDF · 2.4 MB', a2Label: 'Download' } }],
  ['image media, done', { look: 'image', set: { src: PLACEHOLDER, ...fill, ...none, title: 'Workspace', description: 'JPEG · 1.2 MB' } }],
  ['image media, uploading (opacity 0.6)', { look: 'image', set: { src: PLACEHOLDER, state: 'uploading', ...fill, ...none, title: 'Workspace', description: 'Uploading · 64%' } }],
  ['sm uploading', { set: { state: 'uploading', size: 'sm', ...fill, ...none, title: 'Small upload', description: 'Uploading · 64%' } }],
  ['xs uploading', { set: { state: 'uploading', size: 'xs', ...fill, ...none, title: 'Extra small upload', description: 'Uploading · 64%' } }],
]
const VERTICAL_CARDS: Item[] = [
  ['vertical image', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG · 1.2 MB' } }],
  ['vertical image with an action', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', title: 'workspace.jpg', description: 'JPEG · 1.2 MB', a2Label: 'Remove workspace.jpg' } }],
  ['vertical icon', { set: { orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF · 2.4 MB' } }],
  ['vertical error', { set: { state: 'error', orientation: 'vertical', actions: '', title: 'model.xlsx', description: 'Failed' } }],
  ['vertical uploading', { set: { state: 'uploading', orientation: 'vertical', actions: '', title: 'archive.zip', description: '64%' } }],
  ['vertical sm image', { look: 'image', set: { src: PLACEHOLDER, size: 'sm', orientation: 'vertical', actions: '', title: 'workspace.jpg', description: 'JPEG · 1.2 MB' } }],
  ['vertical xs icon', { set: { size: 'xs', orientation: 'vertical', actions: '', title: 'report.pdf', description: 'PDF' } }],
  ['vertical processing', { set: { state: 'processing', orientation: 'vertical', actions: '', title: 'archive.zip', description: 'Processing' } }],
]
const TRIGGER_CARDS: Item[] = [
  ['with a trigger: rest, hover and focus-visible', { set: { ...fill, trigger: 'show', copy: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a1Label: 'Copy link', a2Label: 'Remove research-summary.pdf' } }],
  ['vertical image with a trigger: rest, hover and focus-visible', { look: 'image', set: { src: PLACEHOLDER, orientation: 'vertical', trigger: 'show', title: 'workspace.jpg', description: 'JPEG · 1.2 MB', a2Label: 'Remove workspace.jpg' } }],
  ['sm with a trigger', { set: { size: 'sm', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }],
  ['xs with a trigger', { set: { size: 'xs', ...fill, trigger: 'show', title: 'research-summary.pdf', description: 'Open preview dialog', a2Label: 'Remove research-summary.pdf' } }],
  ['idle with a trigger', { set: { state: 'idle', ...fill, trigger: 'show', title: 'selected-file.pdf', description: 'Ready to upload', a2Label: 'Remove selected-file.pdf' } }],
  ['error with a trigger', { set: { state: 'error', ...fill, trigger: 'show', title: 'financial-model.xlsx', description: 'Upload failed. Try again.', a2Label: 'Remove financial-model.xlsx' } }],
]
const UTILITIES = 'attachment-utilities.css'

export function attachmentSuite(style: StyleName, opts: Opts = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const { page } = world(style, 'shadcn.attachment')
  const refs: Record<string, string> = {}
  before(async () => {
    for (const n of ['attachment', 'attachment-sizes', 'attachment-vertical', 'attachment-trigger']) refs[n] = await refPage(style, n, UTILITIES)
  })
  const suite = (file: string, items: Item[], column: NonNullable<Node['style']> | undefined, states: State[] = ['rest'], inner = '', pause = true) => {
    for (const [i, [name]] of items.entries()) {
      test(`${style} shadcn.attachment ${name} (${file}.html) matches shadcn in every cell`, { timeout: 240_000 }, async () => {
        const cells = await gate({ reference: withCss(refs[file]), culm: withCss(page(items.map(([, p]) => p), column, true)), selector: nth(i + 1) + inner, states, pause: pause ? 0 : undefined })
        assert.equal(cells.length, 6 * states.length)
        assert.deepEqual(over(cells, (c) => gap(name, c), `${style} ${name}`), [])
      })
    }
  }
  const col = (start: boolean) => ({ base: { padding: 24, gap: 16, ...(start ? { align: 'start' as const } : {}) } })
  suite('attachment', STATE_CARDS, col(false))
  suite('attachment-sizes', SIZE_CARDS, col(false))
  suite('attachment-vertical', VERTICAL_CARDS, { base: { padding: 24, gap: 16, direction: 'row', wrap: true, align: 'start' }, phone: { direction: 'row' } }, ['rest'])
  suite('attachment-trigger', TRIGGER_CARDS, col(true), ['rest', 'hover', 'focus-visible'], ' > :last-child')

  // The card's ring is `focus-within:ring-1 ring-ring/50` (the style's ring colour): it shows when the trigger or an action has focus. The gate clips the focused element, inside the ring, so read the card's box-shadow from both pages.
  for (const [what, find] of [['the trigger', `[...card.querySelectorAll('a, button')].at(-1)`], ['an action', `[...card.querySelectorAll('a, button')].find((e) => (e.getAttribute('aria-label') ?? e.textContent).includes('Remove'))`]] as const)
    for (const scheme of ['light', 'dark'] as const)
      test(`${style} shadcn.attachment with a trigger: the card rings when ${what} has focus (${scheme}), as shadcn's does`, { timeout: 120_000 }, async () => {
        const read = async (html: string) => {
          const p = await openPage('about:blank', 1280, 800)
          try {
            // the scheme first: the reference's script sets its `dark` class once, at load
          await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
          await p.send('Page.navigate', { url: `data:text/html;charset=utf-8,${encodeURIComponent(withCss(html))}` })
          for (let i = 0; i < 100 && !(await p.eval<boolean>(`document.readyState === 'complete' && !!document.querySelector('main')`)); i++) await new Promise((r) => setTimeout(r, 50))
            await p.eval('document.fonts.ready.then(() => true)')
            return await p.eval<{ rest: string; focused: string }>(`(() => { const card = document.querySelector('main > div > :nth-child(1)'); const ring = ${RING_OF}; const rest = ring(getComputedStyle(card).boxShadow); ${find}.focus(); return { rest, focused: ring(getComputedStyle(card).boxShadow) } })()`)
          } finally {
            await p.close()
          }
        }
        const ref = await read(refs['attachment-trigger'])
        const mine = await read(page([TRIGGER_CARDS[0][1]], col(true), true))
        assert.equal(ref.rest, 'none')
        assert.notEqual(ref.focused, 'none')
        assert.equal(mine.rest, 'none')
        assert.equal(mine.focused, ref.focused)
      })

  // gap attachment-trigger-outline, shot as rendered: nothing removes the browser's outline on either page (shadcn's trigger is outline-none, ours keeps the outline, see exact-attachment.spec.ts).
  test(`${style} shadcn.attachment trigger, focus-visible as rendered (gap attachment-trigger-outline)`, { timeout: 240_000 }, async () => {
    const items = TRIGGER_CARDS.slice(0, 1)
    const cells = await gate({ reference: refs['attachment-trigger'], culm: page(items.map(([, p]) => p), col(true), true), selector: nth(1) + ' > :last-child', states: ['focus-visible'], pause: 0 })
    assert.equal(cells.length, 6)
    assert.deepEqual(over(cells, (c) => gap('trigger outline', c), `${style} trigger outline`), [])
  })

  // The title's shimmer mid-cycle (core's `animate: 'shimmer'` and shadcn's `shimmer` are both a 2 s linear sweep; the gate's pauseAnimations seeks the css loop of each page). The first frame is the suites above.
  for (const pause of [500, 1000, 1500])
    test(`${style} shadcn.attachment uploading and processing ${pause} ms into the shimmer match shadcn`, { timeout: 240_000 }, async () => {
      for (const i of [1, 2]) {
        const name = `shimmer ${pause} ${STATE_CARDS[i][0]}`
        const cells = await gate({ reference: withCss(refs.attachment), culm: withCss(page(STATE_CARDS.map(([, p]) => p), col(false), true)), selector: nth(i + 1), states: ['rest'], pause })
        assert.equal(cells.length, 6)
        assert.deepEqual(over(cells, (c) => gap(name, c), `${style} ${name}`), [], name)
      }
    })
}

export function attachmentGroupSuite(style: StyleName, opts: Opts = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const { page } = world(style, 'shadcn.attachment-group')
  let reference: string
  before(async () => {
    reference = await refPage(style, 'attachment-group', UTILITIES)
  })
  const items: Item[] = [
    ['group of three w-64 cards', { block: 'shadcn.attachment-group', look: 'group', set: { src: PLACEHOLDER } }],
    ['gallery of five vertical pictures', { block: 'shadcn.attachment-group', look: 'gallery', set: { src: PLACEHOLDER } }],
  ]
  for (const [i, [name]] of items.entries())
    test(`${style} shadcn.attachment-group ${name} matches shadcn in every cell (the scroll fade, no scrollbar)`, { timeout: 240_000 }, async () => {
      // no pause: pausing sets currentTime on shadcn's scroll-timeline mask animation, which throws
      const cells = await gate({ reference: withCss(reference), culm: withCss(page(items.map(([, p]) => p), { base: { padding: 24, gap: 16 } }, true)), selector: nth(i + 1), states: ['rest'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(over(cells, (c) => gap(name, c), `${style} ${name}`), [])
    })
}

// ---------- bubble ----------
const VARIANTS = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive']
export function bubbleSuite(style: StyleName, opts: Opts = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const { page } = world(style, 'shadcn.bubble')
  const refs: Record<string, string> = {}
  before(async () => {
    for (const n of ['bubble', 'bubble-link', 'bubble-reactions', 'bubble-group']) refs[n] = await refPage(style, n)
  })
  const run = async (file: string, parts: Part[], selector: string, states: State[], name: string, withStyles = false) => {
    const cells = await gate({ reference: withStyles ? withCss(refs[file]) : refs[file], culm: withStyles ? withCss(page(parts)) : page(parts), selector, states })
    assert.equal(cells.length, 6 * states.length)
    assert.deepEqual(over(cells, (c) => gap(name, c), `${style} ${name}`), [])
  }
  // bubble.html: 1 to 7 the variants at align start, 8 default, 9 outline, 10 ghost at align end
  const PLAIN: Part[] = [...VARIANTS.map((variant) => ({ set: { variant } })), { set: { align: 'end' } }, { set: { variant: 'outline', align: 'end' } }, { set: { variant: 'ghost', align: 'end' } }]
  for (const [i, name] of [...VARIANTS.map((v) => `${v}, align start`), 'default, align end', 'outline, align end', 'ghost, align end'].entries())
    test(`${style} shadcn.bubble ${name} matches shadcn in every cell`, { timeout: 180_000 }, () => run('bubble', PLAIN, nth(i + 1), ['rest'], name))
  // bubble-link.html: 1 to 7 the variants as a link at align start, 8 default at align end. The browser's focus outline is taken off both pages (SOURCE.md, Gaps: outline-none).
  const LINKS: Part[] = [...VARIANTS.map((variant) => ({ look: 'link', set: { variant } })), { look: 'link', set: { align: 'end' } }]
  for (const [i, name] of [...VARIANTS.map((v) => `${v}, align start`), 'default, align end'].entries())
    test(`${style} shadcn.bubble link ${name} matches shadcn at rest, hover and focus-visible`, { timeout: 240_000 }, () => run('bubble-link', LINKS, `main > div > :nth-child(${i + 1}) a`, ['rest', 'hover', 'focus-visible'], `link ${name}`, true))
  // bubble-reactions.html: 1 top start, 2 top end, 3 bottom start, 4 bottom end (bubble align start), 5 bottom end on a bubble at align end
  const SIDES: Part[] = [
    { set: { reactions: 'show', moreReactions: 'show', side: 'top', reactionAlign: 'start' }, pad: true },
    { set: { reactions: 'show', moreReactions: 'show', side: 'top', reactionAlign: 'end' }, pad: true },
    { set: { reactions: 'show', moreReactions: 'show', side: 'bottom', reactionAlign: 'start' }, pad: true },
    { set: { reactions: 'show', moreReactions: 'show', side: 'bottom', reactionAlign: 'end' }, pad: true },
    { set: { reactions: 'show', moreReactions: 'show', align: 'end' }, pad: true },
  ]
  for (const [i, name] of ['top start', 'top end', 'bottom start', 'bottom end', 'bottom end on an end bubble'].entries())
    test(`${style} shadcn.bubble reactions ${name} match shadcn in every cell`, { timeout: 180_000 }, () => run('bubble-reactions', SIDES, nth(i + 1), ['rest'], `reactions ${name}`))
  // bubble-group.html: 1 a group of three end-aligned bubbles, the last with a reaction at the start; 2 the confirm bubble (reactions holding shadcn's ghost xs button)
  const GROUP: Part[] = [{ look: 'group', set: { align: 'end', reactions: 'show', reaction: '\u{1F440}', reactionAlign: 'start' }, pad: true }, { look: 'confirm', set: { variant: 'destructive' }, pad: true }]
  for (const [i, name] of ['a group of three bubbles', 'the confirm bubble'].entries())
    test(`${style} shadcn.bubble ${name} matches shadcn in every cell`, { timeout: 180_000 }, () => run('bubble-group', GROUP, nth(i + 1), ['rest'], name))
}

// ---------- message ----------
export function messageSuite(style: StyleName, opts: Opts = {}) {
  for (const t of opts.todos ?? []) test.todo(t)
  const gap = opts.gap ?? (() => undefined)
  const { page } = world(style, 'shadcn.message')
  const refs: Record<string, string> = {}
  before(async () => {
    for (const n of ['message', 'message-more']) refs[n] = await refPage(style, n)
  })
  // message.html, in order: 1 start with an avatar, 2 end with an avatar, 3 two bubbles, 4 header, 5 end with a footer.
  // message-more.html: 1 avatar and footer (lifted 32 px), 2 end with avatar and footer, 3 a MessageGroup of two, 4 header, ghost bubble and footer, 5 a footer of three ghost icon buttons.
  // Two pages: the gate throws for a clip outside the 900 px viewport, and at 390 px the ten messages are taller than that.
  const PAGES: Record<string, [string, Part][]> = {
    message: [
      ['start with an avatar', { set: { initials: 'R' } }],
      ['end with an avatar', { set: { initials: 'R', align: 'end', variant: 'default', text: 'Can you share the exact error?' } }],
      ['start with two bubbles', { look: 'bubbles', set: { initials: 'R', text: "Here's the error from the logs" } }],
      ['start with a header', { look: 'header-footer', set: { footer: '', text: 'I already checked the logs.' } }],
      ['end with a footer', { look: 'header-footer', set: { header: '', align: 'end', variant: 'default', text: 'Send the report to the team. Ping @shadcn if you need help.' } }],
    ],
    'message-more': [
      ['start with an avatar and a footer', { set: { initials: 'R', footer: 'show', text: 'Alright, let me take a look.' } }],
      ['end with an avatar and a footer', { set: { initials: 'R', footer: 'show', align: 'end', variant: 'default', text: "It's a one-line change." } }],
      ['a group of two messages', { look: 'group', set: { initials: 'R', text: 'I checked the registry addresses.' } }],
      ['start with a header, a ghost bubble and a footer', { look: 'header-footer', set: { variant: 'ghost', text: 'Ghost bubbles take the full width of the container.' } }],
      ['start with a footer of three ghost icon buttons', { look: 'actions', set: { text: 'The install failure is coming from the workspace package.' } }],
    ],
  }
  for (const [file, parts] of Object.entries(PAGES))
    for (const [i, [name]] of parts.entries())
      test(`${style} shadcn.message ${name} (${file}.html) matches shadcn in every cell`, { timeout: 180_000 }, async () => {
        const cells = await gate({ reference: refs[file], culm: page(parts.map(([, p]) => p)), selector: nth(i + 1), states: ['rest'] })
        assert.equal(cells.length, 6)
        assert.deepEqual(over(cells, (c) => gap(name, c), `${style} ${name}`), [])
      })

  // The footer's three buttons on hover. message-more.html child 5; the buttons are siblings of one tag in each footer (shadcn's `button`, Culm's `a`), so the k-th of the type is the k-th button.
  const FOOT = (k: number) => `main > div > :nth-child(5) :is(a, button):nth-of-type(${k})`
  for (const [k, name] of [[1, 'Copy'], [2, 'Like'], [3, 'Dislike']] as const)
    test(`${style} shadcn.message footer ${name}: the hover matches shadcn`, { timeout: 180_000 }, async () => {
      const cells = await gate({ reference: withCss(refs['message-more']), culm: withCss(page(PAGES['message-more'].map(([, p]) => p))), selector: FOOT(k), states: ['hover'] })
      assert.equal(cells.length, 6)
      assert.deepEqual(over(cells, (c) => gap(`footer ${name} hover`, c), `${style} footer ${name} hover`), [])
    })
}

/** gap embedded-avatar-style: the message draws shadcn.avatar's fallback in New York's classes, which Nova and Rhea restyle (the `after:` border in the border colour, `mix-blend-darken`; avatar is not converted yet). Pixels over, the same at 1280, 834 and 390 px in both styles, by cell name then scheme. */
const AVATAR = { light: 137, dark: 147 }
const AVATAR_FOOTER = { light: 136, dark: 150 }
const AVATAR_PAIR = { light: 274, dark: 294 }
const AVATAR_CELLS: Record<string, { light: number; dark: number }> = {
  'start with an avatar': AVATAR,
  'end with an avatar': AVATAR,
  'start with two bubbles': AVATAR,
  'start with an avatar and a footer': AVATAR_FOOTER,
  'end with an avatar and a footer': AVATAR_FOOTER,
  'a group of two messages': AVATAR_PAIR,
}
export const AVATAR_GAP: Gap = (name, c) => (c.state === 'rest' ? AVATAR_CELLS[name]?.[c.scheme] : undefined)
export const AVATAR_TODO = `gap embedded-avatar-style: shadcn.message draws the avatar of New York (a 32 px fallback circle with no \`after:\` border), and Nova's and Rhea's avatar has \`after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken\` (dark: lighten). Pixels over (light, dark) at 1280, 834 and 390 px: ${Object.entries(AVATAR_CELLS).map(([n, p]) => `${n} ${p.light}, ${p.dark}`).join('; ')}. Closes when shadcn.avatar converts: the message takes avatarKit(style).`

/** gap shimmer-dark-highlight: in dark, shadcn's shimmer highlight is white at full opacity and core's is currentColor at 20%: the same cells and numbers as New York's (exact-attachment.spec.ts), in Nova and Rhea. Pixels over, dark only, the same at every width unless a row says the three widths. */
const UPLOADING: Record<string, number> = { uploading: 16, processing: 11, 'image media, uploading (opacity 0.6)': 12, 'sm uploading': 17, 'xs uploading': 21, 'vertical uploading': 15 }
/** `shimmer <ms> <uploading|processing>` at 1280, 834 and 390 px (dark). */
const SHIMMER: Record<string, number[]> = { 'shimmer 500 uploading': [5, 317, 603], 'shimmer 500 processing': [0, 419, 565], 'shimmer 1000 uploading': [5, 5, 428], 'shimmer 1000 processing': [0, 0, 517], 'shimmer 1500 uploading': [5, 5, 5], 'shimmer 1500 processing': [0, 0, 0] }
const shimmerGap: Gap = (name, c) => (c.scheme !== 'dark' ? undefined : (UPLOADING[name] ?? SHIMMER[name]?.[[1280, 834, 390].indexOf(c.width)]))
/** gap attachment-trigger-outline: the trigger's focus-visible cell as rendered, pixels over at 1280, 834, 390 px, light then dark (Rhea's corners are 4 px rounder). */
const OUTLINE: Record<string, number[]> = { nova: [5193, 7740, 3409, 5064, 1633, 2400], rhea: [5213, 7742, 3429, 5066, 1653, 2402] }
export const ATTACHMENT_GAP = (style: 'nova' | 'rhea'): Gap => (name, c) =>
  name === 'trigger outline' ? OUTLINE[style][[1280, 834, 390].indexOf(c.width) * 2 + (c.scheme === 'dark' ? 1 : 0)] : shimmerGap(name, c)
export const ATTACHMENT_TODO = `gap attachment-trigger-outline: the trigger keeps the browser's focus outline (core's focusMark refuses outline none on a node that draws no mark of its own); as rendered, trigger focus-visible, pixels over at 1280, 834, 390 px light then dark: nova ${OUTLINE.nova.join(', ')}; rhea ${OUTLINE.rhea.join(', ')}.`
export const SHIMMER_TODO = `gap shimmer-dark-highlight: in dark the title of an uploading or processing attachment shimmers with core's one highlight (currentColor at 20%) where shadcn's is white at full opacity: the numbers of New York's exact-attachment.spec.ts. Pixels over, dark: ${Object.entries(UPLOADING).map(([n, v]) => `${n} ${v}`).join('; ')}; mid-sweep at 1280, 834 and 390 px: ${Object.entries(SHIMMER).map(([n, v]) => `${n} ${v.join(', ')}`).join('; ')}.`
