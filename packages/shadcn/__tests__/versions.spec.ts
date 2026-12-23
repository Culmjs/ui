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
  'shadcn.chart-area-default': [1, '0cb0c7e8aac8'],
  'shadcn.chart-bar-multiple': [1, '401832e56d0f'],
  'shadcn.chart-line-dots': [1, '21c00d3c04ff'],
  'shadcn.chart-pie-donut-text': [1, '435c4d36ca79'],
  'shadcn.chart-radar-default': [1, '50f54d793728'],
  'shadcn.chart-radial-simple': [1, '67079c9a24a3'],
  'shadcn.chart-tooltip-default': [1, '3ca8b239030f'],
  'shadcn.chart-bar-default': [1, 'c65cce10d9a1'],
  'shadcn.chart-line-default': [1, '62a4b1eeef26'],
  'shadcn.chart-pie-donut': [1, '7d77ca38b328'],
  'shadcn.chart-pie-simple': [1, '19fe2ccb9ae8'],
  'shadcn.chart-pie-separator-none': [1, 'cd0ac1da1d7f'],
  'shadcn.chart-bar-label': [1, '9d46de67cb62'],
  'shadcn.chart-line-label': [1, '1a3f121cae5a'],
  'shadcn.chart-tooltip-indicator-line': [1, '0f2433541112'],
  'shadcn.chart-tooltip-indicator-none': [1, '4e6119e17ebe'],
  'shadcn.chart-tooltip-label-none': [1, '43414335d69e'],
  'shadcn.chart-tooltip-label-custom': [1, '63e76e0df2f8'],
  'shadcn.chart-tooltip-label-formatter': [1, 'd15b0999fc9a'],
  'shadcn.chart-pie-legend': [1, '2f3a3328eade'],
  'shadcn.chart-pie-label': [1, 'ef4c0904e883'],
  'shadcn.chart-pie-label-custom': [1, '8fc5da56616f'],
  'shadcn.chart-pie-label-list': [1, '7a9c436cb04a'],
  'shadcn.chart-bar-stacked': [1, '0ff833baefca'],
  'shadcn.chart-line-label-custom': [1, '7efaaea9e34d'],
  'shadcn.chart-area-linear': [1, 'a7d8ee119caf'],
  'shadcn.chart-area-step': [1, '285ff79b4401'],
  'shadcn.chart-line-linear': [1, '13e0bc1f15be'],
  'shadcn.chart-line-step': [1, '00229ba486dc'],
  'shadcn.chart-line-multiple': [1, '8a5017a03a64'],
  'shadcn.chart-area-stacked': [1, '4e6316873e1c'],
  'shadcn.chart-area-stacked-expand': [1, 'e25f2871188a'],
  'shadcn.chart-area-gradient': [1, '8adca8ee92a5'],
  'shadcn.chart-area-legend': [1, '506fd67c0a17'],
  'shadcn.chart-bar-active': [1, '8d14120cfadb'],
  'shadcn.chart-bar-negative': [1, 'cc949b092eb4'],
  'shadcn.chart-line-dots-colors': [1, 'f697637b82e9'],
  'shadcn.chart-bar-horizontal': [1, '540659fc79fb'],
  'shadcn.chart-bar-mixed': [1, 'b018ecd6e0a5'],
  'shadcn.chart-bar-label-custom': [1, 'bfa4dd2b42c3'],
  'shadcn.chart-area-axes': [1, 'dc1eb4e63f58'],
  'shadcn.chart-bar-interactive': [1, '0aae7a015181'],
  'shadcn.chart-line-interactive': [1, '3b0c7cc2c013'],
  'shadcn.chart-area-interactive': [1, '2a5429abc5b0'],
  'shadcn.chart-pie-interactive': [1, '862f8af451e4'],
  'shadcn.chart-area-icons': [1, 'f2a3acd811bc'],
  'shadcn.chart-line-dots-custom': [1, 'de8a001c1747'],
  'shadcn.chart-pie-donut-active': [1, '429c06838f8a'],
  'shadcn.chart-pie-stacked': [1, '144f5c2f97b6'],
  'shadcn.chart-tooltip-icons': [1, 'c8f1eec7b7b1'],
  'shadcn.chart-tooltip-formatter': [1, '1ae15b1a401d'],
  'shadcn.chart-tooltip-advanced': [1, '04ac5b9b6f7b'],
  'shadcn.chart-radar-grid-none': [1, '85141e4da800'],
  'shadcn.chart-radar-grid-circle': [1, 'ce391a125b53'],
  'shadcn.chart-radar-grid-circle-fill': [1, '1f93cef608b9'],
  'shadcn.chart-radar-grid-circle-no-lines': [1, 'a1a82fb93a2c'],
  'shadcn.chart-radar-grid-custom': [1, '192f256dc58e'],
  'shadcn.chart-radar-grid-fill': [1, 'aa9a83ae3bce'],
  'shadcn.chart-radar-dots': [1, 'b3b40a0960c6'],
  'shadcn.chart-radar-lines-only': [1, '9b370055d8f1'],
  'shadcn.chart-radar-multiple': [1, '5098fbfbaaf8'],
  'shadcn.chart-radar-legend': [1, '68c629348e28'],
  'shadcn.chart-radar-icons': [1, '197aa4f361d5'],
'shadcn.chart-radar-label-custom': [1, '3bc554ecef40'],
  'shadcn.chart-radar-radius': [1, '81860a6508ee'],
  'shadcn.chart-radial-grid': [1, '2eeb94755645'],
  'shadcn.chart-radial-label': [1, 'f39b3c47d5f9'],
  'shadcn.chart-radial-text': [1, 'acf3927f09be'],
  'shadcn.chart-radial-shape': [1, '7be22694e7b8'],
  'shadcn.chart-radial-stacked': [1, 'c868472ed4fd'],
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
