import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui, { makePlugin } from '../src/index.ts'
import { STYLES, type StyleName } from '../src/styles/index.ts'
import { TREES } from './style-digests.ts'

const registry = createRegistry()
registry.use(ui)

/** A short digest of the JSON of every look's inserted tree (the origin is left out: it carries the version, which is recorded beside the digest). */
const digest = (id: string, reg = registry) => {
  const trees = reg.block(id)!.looks.map((l) => {
    const r = insertBlock(reg, id, l.id, 'v1')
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
  'shadcn.accordion': [4, '07d14b25b138'],
  'shadcn.alert': [1, '97f91d7f571c'],
  'shadcn.alert-dialog': [4, '557b0fa7e34d'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [4, '032b91bf522b'],
  'shadcn.attachment-group': [3, '8db6b53a434a'],
  'shadcn.avatar': [2, 'ab1c5e50e978'],
  'shadcn.avatar-group': [1, '2a6600376266'],
  'shadcn.badge': [2, '1141a87fa88a'],
  'shadcn.breadcrumb': [2, 'eb8f503f7a3e'],
  'shadcn.bubble': [3, 'c7e006fcfa7e'],
  'shadcn.button': [3, '58a88f49ba94'],
  'shadcn.button-group': [2, 'c6654c098f68'],
  'shadcn.carousel': [1, '3806c47aaf14'],
  'shadcn.card': [3, '384e6cda442b'],
  'shadcn.checkbox': [2, '604ae46444cc'],
  'shadcn.collapsible': [2, 'b4a4d2f671cf'],
  'shadcn.dialog': [4, '0e521781ffbe'],
  'shadcn.drawer': [1, '62cd8bd78e89'],
  'shadcn.empty': [2, 'cbbb7c06295b'],
  'shadcn.field': [2, 'b2ae19161321'],
  'shadcn.field-layout': [2, 'd4a3002a2aeb'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [3, '6df678e5b792'],
  'shadcn.input': [2, 'a4f0895f72d0'],
  'shadcn.input-group': [2, '0815cb473be5'],
  'shadcn.item': [2, '136c538521c9'],
  'shadcn.item-group': [2, '72ebf41a89ba'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.login-01': [1, '312496423a27'],
  'shadcn.login-02': [1, '691962edf07c'],
  'shadcn.login-03': [1, '9e0700447b37'],
  'shadcn.login-04': [1, '1324f31061e7'],
  'shadcn.login-05': [1, 'c4fe1f6a26af'],
  'shadcn.signup-01': [1, 'ac702395ac37'],
  'shadcn.signup-02': [1, '53857a4c8a68'],
  'shadcn.signup-03': [1, '4388e835bda3'],
  'shadcn.signup-04': [1, '3c21c9501316'],
  'shadcn.signup-05': [1, '67a16de86ecc'],
  'shadcn.sidebar': [3, 'cf8a3ad2d190'],
  'shadcn.sidebar-01': [3, '709a16ea7276'],
  'shadcn.sidebar-02': [3, '03f3540aca51'],
  'shadcn.sidebar-05': [3, 'f031cd7dd55b'],
  'shadcn.sidebar-06': [3, '1677b3daf6e3'],
  'shadcn.sidebar-04': [3, 'c0f55a3ba98c'],
  'shadcn.sidebar-09': [2, '30d6e29a4e76'],
  'shadcn.sidebar-16': [2, 'f52a52b19837'],
  'shadcn.sidebar-14': [3, '0f6c90b5b0d2'],
  'shadcn.sidebar-10': [3, '5d45d5560a0c'],
  'shadcn.sidebar-13': [3, '745f6abffcaa'],
  'shadcn.sidebar-08': [3, 'ea3298d14550'],
  'shadcn.sidebar-03': [3, '62ada1ab3122'],
  'shadcn.sidebar-11': [2, '2734a1caf447'],
  'shadcn.sidebar-07': [3, '9db15e5e5586'],
  'shadcn.marker': [1, '7287437bab42'],
  'shadcn.menubar': [1, 'a258fad3695d'],
  'shadcn.message': [4, 'cd462f630130'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [3, '37c9984a3fa7'],
  'shadcn.spinner': [3, '33e32f383dc8'],
  'shadcn.progress': [2, '067bfdb9443f'],
  'shadcn.navigation-menu': [1, 'e2b6f825d970'],
  'shadcn.popover': [1, '7ffd143f3663'],
  'shadcn.hover-card': [1, '4d4ac18355d9'],
  'shadcn.tooltip': [1, '201bab55117e'],
  'shadcn.dropdown-menu': [1, 'e9d00cd8d1fe'],
  'shadcn.radio-group': [2, 'd7e8554857ad'],
  'shadcn.native-select': [2, '8bf23f61ea39'],
  'shadcn.pagination': [2, 'ae789aa59f51'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [3, '9957b3d8db7d'],
  'shadcn.sonner': [1, '6aeb24c2f8c1'],
  'shadcn.table': [2, '044ffacf557a'],
  'shadcn.textarea': [2, '0390cdc85dd3'],
  'shadcn.toast': [1, '2210fda79963'],
  'shadcn.trace': [1, '18c13011c83c'],
  'shadcn.code-block': [1, 'f457097f18ed'],
  'shadcn.questionnaire': [1, 'a6c47528582c'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, '37956905d600'],
  'shadcn.toggle': [1, 'cbd3c95ed12a'],
  'shadcn.toggle-group': [1, '079f14f13773'],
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

// A block converted to styles (src/styles/) has one tree per style and ONE version, shared by all of them. The recorded version above is that version.
// Any style's tree changed (a digest differs): bump the block's version once, add a README Migration line saying which style changed, and ADD the new digest under the new version in style-digests.ts (TREES).
// New York's digest is the one in RECORDED above (a style table must never move it); the others are recorded per style and version.
for (const style of STYLES.filter((s): s is Exclude<StyleName, 'new-york'> => s !== 'new-york')) {
  const plugin = makePlugin(style)
  const reg = createRegistry()
  reg.use(plugin)
  for (const [id, history] of Object.entries(TREES[style])) {
    test(`${id} in ${style}: the inserted tree matches the digest recorded for its version, at the version every style shares`, () => {
      const now = digest(id, reg)
      const version = reg.block(id)!.version
      assert.equal(version, RECORDED[id][0], `${id} in ${style}: the version is not the one New York records (one shared version per block)`)
      assert.ok(history[version], `${id} in ${style}: no digest is recorded for version ${version}: add \`${version}: '${now}'\` to style-digests.ts (TREES), and a README Migration line`)
      assert.equal(
        now,
        history[version],
        `${id} in ${style}: the inserted tree changed (digest ${now}, recorded ${history[version]} for version ${version}), so bump the block's version once for every style, add a README Migration line, and ADD the new digest under the new version in style-digests.ts (TREES); never edit an old entry`,
      )
    })
  }
  test(`${style}: a block not converted to styles is the New York tree (same digest)`, () => {
    const reg2 = createRegistry()
    reg2.use(plugin)
    for (const b of ui.blocks ?? []) if (!(b.id in TREES[style])) assert.equal(digest(b.id, reg2), digest(b.id), b.id)
  })
}
