import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRegistry } from '@culmjs/core'
import { createSurface } from '@culmjs/surface'
import ui from '../src/index.ts'
import { CULM, kitSite, LOOK, removeSite } from '../__tests__/fixture.ts'
import { openPage, type Page } from '@culmjs/ui-base'

test('folder site: culm check measures the page with the button and the card and finds nothing but the plug-in\'s allowed 36 px buttons', async () => {
  const site = await kitSite()
  try {
    // the tools' own path: the CLI binary, which opens Chrome (CULM_CHROME, or the system Chrome) over its DevTools pipe
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    console.log(`SPIKE culm check: exit ${r.status}; stdout ${JSON.stringify(r.stdout)}; stderr ${JSON.stringify(r.stderr)}`)
    assert.equal(r.status, 0, r.stdout + r.stderr)
    // every finding is a tap-target the plug-in allows (a shadcn button is 36 px tall): none is unallowed
    assert.match(r.stdout, /: (\d+) findings \((\1) allowed\), 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})

// The display blocks (every badge and alert variant) are on a page of their own: the kit page has no room for them under core's 16,000 byte css ceiling.
// culm check reads each fill and its text there: the contrast of destructive text on the card, and of the description at destructive/90, finds nothing.
// The six badges as an <a> are 22 px tall (shadcn's own size). A tap-target allow cannot cover a target under 24 px (core's floor), so check reports them: the one finding, six times.
test('folder site: culm check on the display page finds only the 22 px badge links (gap tap-floor)', async () => {
  const site = await kitSite(undefined, false, true)
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    console.log(`SPIKE culm check (display): exit ${r.status}; stdout ${JSON.stringify(r.stdout)}`)
    // the findings are on stderr, the count on stdout
    const findings = r.stderr.split('\n').filter((l) => l.startsWith('pages/'))
    assert.equal(findings.length, 6, r.stdout + r.stderr)
    for (const f of findings) assert.match(f, /tap-target Button "Badge link" is \d+ x 22 px on phone/)
    assert.match(r.stdout, /: 6 findings, 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
// The form controls are on two pages of their own. This one holds the contact form, the labels, the Field parts (field-layout, field-separator) and the form with an error. culm check reads their contrast and tap targets and finds only buttons the kit allows by name: the two forms' Submit (66 x 36 on a phone) and the Field layouts' two Action buttons.
test('folder site: culm check on the controls page finds nothing but the allowed Submit and Action buttons (36 px)', async () => {
  const site = await kitSite(undefined, false, false, true)
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /: (\d+) findings \((\1) allowed\), 0 not measured\.|: 0 findings, 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
// The controls' other half, a page of its own since the controls took a transition (the two halves together are over core's css ceiling): the inputs (rest, number, date), the textarea, the select, and the input group of a plain form; the tick box, the radio group and the switch are on a third (they are drawn since W2 t1). culm check finds only the input group's Action button (62 x 24 on a phone), which the kit allows by name.
test('folder site: culm check on the fields page finds nothing but the allowed input-group action (24 px)', async () => {
  const site = await kitSite(undefined, false, false, 'fields')
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /: (\d+) findings \((\1) allowed\), 0 not measured\.|: 0 findings, 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
test('folder site: culm check on the ticks page finds nothing: the radio group, the tick box and the switch', async () => {
  const site = await kitSite(undefined, false, false, 'ticks')
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /: (\d+) findings \((\1) allowed\), 0 not measured\.|: 0 findings, 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
// The navigation blocks are on a page of their own too: the button group and the breadcrumb. culm check reads their contrast and tap targets: the group's 36 px buttons are allowed by name,
// and the breadcrumb's two links are 20 px tall (text-sm over 20, shadcn's own size), under the 24 px floor of an allow, so check reports them (gap tap-floor).
test('folder site: culm check on the navigation page finds only the allowed 36 px group buttons and the 20 px breadcrumb links (gap tap-floor)', async () => {
  const site = await kitSite(undefined, false, false, false, true)
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    const findings = r.stderr.split('\n').filter((l) => l.startsWith('pages/') && !l.includes('(allowed by'))
    assert.equal(findings.length, 2, r.stdout + r.stderr)
    for (const f of findings) assert.match(f, /tap-target Button "Link" is \d+ x 20 px on phone/)
    assert.match(r.stdout, /: (\d+) findings \((\d+) allowed\), 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
// The pagination is on a page of its own: the number buttons are 36 px (allowed by name) and the cover links of Previous and Next are as large as their 36 px row.
test('folder site: culm check on the pagination page finds nothing but the allowed 36 px buttons', async () => {
  const site = await kitSite(undefined, false, false, false, false, true)
  try {
    const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /: (\d+) findings \((\1) allowed\), 0 not measured\./)
  } finally {
    await removeSite(site)
  }
})
// The overlays are on pages of their own, one each (their css together is over the ceiling): the dialog is closed, and culm check measures what is drawn, so it reads the one trigger (the outline button, 36 px, allowed by name) and not the closed dialog's buttons.
// The 16 px close X is under the 24 px floor of an allow, so check would report it if it were drawn (gap tap-floor); the page is measured closed, which is how a visitor first sees it.
for (const [overlays, trigger] of [[true, /Button "Trigger" is 115 x 36 px on phone/], ['alert', /Button "Trigger" is 116 x 36 px on phone/]] as const)
  test(`folder site: culm check on the ${overlays === true ? 'dialog' : 'alert dialog'} page measures the closed dialog's trigger only, allowed (the close X is not drawn)`, async () => {
    const site = await kitSite(undefined, false, false, false, false, false, overlays)
    try {
      const r = spawnSync('node', [CULM, 'check'], { cwd: site, encoding: 'utf8', timeout: 120_000 })
      assert.equal(r.status, 0, r.stdout + r.stderr)
      assert.match(r.stdout, /: 1 findings? \(1 allowed\), 0 not measured\./)
      assert.match(r.stderr, trigger)
    } finally {
      await removeSite(site)
    }
  })
test.todo('gap tap-floor: the badge as an <a> is 22 px tall, under the 24 px floor of a tap-target allow, so culm check reports it')

let dir: string
let page: Page
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'culm-ui-mount-'))
  await writeFile(join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><body style="margin:0"><div id="host"></div>')
  page = await openPage(pathToFileURL(join(dir, 'index.html')).href, 800, 600)
})
after(async () => {
  await page?.close()
  await rm(dir, { recursive: true, force: true })
})

test('surface mount: the card and the button are drawn in Chrome, with the palette colours in light and dark', async () => {
  const registry = createRegistry()
  registry.use(ui)
  const made = createSurface({ registry, profile: { kinds: ['column', 'row', 'text', 'button', 'shape'], blocks: ['shadcn.button', 'shadcn.card', 'shadcn.spinner'], layout: 'desktop', elements: 40, depth: 8 }, look: LOOK })
  assert.ok(made.ok)
  const home = { page: 'home' }
  const r = made.surface.apply([
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 0, block: 'shadcn.card', look: 'plain', id: 'c1' },
    { op: 'setBlockSetting', tree: home, id: 'c1', key: 'title', value: 'Plan' },
    { op: 'insertBlock', tree: home, parent: 'c1.content', index: 1, block: 'shadcn.button', look: 'default', id: 'b1' },
    { op: 'setBlockSetting', tree: home, id: 'b1', key: 'label', value: 'Choose' },
    // the still spinner is surface-safe; the turning one is refused (surface.motion)
    { op: 'insertBlock', tree: home, parent: 'homeroot', index: 1, block: 'shadcn.spinner', look: 'still', id: 'sp1' },
  ] as never[])
  assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))

  const mount = await readFile(fileURLToPath(import.meta.resolve('@culmjs/surface/mount')), 'utf8')
  const drawn = await page.eval<boolean>(`(async () => {
    const { mountSurface } = await import(URL.createObjectURL(new Blob([${JSON.stringify(mount)}], { type: 'text/javascript' })))
    window.view = mountSurface(document.getElementById('host'), { onAction() {} })
    return window.view.patch(${JSON.stringify(made.surface.snapshot())})
  })()`)
  assert.equal(drawn, true)

  // the button's transition-all (150 ms) fades its fill after a scheme change: wait for every transition under the document and the host's shadow root to finish before a read (not the animations that never finish: core's motion runtime loops a spinner or a skeleton forever)
  const settled = () => page.eval(`(async () => { const roots = [document, document.getElementById('host').shadowRoot]; await Promise.all(roots.flatMap((r) => r.getAnimations({ subtree: true })).filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => 0))); return true })()`)
  // an infinite animation in the document and in the shadow root: the wait must not hang on it
  await page.eval(`(() => { for (const r of [document.body, document.getElementById('host').shadowRoot.firstElementChild]) r.animate([{ outlineColor: 'red' }, { outlineColor: 'blue' }], { duration: 1000, iterations: Infinity }); return true })()`)
  const read = async () => {
    await settled()
    return page.eval<Record<string, string>>(`(() => {
      const root = document.getElementById('host').shadowRoot
      const q = (id) => root.querySelector('[data-id="' + id + '"]')
      const s = (id, p) => getComputedStyle(q(id))[p]
      return { title: q('c1.title').textContent, button: q('b1').textContent,
        cardBg: s('c1', 'backgroundColor'), cardInk: s('c1', 'color'), cardRadius: s('c1', 'borderTopLeftRadius'), cardBorder: s('c1', 'borderTopWidth'),
        titleSize: s('c1.title', 'fontSize'), mutedInk: s('c1.description', 'color'), buttonBg: s('b1', 'backgroundColor'), buttonInk: s('b1', 'color') }
    })()`)
  }
  // the look is dark: 'auto', so the page follows the machine; fix the scheme before each read
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  const light = await read()
  console.log(`SPIKE mount light: ${JSON.stringify(light)}`)
  assert.equal(light.title, 'Plan')
  assert.equal(light.button, 'Choose')
  assert.equal(light.cardBg, 'rgb(255, 255, 255)') // shadcn-card: the palette's own value, this look sets none
  assert.equal(light.cardInk, 'rgb(10, 10, 10)') // shadcn-card-foreground
  assert.equal(light.cardRadius, '14px') // rounded-xl
  assert.equal(light.buttonBg, 'rgb(23, 23, 23)') // shadcn-primary: the palette's own value, this look sets none

  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  const dark = await read()
  console.log(`SPIKE mount dark: ${JSON.stringify(dark)}`)
  assert.equal(dark.cardBg, 'rgb(23, 23, 23)') // shadcn-card dark, #171717
  assert.equal(dark.cardInk, 'rgb(250, 250, 250)')
})
