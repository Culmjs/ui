// shadcn.command's settings that rewrite the tree: `items`, `title` and `hotkey`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { applySetting, createRegistry, insertBlock, walk, type Node } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import { STYLES } from '../src/styles/index.ts'

const read = (root: Node, id: string) => {
  let found: Node | undefined
  walk(root, (n) => {
    if (n.id === `x1.${id}`) found = n
  })
  return found
}

for (const style of STYLES) {
  const plugin = makePlugin(style)
  const registry = createRegistry()
  registry.use(plugin)
  const insert = (look: string): Node => {
    const r = insertBlock(registry, 'shadcn.command', look, 'x1')
    assert.ok(r.ok)
    return r.root
  }
  const set = (root: Node, key: string, value: string): Node => {
    const r = applySetting(registry, structuredClone(root), key, value)
    assert.ok(r.ok, JSON.stringify(!r.ok && r.problems))
    return r.root
  }
  const get = (root: Node, key: string) => String(plugin.settingFns![`shadcn.command.${key}`].read(root))

  test(`shadcn.command ${style}: writing back what a setting reads changes nothing, in every look`, () => {
    for (const look of registry.blocks().find((b) => b.id === 'shadcn.command')!.looks) {
      const root = insert(look.id)
      for (const key of ['items', 'title', 'hotkey']) assert.deepEqual(set(root, key, get(root, key)), root, `${look.id} ${key}`)
    }
  })

  test(`shadcn.command ${style}: items keeps every kind of link, the icon and the item's own style`, () => {
    const root = insert('default')
    read(root, 'g1i1')!.props = { link: { page: 'about' } } as never
    read(root, 'g2i1')!.props = { link: { file: 'cv' } } as never
    read(root, 'g2i2')!.props = { link: { email: 'a@b.example' } } as never
    read(root, 'g2i3t')!.style!.base!.color = '#ff0000'
    const lines = get(root, 'items')
    for (const l of ['Calendar | page:about', 'Profile | ⌘P | file:cv', 'Billing | ⌘B | mailto:a@b.example']) assert.ok(lines.includes(l), l)
    const next = set(root, 'items', `${lines}\nHelp | / | https://example.com`)
    assert.equal(get(next, 'items'), `${lines}\nHelp | / | https://example.com`)
    assert.deepEqual(read(next, 'g1i1')!.props, { link: { page: 'about' } })
    assert.deepEqual(read(next, 'g2i2')!.props, { link: { email: 'a@b.example' } })
    assert.equal(read(next, 'g2i3t')!.style!.base!.color, '#ff0000')
    assert.ok(read(next, 'g1i1c'), 'the icon')
    assert.throws(() => set(root, 'items', '# G\nA | ⌘A | ⌘B'), /two shortcuts/)
    assert.equal(read(set(root, 'items', ''), 'empty')!.style!.base!.hidden, undefined, 'with no item the empty words show')
  })

  test(`shadcn.command ${style}: hotkey takes one letter or digit, and the button that names it follows`, () => {
    const root = insert('dialog')
    const label = (n: Node) => (read(n, 'trigger')!.props as { label: string }).label
    const next = set(root, 'hotkey', 'K')
    assert.deepEqual([get(next, 'hotkey'), label(next)], ['k', 'Press ⌘K'])
    const none = set(next, 'hotkey', '')
    assert.deepEqual([get(none, 'hotkey'), label(none), read(none, 'cap')!.style!.base!.hidden], ['', 'Open Menu', true])
    assert.deepEqual(set(none, 'hotkey', 'j'), root)
    for (const bad of ['⌘K', 'ctrl+k', 'kk']) assert.throws(() => set(root, 'hotkey', bad), /one letter or digit/)
    assert.equal((read(set(root, 'title', 'Go to'), 'title')!.props as { runs: { text: string }[] }).runs[0].text, 'Go to')
    assert.throws(() => set(insert('default'), 'hotkey', 'k'), /no dialog/)
  })
}
