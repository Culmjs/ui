import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Look, Node } from '@culmjs/core'
import { table } from '../src/blocks/table.ts'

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

/** The table look widened to 8 cells a row of long words, as a plain tree: a shortform `{block}` entry cannot take extra children. Its ids start with `w`; the clone keeps the table's phone-only nowrap, so it scrolls on a phone and wraps between words above it. */
export function wideTable(): Node {
  const root = structuredClone(table.looks[0].tree)
  const tbl = root.children![0]
  tbl.children!.forEach((row, r) => {
    const first = row.children![0]
    for (let c = 3; c < 8; c++) row.children!.push(structuredClone(first))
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
function buildKit() {
  if (built || process.env.UI_KIT_BUILT) return
  execFileSync('npm', ['run', 'prepack'], { cwd: REPO, stdio: 'pipe' })
  built = true
}

/** A folder site (`culm init`) with the kit as its only plug-in and one page holding a button and a card. Remove it with `rm(dir, { recursive: true, force: true })`. */
export async function kitSite(plugins: string[] = ['@culmjs/ui-shadcn']): Promise<string> {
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
            children: [
              // sticky holds only inside its parent, so the reading bar sits first in the page column, over the site header
              { block: 'ui.progress', id: 'prog2', look: 'reading' },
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
                  { block: 'ui.button', id: 'btn1', label: 'Get started' },
                  { block: 'ui.card', id: 'card1', title: 'Hello', description: 'A card on look tokens' },
                  { block: 'ui.card', id: 'cardact', look: 'with-action', title: 'Upgrade', actionLabel: 'See plans' },
                  { block: 'ui.button-group', id: 'btng1', label1: 'Day', label2: 'Week', label3: 'Month' },
                ],
              },
              // a badge of each variant, then an alert of each: the contrast of a fill and its text is read by culm check
              {
                kind: 'row',
                id: 'badges',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 8, wrap: true, align: 'start' } },
                children: [
                  { block: 'ui.badge', id: 'bdg1', label: 'Soft' },
                  { block: 'ui.badge', id: 'bdg2', label: 'Outline', variant: 'outline' },
                  { block: 'ui.badge', id: 'bdg3', label: 'Danger', variant: 'danger' },
                ],
              },
              {
                kind: 'column',
                id: 'alerts',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [
                  { block: 'ui.alert', id: 'alt1', title: 'Heads up', body: 'This is an info notice.' },
                  { block: 'ui.alert', id: 'alt2', variant: 'danger', title: 'Careful', body: 'This is a danger notice.' },
                ],
              },
              // a single stat, then a grid of three: the label and delta are muted text on the page
              {
                kind: 'column',
                id: 'stats',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [
                  { block: 'ui.stat', id: 'stat1', label: 'Single label', value: '1,024', delta: '\u2191 4% this week' },
                  { block: 'ui.stat', id: 'stat2', look: 'grid' },
                ],
              },
              // an accordion: its summaries and answers are text on the page, its rows have a line border
              {
                kind: 'column',
                id: 'faqs',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'ui.accordion', id: 'acc1', look: 'faq' }],
              },
              // a table, then the same look 8 cells wide with long words: it must scroll inside its column and not push the page sideways
              {
                kind: 'column',
                id: 'tables',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'ui.table', id: 'tbl1' }, wideTable()],
              },
              // a static bar with its label and "70%", then the reading bar that follows page scroll (the page loads the tools script for it)
              {
                kind: 'column',
                id: 'bars',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'ui.progress', id: 'prog1' }],
              },
              {
                kind: 'column',
                id: 'forms',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [{ block: 'ui.form', id: 'contact1', look: 'contact' }],
              },
              {
                kind: 'column',
                id: 'fields',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [
                  {
                    kind: 'form',
                    id: 'form2',
                    props: { formId: 'extra' },
                    style: { base: { gap: 12 } },
                    children: [
                      { block: 'ui.field', id: 'fld1', look: 'text', label: 'Your name' },
                      // a block cannot take children, so the tick box goes in this plain form; it posts as subject, which fld1 (name) leaves free
                      // a number and a date post as name and email: the tick box below posts as subject, so no other field may
                      { block: 'ui.field', id: 'num1', look: 'number', label: 'Guests', posts: 'name' },
                      { block: 'ui.field', id: 'date1', look: 'date', label: 'Arrival', posts: 'email' },
                      { block: 'ui.checkbox', id: 'agree1', label: 'I agree to be contacted' },
                      { block: 'ui.button', id: 'send2', label: 'Send' },
                    ],
                  },
                ],
              },
              // alone in a column: a button that stretches or is short on a phone is found here
              {
                kind: 'column',
                id: 'stack',
                style: { base: { width: 'fill', maxWidth: { n: 1100, unit: 'px' }, gap: 16 } },
                children: [
                  { block: 'ui.button', id: 'btn2', label: 'Column button' },
                  { block: 'ui.button', id: 'btn3', label: 'Small button', size: 'sm' },
                  { block: 'ui.dialog', id: 'dlg2' },
                ],
              },
              // a tall empty tail, so the page scrolls well past the reading bar
              { kind: 'column', id: 'tail', style: { base: { width: 'fill', height: { n: 1200, unit: 'px' } } } },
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
