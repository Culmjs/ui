import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, compilePage, createRegistry, emptySite, insertBlock } from '@culmjs/core'
import type { Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

// The screens (login-01 to signup-05): the form is a real one, and what a Culm form does with a password is pinned (README, Notes).
const page = (style: (typeof STYLES)[number], set: [string, unknown][] = [], links?: { form: () => string }) => {
  const registry = createRegistry()
  const plugin = makePlugin(style)
  registry.use(plugin)
  const site = emptySite('Ada', plugin.looks!.find((l) => l.id === 'shadcn-neutral')!)
  const r = insertBlock(registry, 'shadcn.login-01', 'default', 'x1')
  assert.ok(r.ok)
  let root: Node = r.root
  for (const [k, v] of set) {
    const s = applySetting(registry, root, k, v as never)
    assert.ok(s.ok, s.ok ? '' : JSON.stringify(s.problems))
    root = s.root
  }
  site.pages[0].root.children = [root]
  const c = compilePage(site, 'home', { registry, ...(links ? { links: { page: (s: string) => s, file: () => undefined, ...links } } : {}) })
  assert.ok(c.ok, c.ok ? '' : JSON.stringify(c))
  return c.html
}

for (const style of STYLES) {
  test(`login-01 in ${style}: labels tied to their controls, the right types, hints and required, a submit and a button that submits nothing`, () => {
    const html = page(style)
    // core's field is a <label> that holds its words and its control: the label is tied to the input by containing it
    assert.match(html, /<label class="[^"]*">Email<input name="email" class="[^"]*" placeholder="m@example\.com" required="" type="email" autocomplete="email"><\/label>/)
    assert.match(html, /<label class="[^"]*">Password<input name="password" class="[^"]*" required="" type="password" autocomplete="current-password"><\/label>/)
    assert.match(html, /<button class="[^"]*" type="submit">Login<\/button>/)
    assert.match(html, /<button class="[^"]*" type="button">Login with Google<\/button>/)
    assert.match(html, /<a class="[^"]*" href="\/">Forgot your password\?<\/a>/)
    assert.match(html, /Don&#39;t have an account\? <a class="[^"]*" href="\/">Sign up<\/a>/)
  })
}

test('login-01: the addresses are settings', () => {
  const html = page('new-york', [['forgot', { url: 'https://example.com/reset' }], ['signup', { url: 'https://example.com/signup' }], ['submit', 'Sign in'], ['provider', 'Continue with GitHub']])
  assert.match(html, /href="https:\/\/example\.com\/reset">Forgot your password\?/)
  assert.match(html, /href="https:\/\/example\.com\/signup">Sign up/)
  assert.match(html, />Sign in<\/button>/)
  assert.match(html, />Continue with GitHub<\/button>/)
})

// The password question. Core accepts a password field in a static form and posts it like any other field: to the form address of the build when there is one, else to the page itself.
// Nothing in core masks or refuses it there, so a screen's guide says never to publish it with form mail. If core starts to refuse or protect it, this test fails: update the README Notes and the guide.
test('a static form posts its password field, to the form address when the build has one: core does not protect it', () => {
  assert.match(page('new-york'), /<form class="[^"]*" method="post">/)
  const mailed = page('new-york', [], { form: () => 'https://forms.example/post' })
  assert.match(mailed, /<form class="[^"]*" action="https:\/\/forms\.example\/post" method="post">/)
  assert.match(mailed, /type="password"/)
  assert.match(mailed, /form-action https:\/\/forms\.example/)
})

test('login-01: the guide says plainly what a form does with a password', () => {
  const guide = makePlugin('new-york').blocks!.find((b) => b.id === 'shadcn.login-01')!.guide!
  assert.match(guide, /password field is posted like any field/)
  assert.match(guide, /Never publish this with form mail/)
  assert.ok(guide.length <= 500)
})
