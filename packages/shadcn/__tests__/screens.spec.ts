import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock, walk } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { CONNECT, SCREEN_KITS } from '../src/blocks/screens.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'

// The screens (login-01 to signup-05): the form is a real one, nothing it holds is posted as inserted, and what a Culm form does with a password is pinned (README, Notes).
const NAMES = Object.keys(SCREEN_KITS)
const insert = (style: StyleName, name: string, set: [string, unknown][] = []) => {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const r = insertBlock(registry, `shadcn.${name}`, 'default', 'x1')
  assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.problems))
  let root: Node = r.root
  for (const [k, v] of set) {
    const s = applySetting(registry, root, k, v as never)
    assert.ok(s.ok, `${name} ${k}: ${s.ok ? '' : JSON.stringify(s.problems)}`)
    root = s.root
  }
  return { registry, plugin, root }
}
const page = (style: StyleName, name: string, set: [string, unknown][] = [], links?: { form: () => string }, edit?: (root: Node) => void) => {
  const { registry, plugin, root } = insert(style, name, set)
  edit?.(root)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.children = [root]
  const c = compilePage(site, 'home', { registry, ...(links ? { links: { page: (s: string) => s, file: () => undefined, ...links } } : {}) })
  assert.ok(c.ok, `${name}: ${c.ok ? '' : JSON.stringify(c.problems)}`)
  return c.html
}
const nodes = (root: Node): Node[] => {
  const out: Node[] = []
  walk(root, (n) => out.push(n))
  return out
}

for (const style of STYLES)
  for (const name of NAMES) {
    test(`${name} in ${style}: real fields (required, typed, keyed, hinted), no submit that submits, one h1, a guide of at most 500 characters`, () => {
      const { root, plugin } = insert(style, name)
      const all = nodes(root)
      const fields = all.filter((n) => n.kind === 'field')
      assert.ok(fields.length >= 1)
      for (const f of fields) {
        // the key is the name a live form's `send` reads the field by; `post` is refused in a live form
        assert.equal((f.props as { key?: string }).key, f.id.replace(/^x1\./, ''), `${f.id}: key`)
        assert.equal((f.props as { post?: string }).post, undefined, `${f.id}: no post`)
        assert.equal((f.props as { required?: boolean }).required, true, `${f.id}: required`)
      }
      assert.equal(all.filter((n) => n.kind === 'form').length, 1)
      const submit = all.find((n) => n.id === 'x1.submit')!
      assert.equal((submit.props as { type?: string }).type, 'button', 'the submit sends nothing as inserted')
      assert.equal(all.filter((n) => n.kind === 'text' && (n.props as { level?: string }).level === 'h1').length, 1, 'one h1')
      const guide = plugin.blocks!.find((b) => b.id === `shadcn.${name}`)!.guide!
      assert.ok(guide.length <= 500, `${guide.length} characters`)
      assert.ok(guide.includes('Sends nothing until connected') && guide.includes('never set links.passwords'))
      const html = page(style, name)
      assert.ok(!html.includes('type="submit"'), 'no submit button')
      assert.ok(!/<form[^>]* action=/.test(html), 'no action')
      assert.match(html, /<input[^>]*type="email"[^>]*autocomplete="email"|<input[^>]*autocomplete="email"[^>]*type="email"/)
    })
  }

test('the password hints: current-password on a login, and core writes the same on a sign-up (gap new-password: pinned)', () => {
  assert.match(page('new-york', 'login-01'), /type="password" autocomplete="current-password"/)
  // core writes current-password on every password field: a sign-up's two fields get the wrong hint. Core cannot write new-password: the README and the gap say so. If core does, this test fails and the gap goes.
  const html = page('new-york', 'signup-01')
  assert.equal([...html.matchAll(/type="password" autocomplete="current-password"/g)].length, 2)
  assert.ok(!html.includes('new-password'))
})

test('login-01: the password row is a label word and a link in a row, and a field named by aria-label', () => {
  const html = page('new-york', 'login-01')
  assert.match(html, /aria-label="Password"/)
  assert.match(html, /<span class="[^"]*">Password<\/span><a class="[^"]*" href="\/">Forgot your password\?<\/a>/)
})

test('the addresses, words and the image are settings', () => {
  const html = page('new-york', 'login-02', [['forgotLink', { url: 'https://example.com/reset' }], ['signupLink', { url: 'https://example.com/signup' }], ['submitLabel', 'Sign in'], ['githubLabel', 'Continue with GitHub'], ['githubLink', { url: 'https://example.com/github' }], ['passwordLabel', 'Mot de passe'], ['forgotLabel', 'Oublié ?'], ['signupPrompt', 'Pas de compte ?'], ['src', 'https://example.com/p.png'], ['alt', 'Une image']])
  assert.match(html, /href="https:\/\/example\.com\/reset">Oublié \?/)
  assert.match(html, /href="https:\/\/example\.com\/signup">Sign up/)
  assert.match(html, />Sign in<\/button>/)
  assert.match(html, /href="https:\/\/example\.com\/github"[^>]*>.*Continue with GitHub/)
  assert.match(html, />Mot de passe<\/span>/)
  assert.match(html, /aria-label="Mot de passe"/)
  assert.match(html, /Pas de compte \? <a/)
  assert.match(html, /src="https:\/\/example\.com\/p\.png"/)
  assert.match(html, /alt="Une image"/)
  const four = page('new-york', 'login-04', [['appleLabel', 'Apple en'], ['termsLink', { url: 'https://example.com/t' }], ['privacyLink', { url: 'https://example.com/p' }]])
  assert.match(four, /aria-label="Apple en"/)
  assert.match(four, /href="https:\/\/example\.com\/t">Terms of Service<\/a> and <a class="[^"]*" href="https:\/\/example\.com\/p">Privacy Policy/)
  const button = page('new-york', 'login-01', [['providerLink', { url: 'https://example.com/google' }]])
  assert.match(button, /<a class="[^"]*" href="https:\/\/example\.com\/google">Login with Google<\/a>/)
})

// The password question. Since core beta.10 a static form that holds a password does not compile when the host gives a form address (`links.form`), whatever its buttons are, unless the host also sets `links.passwords: true` (a form address that is a sign-in address).
// With no form address it compiles and posts to its own page; a live (connected) form compiles anywhere. If core changes this rule, this test fails: update the README Notes and the guide.
const compileWith = (name: string, links?: Record<string, unknown>) => {
  const { registry, plugin, root } = insert('new-york', name)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  site.pages[0].root.children = [root]
  return compilePage(site, 'home', { registry, ...(links ? { links: { page: (x: string) => x, file: () => undefined, ...links } } : {}) } as never)
}
test('a static form with a password does not compile on a host with a form address, unless the host says passwords: the refusal is core\'s; a screen with no password compiles', () => {
  for (const name of NAMES.filter((n) => !/-05$/.test(n))) {
    const refused = compileWith(name, { form: () => '/mail' })
    assert.ok(!refused.ok && refused.problems.some((x) => x.code === 'POLICY_VIOLATION'), `${name}: refused`)
    assert.ok(compileWith(name).ok, `${name}: no form address compiles`)
    assert.ok(compileWith(name, { form: () => '/mail', passwords: true }).ok, `${name}: passwords true compiles (nobody should set it to silence the refusal on a host that mails its forms)`)
  }
  for (const name of NAMES.filter((n) => /-05$/.test(n))) assert.ok(compileWith(name, { form: () => '/mail' }).ok, `${name}: no password, compiles`)
})

test('the guide carries the connection, in at most 500 characters with the screen\'s own words', () => {
  assert.ok(CONNECT.length < 320)
  for (const name of NAMES) assert.ok(makePlugin('new-york').blocks!.find((b) => b.id === `shadcn.${name}`)!.guide!.length <= 500, name)
})

// A button in a form with no link and no `type: 'button'` is a submit button: every button of every screen has the type, as inserted and after each setting, so an author who deletes an address (a site with no reset page) does not make a button that posts the password.
const SAMPLE: Record<string, unknown> = { text: 'Sample', link: { url: 'https://example.com/x' } }
for (const style of STYLES)
  for (const name of NAMES)
    test(`${name} in ${style}: every button has type "button", as inserted and after each setting; with its address deleted it still submits nothing`, () => {
      const { registry, root, plugin } = insert(style, name)
      const buttons = (r: Node) => nodes(r).filter((n) => n.kind === 'button')
      assert.ok(buttons(root).length >= 1)
      for (const b of buttons(root)) assert.equal((b.props as { type?: string }).type, 'button', `${b.id}`)
      for (const s of plugin.blocks!.find((b) => b.id === `shadcn.${name}`)!.settings!) {
        if (!(s.type in SAMPLE)) continue
        const r = applySetting(registry, root, s.key, SAMPLE[s.type] as never)
        assert.ok(r.ok, `${name} ${s.key}`)
        for (const b of buttons(r.root)) assert.equal((b.props as { type?: string }).type, 'button', `${name} ${s.key}: ${b.id}`)
      }
      const edit = (r: Node) => { for (const b of buttons(r)) delete (b.props as { link?: unknown }).link }
      assert.ok(!page(style, name, [], undefined, edit).includes('type="submit"'))
    })

// A guide names only settings that exist: its addresses are listed from the settings, and any other setting-shaped word in it (camelCase) is a core term.
test('every guide names only settings that exist, and core terms', () => {
  const CORE = new Set(['liveSources', 'links.passwords'])
  for (const style of STYLES)
    for (const name of NAMES) {
      const b = makePlugin(style).blocks!.find((x) => x.id === `shadcn.${name}`)!
      const keys = new Set(b.settings!.map((x) => x.key))
      for (const w of b.guide!.match(/\b[a-z]+[A-Z]\w*\b/g) ?? []) assert.ok(keys.has(w) || CORE.has(w), `${name}: the guide names ${w}`)
      for (const x of b.settings!.filter((y) => y.type === 'link')) assert.ok(x.key.endsWith('Link'), `${name}: ${x.key} is an address and ends in Link`)
      assert.equal(b.guide!.includes('src and alt'), keys.has('src') && keys.has('alt'))
    }
})

test('passwordLabel writes the visible word and the field\'s name together, and reads back', () => {
  const html = page('new-york', 'login-01', [['passwordLabel', 'Contraseña']])
  assert.match(html, />Contraseña<\/span>/)
  assert.match(html, /aria-label="Contraseña"/)
})

test('every address, every word and the logo, separator, placeholders and terms are settings that arrive (all ten screens, three styles)', () => {
  for (const style of STYLES)
    for (const name of NAMES) {
      const { registry, root, plugin } = insert(style, name)
      for (const s of plugin.blocks!.find((b) => b.id === `shadcn.${name}`)!.settings!) {
        const value = s.type === 'link' ? { url: `https://example.com/${s.key}` } : `Word ${s.key}`
        const r = applySetting(registry, root, s.key, value as never)
        assert.ok(r.ok, `${name} ${s.key}`)
        const text = JSON.stringify(r.root)
        assert.ok(text.includes(s.type === 'link' ? `example.com/${s.key}` : `Word ${s.key}`), `${style} ${name}: ${s.key} did not arrive`)
      }
    }
})
