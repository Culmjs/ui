import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk, type Look, type Node } from '@culmjs/core'
import { table } from '../src/blocks/table.ts'
import ui from '../src/index.ts'

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const CULM = join(REPO, '../../node_modules/@culmjs/tools/bin/culm.js')

export const LOOK: Look = {
  id: 'plain',
  name: 'Plain',
  family: 'Minimal',
  brand: '#2255aa',
  ink: '#111111',
  bg: '#ffffff',
  headingFont: 'sys:serif',
  bodyFont: 'sys:sans',
  corners: 4,
  dark: 'auto',
}

/** The table look widened to 8 cells a row of long words, as a plain tree: a shortform `{block}` entry cannot take extra children. Its ids start with `w`; the clone keeps the table's nowrap (as shadcn's), so it scrolls at every width. */
export function wideTable(): Node {
  const root = structuredClone(table.looks[0].tree)
  const tbl = root.children![0]
  tbl.children!.forEach((row, r) => {
    const first = row.children![1]
    for (let c = 4; c < 8; c++) row.children!.push(structuredClone(first))
    row.children!.forEach((cell, c) => {
      cell.id = `wr${r}c${c}`
      cell.children![0].id = `wr${r}c${c}t`
      cell.children![0].props = { ...cell.children![0].props, runs: [{ text: r === 0 ? `Internationalisation${c}` : `Extraordinarily${c}` }] }
    })
    row.id = `wr${r}`
  })
  tbl.id = 'wtbl'
  root.id = 'wide'
  return root
}

// A plug-in is imported from <project>/node_modules/<name>, so the fixture symlinks the repo there; the repo's exports point at dist/.
// dist/ is gitignored and goes stale, so build it once per process.
// `npm run test:browser` builds once itself and sets UI_KIT_BUILT: its spec files are separate processes, and two prepacks at once delete dist/ under each other.
let built = false
export function buildKit() {
  if (built || process.env.UI_KIT_BUILT) return
  execFileSync('npm', ['run', 'prepack'], { cwd: REPO, stdio: 'pipe' })
  built = true
}

const wide = { width: 'fill', maxWidth: { n: 1100, unit: 'px' } }
// every variant of the display blocks, in a centred column like the kit page
const displayChildren = () => [
  {
    kind: 'row',
    id: 'badges',
    style: { base: { ...wide, gap: 8, wrap: true, align: 'start' } },
    children: [
      ...['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'].map((v, i) => ({ block: 'shadcn.badge', id: `bdg${i + 1}`, label: v, variant: v })),
      // the same as an <a>: its tap target is read by culm check
      ...['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'].map((v, i) => ({ block: 'shadcn.badge', id: `lnk${i + 1}`, look: 'link', linkLabel: v, variant: v })),
    ],
  },
  {
    kind: 'column',
    id: 'alerts',
    style: { base: { ...wide, gap: 16 } },
    children: [
      { block: 'shadcn.alert', id: 'alt1', title: 'Heads up', description: 'This is a default notice.' },
      { block: 'shadcn.alert', id: 'alt2', variant: 'destructive', title: 'Careful', description: 'This is a destructive notice.' },
      { block: 'shadcn.alert', id: 'alt3', look: 'with-icon', title: 'Heads up', description: 'This is a notice with an icon.' },
      { block: 'shadcn.alert', id: 'alt4', look: 'with-icon', variant: 'destructive', title: 'Careful', description: 'This is a destructive notice with an icon.' },
    ],
  },
  // the rule `no-accent` wants one use of the brand colour below the hero, which no shadcn block uses
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

// the navigation blocks on a page of their own: the button group moved here from the kit page (its outline buttons weigh 1,347 bytes more than the secondary ones it was, which took the kit page over core's 16,000 byte css ceiling), and the display page had no room for it; the breadcrumb is here too
const navChildren = () => [
  { kind: 'row', id: 'groups', style: { base: { ...wide, gap: 16, wrap: true, align: 'start' } }, children: [{ block: 'shadcn.button-group', id: 'btng1', label1: 'Day', label2: 'Week', label3: 'Month' }, { block: 'shadcn.button-group', id: 'btng2', look: 'vertical', label1: 'Day', label2: 'Week', label3: 'Month' }] },
  { kind: 'column', id: 'trails', style: { base: { ...wide, gap: 16 } }, children: [{ block: 'shadcn.breadcrumb', id: 'bc1', look: 'ellipsis' }] },
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

// The overlays are on pages of their own: the dialogs' content (an overlay, a card of text, three buttons each) does not fit the kit page under core's 16,000 byte css ceiling, and with the dialog's hidden body (a form of two fields, +1,615 B) the two together are 16,657 B: the dialog has a page and the alert dialog another (`alert`).
const overlaysChildren = (alert: boolean) => [
  {
    kind: 'column',
    id: 'overlays',
    style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16, align: 'start' } },
    children: [alert ? { block: 'shadcn.alert-dialog', id: 'adlg2' } : { block: 'shadcn.dialog', id: 'dlg2' }],
  },
]
// the pagination on a page of its own too: its default look is 7,411 B of css (a button's style on each number, and on the two buttons of Previous and Next each), which, at 6,225 B, took the navigation page over the ceiling (16,213 B); two looks side by side
const pagesChildren = () => [
  { kind: 'row', id: 'pages', style: { base: { ...wide, gap: 16, wrap: true, align: 'start' } }, children: [{ block: 'shadcn.pagination', id: 'pgn1' }, { block: 'shadcn.pagination', id: 'pgn2', look: 'numbers' }] },
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

// the form controls on a page of their own: the kit page has no room for them under core's 16,000 byte css ceiling. culm check reads their contrast and tap targets there.
// the contact form: three fields and a submit, each with the input's full control style, which is 1,400 bytes more than the kit's own fields were; the default kit page cannot hold it under the ceiling
const contactColumn = () => ({ kind: 'column', id: 'forms', style: { base: { ...wide, gap: 16 } }, children: [{ block: 'shadcn.form', id: 'contact1', look: 'contact' }] })
const controlsChildren = () => [
  contactColumn(),
  // two labels side by side: the rule all-stacked wants one row, and a label's contrast is measured
  {
    kind: 'row',
    id: 'labels',
    style: { base: { ...wide, gap: 16, wrap: true, align: 'start' } },
    children: [
      { block: 'shadcn.label', id: 'lab1', text: 'Your details' },
      { block: 'shadcn.label', id: 'lab2', text: 'Optional' },
    ],
  },
  // the Field parts (shadcn.field-layout, field-text, field-separator): a set, an errors list, the horizontal and responsive Field with their button
  {
    kind: 'column',
    id: 'parts',
    style: { base: { ...wide, gap: 28 } },
    children: [
      { block: 'shadcn.field-layout', id: 'fset1', look: 'set' },
      { block: 'shadcn.field-separator', id: 'fsep1', look: 'with-content' },
      { block: 'shadcn.field-layout', id: 'ferr1', look: 'errors' },
      { block: 'shadcn.field-layout', id: 'fhor1', look: 'horizontal' },
      { block: 'shadcn.field-layout', id: 'fres1', look: 'responsive' },
      { block: 'shadcn.form', id: 'err1', look: 'with-error' },
    ],
  },
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

// the controls' other half: the plain form of every text control. Split from the page above when the controls took a transition (task M2): the two together are 16,893 B, 893 over core's ceiling (split, not trimmed).
const fieldsChildren = () => [
  {
    kind: 'column',
    id: 'fields',
    style: { base: { ...wide, gap: 16 } },
    children: [
      {
        kind: 'form',
        id: 'form2',
        props: { formId: 'extra' },
        style: { base: { gap: 12 } },
        children: [
          { block: 'shadcn.input', id: 'fld1', label: 'Your name' },
          // the text controls keep their own names (name), which they may share; a chosen Posts as name must be unique in the form, so only the select takes one (email), leaving subject free
          { block: 'shadcn.input', id: 'num1', type: 'number', label: 'Guests' },
          { block: 'shadcn.input', id: 'date1', type: 'date', label: 'Arrival' },
          { block: 'shadcn.input-group', id: 'grp1', look: 'end' },
          { block: 'shadcn.native-select', id: 'sel1', label: 'Topic', posts: 'email' },
          { block: 'shadcn.textarea', id: 'msg1', label: 'Message' },
          { block: 'shadcn.button', id: 'send2', label: 'Send' },
        ],
      },
    ],
  },
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

// the tick controls on a page of their own since they are drawn (W2 t1): with the text controls they are 17,281 B, over core's ceiling (split, not trimmed)
const ticksChildren = () => [
  {
    // side by side with a label: the rule all-stacked wants one row
    kind: 'row',
    id: 'ticks',
    style: { base: { ...wide, gap: 16, wrap: true, align: 'start' } },
    children: [
      { block: 'shadcn.label', id: 'lab3', text: 'Your choices' },
      {
        // a tick box, a radio group and a switch each need a posted name no other control in their form uses, and a form has four: this form holds one of each
        kind: 'form',
        id: 'form3',
        props: { formId: 'choices' },
        style: { base: { gap: 12 } },
        children: [
          { block: 'shadcn.radio-group', id: 'rad1', label: 'Plan', posts: 'name' },
          { block: 'shadcn.checkbox', id: 'agree1', label: 'I agree to be contacted', posts: 'email' },
          { block: 'shadcn.switch', id: 'sw1', label: 'Airplane mode' },
        ],
      },
    ],
  },
  { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
]

/** A folder site (`culm init`) with the kit as its only plug-in and one page holding a button and a card. With `controls` the page holds the form controls instead (`controlsChildren`), with `'fields'` the text controls (`fieldsChildren`), with `'ticks'` the tick controls (`ticksChildren`). With `overlays` the page holds the dialog, with `'alert'` the alert dialog (`overlaysChildren`). With `pagination` the page holds the pagination (`pagesChildren`). With `navigation` the page holds the navigation blocks instead (`navChildren`: the button groups and the breadcrumb). With `display` the page holds the display blocks instead (`displayChildren`): every variant of badge and alert, so `culm check` reads each fill and its text; the kit page has no room for them under core's 16,000 byte css ceiling. With `full` the page holds the heaviest two cards (with-card-action and with-action), the small button and the contact form too: that page is over core's 16,000 byte css ceiling (weight.spec.ts), so a project built on it does not build. Remove it with `rm(dir, { recursive: true, force: true })`. */
export async function kitSite(plugins: string[] = ['@culmjs/ui-shadcn'], full = false, display = false, controls: boolean | 'fields' | 'ticks' = false, navigation = false, pagination = false, overlays: boolean | 'alert' = false): Promise<string> {
  buildKit()
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-site-'))
  try {
    execFileSync('node', [CULM, 'init', join(dir, 'site')], { stdio: 'pipe' })
    const site = join(dir, 'site')
    await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins, out: 'dist' }))
    await mkdir(join(site, 'node_modules/@culmjs'), { recursive: true })
    await symlink(REPO, join(site, 'node_modules/@culmjs/ui-shadcn'))
    if (plugins.length)
      await writeFile(
        join(site, 'pages/home.json'),
        JSON.stringify({
          id: 'home',
          title: 'Home',
          slug: '/',
          on: true,
          inMenu: true,
          inFooter: false,
          icon: '',
          root: {
            id: 'homeroot',
            kind: 'column',
            name: 'Page',
            style: { base: { padding: [40, 16, 40, 16], align: 'center', gap: 16 } },
            children: overlays ? overlaysChildren(overlays === 'alert') : display ? displayChildren() : controls === 'fields' ? fieldsChildren() : controls === 'ticks' ? ticksChildren() : controls ? controlsChildren() : navigation ? navChildren() : pagination ? pagesChildren() : [
              // sticky holds only inside its parent, so the reading bar sits first in the page column, over the site header
              { block: 'shadcn.progress', id: 'prog2', look: 'reading' },
              // the shapes `culm init` writes: sections in a centred inner column, so the blocks sit in a row below a hero
              {
                kind: 'column',
                id: 'hero',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ kind: 'text', id: 'heading', props: { level: 'h1', textStyle: 'h1', runs: [{ text: 'Kit' }] } }],
              },
              {
                kind: 'row',
                id: 'blocks',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16, wrap: true, align: 'start' } },
                children: [
                  { block: 'shadcn.button', id: 'btn1', label: 'Get started' },
                  // one card and no small button by default: the page holds core's 16,000 bytes of css, and the card's palette colours and shadow weigh more than a look token did
                  ...(full ? [{ block: 'shadcn.card', id: 'cardhead', look: 'with-card-action', title: 'Plan', description: 'A card with a CardAction' }] : []),
                  { block: 'shadcn.card', id: 'cardact', look: 'with-action', title: 'Hello', description: 'A card on look tokens', actionLabel: 'See plans' },
                ],
              },
              // a badge and an alert: their fill and text are read by culm check. Every variant is on the display page (`display`)
              {
                kind: 'row',
                id: 'badges',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 8, wrap: true, align: 'start' } },
                children: [{ block: 'shadcn.badge', id: 'bdg1', label: 'Default' }],
              },
              {
                kind: 'column',
                id: 'alerts',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'shadcn.alert', id: 'alt2', variant: 'destructive', title: 'Careful', description: 'This is a destructive notice.' }],
              },
              // an accordion: its summaries and answers are text on the page, its rows have a line border
              {
                kind: 'column',
                id: 'faqs',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'shadcn.accordion', id: 'acc1', look: 'faq' }],
              },
              // a table, then the same look 8 cells wide with long words: it must scroll inside its column and not push the page sideways
              {
                kind: 'column',
                id: 'tables',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'shadcn.table', id: 'tbl1' }, wideTable()],
              },
              // a static bar with its label and "70%", then the reading bar that follows page scroll (the page loads the tools script for it)
              {
                kind: 'column',
                id: 'bars',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'shadcn.progress', id: 'prog1' }],
              },
              ...(full ? [contactColumn()] : []),
              // alone in a column: a button that stretches or is short on a phone is found here
              {
                kind: 'column',
                id: 'stack',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [
                  { block: 'shadcn.button', id: 'btn2', label: 'Column button' },
                  ...(full ? [{ block: 'shadcn.button', id: 'btn3', label: 'Small button', size: 'sm' }] : []),
                  // the dialog is on the kit page of the `full` variant only (over the ceiling anyway) and on the overlays page: with its overlay and its three buttons it took the default kit page to 16,418 B
                  ...(full ? [{ block: 'shadcn.dialog', id: 'dlg2' }] : []),
                ],
              },
              // the brand colour below the hero: the old dialog's trigger was a brand button, the kit's own blocks no longer use it (culm check's no-accent rule)
              { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
              // a tall empty tail, so the page scrolls well past the reading bar
              { kind: 'column', id: 'tail', style: { base: { width: 'fill', height: { n: 2000, unit: 'px' } } } },
            ],
          },
        }),
      )
    return site
  } catch (e) {
    await rm(dir, { recursive: true, force: true })
    throw e
  }
}

export const removeSite = (site: string) => rm(dirname(site), { recursive: true, force: true })

/**
 * Every composition of every shadcn.* block, as the short form `{block}` inserts it (so each root carries its `origin`).
 * A composition is a look with its settings: every look at its defaults; each option of each select, and each switch on, alone; the link settings set together; then every shown part (`show`) and link (`link`) on together,
 * and in that arrangement each other option of each select again (so a card with its trigger shown is also drawn at every size). Number and text settings keep their defaults.
 * Ids are `x1`, `x2`, ...; a block's parts are `x1.<part>`.
 */
export function everyComposition(plugin = ui): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  let n = 0
  const add = (block: string, look: string, extra: Record<string, unknown> = {}) => {
    // the pie's list offers six rows and its demo has five: the sixth is refused in words (review C4), so no composition writes it
    if (block === 'shadcn.chart-pie-interactive' && extra.active === 'row6') return
    out.push({ block, id: `x${++n}`, look, ...extra })
  }
  for (const b of plugin.blocks ?? []) {
    const settings = (b as { settings?: { key: string; type: string; options?: { value: string }[] }[] }).settings ?? []
    const selects = settings.filter((s) => s.type === 'select')
    const links = settings.filter((s) => s.type === 'link')
    const shown = Object.fromEntries(selects.flatMap((s) => (s.options ?? []).filter((o) => o.value === 'show' || o.value === 'link').map((o) => [s.key, o.value])))
    const linked = Object.fromEntries(links.map((s) => [s.key, { page: '/' }]))
    for (const l of b.looks) {
      add(b.id, l.id)
      for (const s of selects) for (const o of s.options ?? []) if (o.value !== '') add(b.id, l.id, { [s.key]: o.value })
      for (const s of settings) if (s.type === 'switch') add(b.id, l.id, { [s.key]: true })
      if (links.length) add(b.id, l.id, linked)
      if (Object.keys(shown).length) {
        add(b.id, l.id, { ...shown, ...linked })
        for (const s of selects) if (!(s.key in shown)) for (const o of s.options ?? []) if (o.value !== '') add(b.id, l.id, { ...shown, ...linked, [s.key]: o.value })
      }
    }
  }
  return out
}

/** `everyComposition()` cut into pages of at most 1,900 elements and one of the kit's modules (core's ceiling is 2,000, and the page's own row and divider take some), each composition counted by compiling it alone. A block that draws a field without its own form goes in a form of its own. */
export function compositionPages(plugin = ui): Record<string, unknown>[][] {
  const registry = createRegistry()
  registry.use(plugin)
  const elements = (children: Node[]) => {
    const site = emptySite('Ada', LOOK)
    site.pages[0].root.children = children
    const page = compilePage(site, 'home', { registry })
    if (!page.ok) throw new Error(JSON.stringify(page.problems))
    return page.stats
  }
  const base = elements([]).elements
  const pages: Record<string, unknown>[][] = [[]]
  let used = 0
  // one module of the kit, or core's tool script, to a page: two of these, with core's runtime, can pass core's `appScripts` ceiling (12,073 B; a site raises it in culm.json, these pages keep the default)
  let held: string | undefined
  // the charts last: what is drawn on a page depends on where its cell falls (the kit tooltip's off-screen finding is one), so a chart's size must not move the other blocks' pages
  // a chart a settings function redrew (another footer arrow, another month of the pie) is not "as inserted" to core, so no allow covers it (gap chart-edited-allows, chart-gaps.spec); the gallery still draws it
  const redrawn = (c: Record<string, unknown>) => String(c.block).startsWith('shadcn.chart-') && (c.trend === 'down' || c.trend === 'none' || (c.block === 'shadcn.chart-pie-interactive' && /^row[2-6]$/.test(String(c.active))))
  // the Select's settings functions write its tree the same way (gap select-edited-allows): every one of them builds the block again
  // a calendar a setting redrew is not "as inserted" either (gap calendar-edited-allows): its looks alone are checked
  const edited = (c: Record<string, unknown>) => ['shadcn.select', 'shadcn.calendar'].includes(c.block as string) && Object.keys(c).some((k) => !['block', 'id', 'look'].includes(k))
  // the Shimmer's too (gap shimmer-edited-allows): only the once look's Replay has an allow to lose
  const replayed = (c: Record<string, unknown>) => c.block === 'shadcn.shimmer' && c.look === 'once' && Object.keys(c).some((k) => !['block', 'id', 'look'].includes(k))
  const every = everyComposition(plugin).filter((c) => !redrawn(c) && !edited(c) && !replayed(c))
  const isChart = (c: Record<string, unknown>) => String(c.block).startsWith('shadcn.chart-')
  for (const c of [...every.filter((x) => !isChart(x)), ...every.filter(isChart)]) {
    const r = insertBlock(registry, c.block as string, c.look as string, c.id as string)
    if (!r.ok) throw new Error(JSON.stringify(r.problems))
    // the composition's settings count too: an Icon setting adds an svg, a shown part adds its nodes (counting the plain look undercounted by up to 600 elements)
    for (const [key, value] of Object.entries(c)) {
      if (key === 'block' || key === 'id' || key === 'look') continue
      const s = applySetting(registry, r.root, key, value as never)
      if (!s.ok) throw new Error(`${c.block} ${key}: ${JSON.stringify(s.problems)}`)
      r.root = s.root
    }
    const kinds = new Set<string>()
    let island: string | undefined
    walk(r.root, (n) => {
      kinds.add(n.kind)
      if (n.kind === 'island') island = String((n.props as { island: string }).island)
    })
    const needsForm = kinds.has('field') && !kinds.has('form')
    const form = (child: unknown) => ({ kind: 'form', id: `fm${c.id}`, name: 'Form', slot: {}, props: { formId: `f${c.id}` }, children: [child] })
    const entry = needsForm ? form(c) : c
    const stats = elements([(needsForm ? form(r.root) : r.root) as Node])
    const size = stats.elements - base
    if ((stats.scriptBytes as { tools?: number }).tools) island ??= 'tools'
    if (used + size > 1900 || (island && held && island !== held)) (pages.push([]), (used = 0), (held = undefined))
    held ??= island
    pages[pages.length - 1].push(entry)
    used += size
  }
  // a page of one block has nothing side by side, which `culm check` says of the page (all-stacked), not of the block
  for (const p of pages) if (p.length === 1) p.push({ block: 'shadcn.badge', id: 'beside1' }, { block: 'shadcn.badge', id: 'beside2' })
  return pages
}

/** A folder site with the kit whose one page holds the given blocks (short forms) in a wrapping row, under a brand divider; `limits.css: false` lifts core's 16,000 byte css ceiling (a site's own to move), which no page of every composition fits. */
export async function blocksSite(blocks: Record<string, unknown>[], limits: object = { css: false }, plugin = '@culmjs/ui-shadcn'): Promise<string> {
  buildKit()
  const dir = await mkdtemp(join(tmpdir(), 'culm-ui-site-'))
  try {
    execFileSync('node', [CULM, 'init', join(dir, 'site')], { stdio: 'pipe' })
    const site = join(dir, 'site')
    await writeFile(join(site, 'culm.json'), JSON.stringify({ plugins: [plugin], out: 'dist', limits }))
    await mkdir(join(site, 'node_modules/@culmjs'), { recursive: true })
    await symlink(REPO, join(site, 'node_modules/@culmjs/ui-shadcn'))
    await writeFile(
      join(site, 'pages/home.json'),
      JSON.stringify({
        id: 'home',
        title: 'Home',
        slug: '/',
        on: true,
        inMenu: true,
        inFooter: false,
        icon: '',
        root: {
          id: 'homeroot',
          kind: 'column',
          name: 'Page',
          style: { base: { padding: [40, 16, 40, 16], align: 'center', gap: 16 } },
          children: [
            { kind: 'row', id: 'blocks', style: { base: { ...wide, gap: 16, wrap: true, align: 'start' } }, children: blocks },
            { kind: 'divider', id: 'accent', style: { base: { border: { width: 2, color: 'brand' } } } },
          ],
        },
      }, null, 1),
    )
    return site
  } catch (e) {
    await rm(dir, { recursive: true, force: true })
    throw e
  }
}
