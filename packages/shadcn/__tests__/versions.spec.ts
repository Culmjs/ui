import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

const registry = createRegistry()
registry.use(ui)

/** A short digest of the JSON of every look's inserted tree (the origin is left out: it carries the version, which is recorded beside the digest). */
const digest = (id: string) => {
  const trees = registry.block(id)!.looks.map((l) => {
    const r = insertBlock(registry, id, l.id, 'v1')
    assert.ok(r.ok, `${id} ${l.id}`)
    const { origin: _origin, ...tree } = r.root
    return tree
  })
  return createHash('sha256').update(JSON.stringify(trees)).digest('hex').slice(0, 12)
}

// Each block's version beside the digest of its inserted trees. A block's inserted tree changed (the digest differs): bump its version (a tree saved before is
// no longer "as inserted", so the plug-in's allow entries stop applying to it, and `updateBlock` answers "already at version N" until the version moves),
// add a README Migration line, and record the new digest here.
const RECORDED: Record<string, [number, string]> = {
  'shadcn.accordion': [3, '36a43a33cbcd'],
  'shadcn.alert': [1, '97f91d7f571c'],
  'shadcn.alert-dialog': [3, 'b2c4539da5bd'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [2, 'bb5c97d17886'],
  'shadcn.attachment-group': [2, '1215f33242f4'],
  'shadcn.avatar': [2, 'ab1c5e50e978'],
  'shadcn.avatar-group': [1, '2a6600376266'],
  'shadcn.badge': [2, '1e2a41bbd9d0'],
  'shadcn.breadcrumb': [2, 'eb8f503f7a3e'],
  'shadcn.bubble': [2, '9296e9bacee3'],
  'shadcn.button': [2, 'c484a4e7e602'],
  'shadcn.button-group': [2, 'ae62b79bb37c'],
  'shadcn.card': [2, 'fd89de72666b'],
  'shadcn.checkbox': [1, 'e19a07703891'],
  'shadcn.collapsible': [2, '261ace1181e1'],
  'shadcn.dialog': [3, '1a04c83ecfbc'],
  'shadcn.empty': [2, '19a80131b4b4'],
  'shadcn.field': [1, '5a8ba12c8be6'],
  'shadcn.field-layout': [2, '6513acfe1193'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [2, '059411f12b12'],
  'shadcn.input': [1, 'ecd6d29079c8'],
  'shadcn.input-group': [2, '1cd4fc25bc47'],
  'shadcn.item': [2, '21474085f864'],
  'shadcn.item-group': [2, '1159340edd24'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.marker': [1, '7287437bab42'],
  'shadcn.message': [2, '5e6a2426bf39'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [2, '571cad663cc5'],
  'shadcn.spinner': [2, '7ad52d63fdf3'],
  'shadcn.progress': [2, '7893b8a86d25'],
  'shadcn.radio-group': [1, '3ea9d59f4167'],
  'shadcn.native-select': [1, '7b4d6ec95e4c'],
  'shadcn.pagination': [2, '0528525fedef'],
  'shadcn.switch': [1, '583854f95b61'],
  'shadcn.table': [1, '7af32e1777d5'],
  'shadcn.textarea': [1, '88c9bf9dd421'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
}

test('every block has a recorded version and digest, and no recorded block is gone', () => {
  assert.deepEqual(Object.keys(RECORDED).sort(), (ui.blocks ?? []).map((b) => b.id).sort())
})

for (const b of ui.blocks ?? []) {
  test(`${b.id}: the inserted tree matches its recorded digest at its recorded version`, () => {
    const [version, recorded] = RECORDED[b.id] ?? []
    const now = digest(b.id)
    assert.equal(
      now,
      recorded,
      `${b.id}: the block's inserted tree changed (digest ${now}, recorded ${recorded}), so bump its version (now ${b.version}), add a README Migration line, and record the new digest in __tests__/versions.spec.ts`,
    )
    assert.equal(b.version, version, `${b.id}: the recorded version is ${version}, the block's is ${b.version}: record it here, with a README Migration line`)
  })
}

test('the digest is stable: two inserts of a block give the same one', () => {
  for (const b of ui.blocks ?? []) assert.equal(digest(b.id), digest(b.id), b.id)
})
