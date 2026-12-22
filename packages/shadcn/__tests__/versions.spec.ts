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
  'shadcn.checkbox': [2, 'bd828cae52c0'],
  'shadcn.collapsible': [2, 'b4a4d2f671cf'],
  'shadcn.dialog': [4, '0e521781ffbe'],
  'shadcn.drawer': [1, '62cd8bd78e89'],
  'shadcn.sheet': [1, '33af4a064574'],
  'shadcn.empty': [2, 'cbbb7c06295b'],
  'shadcn.field': [2, '6ff9cc4ae4ac'],
  'shadcn.field-layout': [2, 'd4a3002a2aeb'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [3, '7cdde6264d59'],
  'shadcn.input': [2, 'db5225721749'],
  'shadcn.input-group': [2, '0859a8c6274f'],
  'shadcn.item': [2, '136c538521c9'],
  'shadcn.item-group': [2, '72ebf41a89ba'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.login-01': [1, '07a24e41c088'],
  'shadcn.login-02': [1, '1251b79e1676'],
  'shadcn.login-03': [1, 'f2af0c91473f'],
  'shadcn.login-04': [1, '4afc2d2f4aae'],
  'shadcn.login-05': [1, '0e78ef027a94'],
  'shadcn.signup-01': [1, 'b61cbd292e98'],
  'shadcn.signup-02': [1, '1314db5bde46'],
  'shadcn.signup-03': [1, '2730c561beb2'],
  'shadcn.signup-04': [1, '463fcf23de2a'],
  'shadcn.signup-05': [1, '6d976e1041a8'],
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
  'shadcn.native-select': [2, '3a840ee02dcd'],
  'shadcn.pagination': [2, 'ae789aa59f51'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [2, 'c53ab3a31efc'],
  'shadcn.sonner': [1, '6aeb24c2f8c1'],
  'shadcn.table': [2, '044ffacf557a'],
  'shadcn.textarea': [2, 'd39232f80626'],
  'shadcn.toast': [1, '2210fda79963'],
  'shadcn.trace': [1, '18c13011c83c'],
  'shadcn.code-block': [1, 'f457097f18ed'],
  'shadcn.questionnaire': [1, 'a6c47528582c'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, '37956905d600'],
  'shadcn.toggle': [1, 'cbd3c95ed12a'],
  'shadcn.toggle-group': [1, '079f14f13773'],
  'shadcn.chart-area-default': [1, 'f6796604016a'],
  'shadcn.chart-bar-multiple': [1, '64ccfb6e1064'],
  'shadcn.chart-line-dots': [1, '2cd19221e070'],
  'shadcn.chart-pie-donut-text': [1, '331fbd7f26b6'],
  'shadcn.chart-radar-default': [1, '78455489047e'],
  'shadcn.chart-radial-simple': [1, '2bfc66a365c4'],
  'shadcn.chart-tooltip-default': [1, '7f0c3bff3720'],
  'shadcn.chart-bar-default': [1, '800cac729aed'],
  'shadcn.chart-line-default': [1, '5572cd47912c'],
  'shadcn.chart-pie-donut': [1, 'f548f61d9137'],
  'shadcn.chart-pie-simple': [1, 'bb907e359d63'],
  'shadcn.chart-pie-separator-none': [1, 'bb41d233475d'],
  'shadcn.chart-bar-label': [1, '60e12fa6195e'],
  'shadcn.chart-line-label': [1, '66a65a539aa1'],
  'shadcn.chart-tooltip-indicator-line': [1, '734dbe1e41b7'],
  'shadcn.chart-tooltip-indicator-none': [1, 'fb482a79babf'],
  'shadcn.chart-tooltip-label-none': [1, '51e1af29abb1'],
  'shadcn.chart-tooltip-label-custom': [1, '5dbafcc4481a'],
  'shadcn.chart-tooltip-label-formatter': [1, 'a9b6320988ba'],
  'shadcn.chart-pie-legend': [1, '9ba8662159e4'],
  'shadcn.chart-pie-label': [1, '35b3976fc299'],
  'shadcn.chart-pie-label-custom': [1, '403f33a84723'],
  'shadcn.chart-pie-label-list': [1, '50860717e12e'],
  'shadcn.chart-bar-stacked': [1, 'fe8eef791a85'],
  'shadcn.chart-line-label-custom': [1, '19c609e31b3f'],
  'shadcn.chart-area-linear': [1, 'feec03a18d6b'],
  'shadcn.chart-area-step': [1, '028c32eb7476'],
  'shadcn.chart-line-linear': [1, '775366a6e9f5'],
  'shadcn.chart-line-step': [1, 'e51733775cbc'],
  'shadcn.chart-line-multiple': [1, '97c5e033d96b'],
  'shadcn.chart-area-stacked': [1, 'b6e076cbf13f'],
  'shadcn.chart-area-stacked-expand': [1, '6caed86ed183'],
  'shadcn.chart-area-gradient': [1, '564a726d9716'],
  'shadcn.chart-area-legend': [1, 'a57d177ff784'],
  'shadcn.chart-bar-active': [1, '21c8b5efd91b'],
  'shadcn.chart-bar-negative': [1, '5b05fcbe8d8e'],
  'shadcn.chart-line-dots-colors': [1, '3e6838cf5f33'],
  'shadcn.chart-bar-horizontal': [1, '62d5a79a01cc'],
  'shadcn.chart-bar-mixed': [1, '355980f1d585'],
  'shadcn.chart-bar-label-custom': [1, 'f80023024370'],
  'shadcn.chart-area-axes': [1, '4f9f6ad3de26'],
  'shadcn.chart-bar-interactive': [1, '03b5c1298228'],
  'shadcn.chart-line-interactive': [1, '9544d71d82e6'],
  'shadcn.chart-area-interactive': [1, '1854cd2789ef'],
  'shadcn.chart-pie-interactive': [1, '838357f32700'],
  'shadcn.chart-area-icons': [1, '9819c1ba2d71'],
  'shadcn.chart-line-dots-custom': [1, '3b16acdbab44'],
  'shadcn.chart-pie-donut-active': [1, '3ce88cc4e1bc'],
  'shadcn.chart-pie-stacked': [1, 'e2448e3d99ae'],
  'shadcn.chart-tooltip-icons': [1, '5d1cee16de21'],
  'shadcn.chart-tooltip-formatter': [1, '8be53b3148fa'],
  'shadcn.chart-tooltip-advanced': [1, 'e78d2b88e491'],
  'shadcn.chart-radar-grid-none': [1, '94f4396d3470'],
  'shadcn.chart-radar-grid-circle': [1, '7e1255883e44'],
  'shadcn.chart-radar-grid-circle-fill': [1, '8171ac623f34'],
  'shadcn.chart-radar-grid-circle-no-lines': [1, 'ac8117fed9d9'],
  'shadcn.chart-radar-grid-custom': [1, 'e9058a566364'],
  'shadcn.chart-radar-grid-fill': [1, '9cae9c87c67e'],
  'shadcn.chart-radar-dots': [1, '0697fa3ee130'],
  'shadcn.chart-radar-lines-only': [1, '74ff6cc803ab'],
  'shadcn.chart-radar-multiple': [1, '64eb25d2bed1'],
  'shadcn.chart-radar-legend': [1, 'c0056ac4cd88'],
  'shadcn.chart-radar-icons': [1, 'ff7e1ced1032'],
'shadcn.chart-radar-label-custom': [1, '5763a0d1066c'],
  'shadcn.chart-radar-radius': [1, 'aa17bc79cb8d'],
  'shadcn.chart-radial-grid': [1, '02c56a16950a'],
  'shadcn.chart-radial-label': [1, '69e502a1328d'],
  'shadcn.chart-radial-text': [1, '33855514bb44'],
  'shadcn.chart-radial-shape': [1, '66e1d4792796'],
  'shadcn.chart-radial-stacked': [1, '60dbf1e9d074'],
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
