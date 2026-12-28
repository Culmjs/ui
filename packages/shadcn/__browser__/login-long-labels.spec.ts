// A site's own long labels: in the ten login and signup screens no words lie over other words or leave the form, on a centred site and a bare one, at 1280 and 390 px.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk, type Node } from '@culmjs/core'
import { openPage } from '@culmjs/ui-base'
import { makePlugin } from '../src/index.ts'

const LONG: Record<string, string> = {
  emailLabel: 'Work email address or username of your company account',
  passwordLabel: 'Password or passphrase for your account',
  forgotLabel: 'Forgot your password or username?',
  nameLabel: 'Full legal name as it appears on your passport or identity card',
  confirmLabel: 'Type the same password or passphrase again to confirm it',
}

// the honeypot stands far off the page
const CHECK = `(() => {
  const form = document.querySelector('form').getBoundingClientRect()
  const words = []
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement
    if (!n.nodeValue.trim() || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const g = document.createRange(); g.selectNodeContents(n)
    for (const r of g.getClientRects()) if (r.width > 2 && r.left > -1000) words.push({ n, in: p.closest('form'), s: n.nodeValue.trim().slice(0, 20), r })
  }
  const bad = words.filter((x) => x.in && (x.r.right > form.right + 1 || x.r.left < form.left - 1)).map((x) => 'leaves the form: ' + x.s)
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const a = words[i], b = words[j]
    if (a.n !== b.n && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 4) bad.push('lies over: ' + a.s + ' / ' + b.s)
  }
  if (document.documentElement.scrollWidth > innerWidth) bad.push('the page scrolls sideways')
  return bad
})()`

const blocks = ['login', 'signup'].flatMap((k) => [1, 2, 3, 4, 5].map((n) => `shadcn.${k}-0${n}`))

/** `plant` puts the label's `minWidth: 'fit'` back, the fault this is for. */
async function faults(style: 'new-york' | 'nova' | 'rhea', only: string[], plant = false): Promise<string[]> {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const out: string[] = []
  const page = await openPage('about:blank', 1280, 900)
  try {
    for (const id of only) {
      const r = insertBlock(registry, id, 'default', 'b1')
      assert.ok(r.ok)
      let root: Node = r.root
      const settings = plugin.blocks!.find((b) => b.id === id)!.settings!.filter((s) => LONG[s.key])
      assert.ok(settings.length, id)
      for (const s of settings) {
        const applied = applySetting(registry, root, s.key, LONG[s.key])
        assert.ok(applied.ok, `${id} ${s.key}`)
        root = applied.root
      }
      if (plant) walk(root, (n) => { if (n.id.endsWith('passwordlabel')) (n.style!.base as { minWidth?: string }).minWidth = 'fit' })
      for (const centre of [true, false]) {
        const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
        site.centreMaxWidth = centre
        site.pages[0].root.children = [root]
        const compiled = compilePage(site, 'home', { registry })
        assert.ok(compiled.ok, compiled.ok ? '' : JSON.stringify(compiled.problems))
        for (const width of [1280, 390]) {
          await page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
          await page.send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(compiled.html).toString('base64')}` })
          for (let t = 0; t < 200 && !(await page.eval<boolean>(`location.protocol === 'data:' && document.readyState === 'complete'`).catch(() => false)); t++) await new Promise((q) => setTimeout(q, 25))
          await page.eval('document.fonts.ready.then(() => true)')
          out.push(...(await page.eval<string[]>(CHECK)).map((b) => `${id} ${centre ? 'centred' : 'bare'} ${width}: ${b}`))
          await page.send('Page.navigate', { url: 'about:blank' })
        }
      }
    }
  } finally {
    await page.close()
  }
  return out
}

for (const style of ['new-york', 'nova', 'rhea'] as const) {
  test(`${style}: long labels stay apart and inside the form in the ten login and signup screens`, { timeout: 300_000 }, async () => {
    assert.deepEqual(await faults(style, blocks), [])
  })
  test(`${style}: the check fails with the password label's minWidth back (plant)`, { timeout: 120_000 }, async () => {
    assert.ok((await faults(style, ['shadcn.login-02'], true)).length)
  })
}
