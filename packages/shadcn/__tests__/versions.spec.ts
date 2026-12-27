import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui, { COMPOSED, makePlugin } from '../src/index.ts'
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
  'shadcn.ai.checkpoint': [1, 'd1cdfc0d26bb'],
  'shadcn.ai.confirmation': [1, '54ed7eaa4e03'],
  'shadcn.ai.reasoning': [1, '0e3ad14c3581'],
  'shadcn.ai.sources': [1, 'e6578a1fdf14'],
  'shadcn.ai.context': [1, '569101a46f73'],
  'shadcn.ai.inline-citation': [1, '60a5a6744e01'],
  'shadcn.ai.test-results': [1, '6ed37f83ccc4'],
  'shadcn.ai.subagent': [1, '291fb6881b37'],
  'shadcn.ai.model-selector': [1, 'caf60aab90f7'],
  'shadcn.ai.prompt-input': [1, 'e88cba8996b1'],
  'shadcn.ai.chat': [1, '69429c07acde'],
  'shadcn.ai.suggestion': [1, 'c06ccfcd8444'],
  'shadcn.ai.file-tree': [1, '558fd2e275b8'],
  'shadcn.ai.tool': [1, 'aa7eadbf05c6'],
  'shadcn.ai.plan': [1, 'eedcba695811'],
  'shadcn.ai.task': [1, '078233ad4b75'],
  'shadcn.ai.queue': [1, '3af96c3705d0'],
  'shadcn.ai.chain-of-thought': [1, 'b0f152f1d672'],
  'shadcn.ai.terminal': [1, '0f49dd2ec3b9'],
  'shadcn.ai.stack-trace': [1, '6eb1ed529ae4'],
  'shadcn.alert': [1, '97f91d7f571c'],
  'shadcn.alert-dialog': [4, '557b0fa7e34d'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [4, '032b91bf522b'],
  'shadcn.attachment-group': [3, '93af3c9e9963'],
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
  'shadcn.field-layout': [2, 'd9ac3ecf6ed0'],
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
  'shadcn.sidebar': [3, 'cf8a3ad2d190'],
  'shadcn.sidebar-01': [3, '56cbf4bdab32'],
  'shadcn.sidebar-02': [3, 'f88422f975c9'],
  'shadcn.sidebar-05': [3, 'cc7200b1c639'],
  'shadcn.sidebar-06': [4, 'ec4fc2c758e4'],
  'shadcn.sidebar-04': [3, 'c0f55a3ba98c'],
  'shadcn.sidebar-09': [2, '1de89c110918'],
  'shadcn.sidebar-16': [3, '847f00488955'],
  'shadcn.sidebar-14': [3, '0f6c90b5b0d2'],
  'shadcn.sidebar-10': [4, '26963ac8403d'],
  'shadcn.sidebar-13': [3, '745f6abffcaa'],
  'shadcn.sidebar-08': [4, '73a1e9d69228'],
  'shadcn.sidebar-03': [3, '62ada1ab3122'],
  'shadcn.sidebar-11': [2, '2734a1caf447'],
  'shadcn.sidebar-07': [4, '35b9ddebd0cc'],
  'shadcn.marker': [1, '7287437bab42'],
  'shadcn.menubar': [1, 'a258fad3695d'],
  'shadcn.message': [4, 'cd462f630130'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [3, '37c9984a3fa7'],
  'shadcn.spinner': [3, '33e32f383dc8'],
  'shadcn.progress': [2, '067bfdb9443f'],
  'shadcn.navigation-menu': [1, 'a0e7a30a772f'],
  'shadcn.popover': [1, '7ffd143f3663'],
  'shadcn.hover-card': [1, '4d4ac18355d9'],
  'shadcn.tooltip': [1, '201bab55117e'],
  'shadcn.dropdown-menu': [1, 'e9d00cd8d1fe'],
  'shadcn.radio-group': [2, 'd7e8554857ad'],
  'shadcn.native-select': [2, '8f720dbc539a'],
  'shadcn.pagination': [2, 'ae789aa59f51'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [3, '90ff6ed1e8fc'],
  'shadcn.sonner': [1, '6aeb24c2f8c1'],
  'shadcn.table': [2, '044ffacf557a'],
  'shadcn.textarea': [2, 'd39232f80626'],
  'shadcn.toast': [1, '2210fda79963'],
  'shadcn.trace': [1, '18c13011c83c'],
  'shadcn.code-block': [1, 'f457097f18ed'],
  'shadcn.questionnaire': [1, '98b36402802e'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, '02293101a0c5'],
  'shadcn.toggle': [1, '15a36fe731aa'],
  'shadcn.toggle-group': [1, '1a9bf7487b7a'],
  'shadcn.chart-area-default': [1, '63e4afc63162'],
  'shadcn.chart-bar-multiple': [1, 'b8f0e3a88591'],
  'shadcn.chart-line-dots': [1, 'c53fcf3797bd'],
  'shadcn.chart-pie-donut-text': [1, '435c4d36ca79'],
  'shadcn.chart-radar-default': [1, '50f54d793728'],
  'shadcn.chart-radial-simple': [1, '67079c9a24a3'],
  'shadcn.chart-tooltip-default': [1, '6fe824744526'],
  'shadcn.chart-bar-default': [1, 'b8bffafa1344'],
  'shadcn.chart-line-default': [1, 'f0c4db6344d2'],
  'shadcn.chart-pie-donut': [1, '7d77ca38b328'],
  'shadcn.chart-pie-simple': [1, '19fe2ccb9ae8'],
  'shadcn.chart-pie-separator-none': [1, 'cd0ac1da1d7f'],
  'shadcn.chart-bar-label': [1, '8221c4851694'],
  'shadcn.chart-line-label': [1, '055170ceb0f2'],
  'shadcn.chart-tooltip-indicator-line': [1, '04a16d54a5bc'],
  'shadcn.chart-tooltip-indicator-none': [1, 'b8ca2827b916'],
  'shadcn.chart-tooltip-label-none': [1, '9669ce0de74f'],
  'shadcn.chart-tooltip-label-custom': [1, 'd6d3ea521793'],
  'shadcn.chart-tooltip-label-formatter': [1, '920883a3664f'],
  'shadcn.chart-pie-legend': [1, '2f3a3328eade'],
  'shadcn.chart-pie-label': [1, 'ef4c0904e883'],
  'shadcn.chart-pie-label-custom': [1, '8fc5da56616f'],
  'shadcn.chart-pie-label-list': [1, '7a9c436cb04a'],
  'shadcn.chart-bar-stacked': [1, 'b7fc5e5499a0'],
  'shadcn.chart-line-label-custom': [1, '19ac6348cf1f'],
  'shadcn.chart-area-linear': [1, 'ef6291969c46'],
  'shadcn.chart-area-step': [1, 'a28b7f266233'],
  'shadcn.chart-line-linear': [1, 'e6e4e6cc2ef2'],
  'shadcn.chart-line-step': [1, 'b1cdb7b802f9'],
  'shadcn.chart-line-multiple': [1, 'c44e92bf162a'],
  'shadcn.chart-area-stacked': [1, '9c1eace1104c'],
  'shadcn.chart-area-stacked-expand': [1, 'be3decf937c9'],
  'shadcn.chart-area-gradient': [1, 'd84de2cfd4b4'],
  'shadcn.chart-area-legend': [1, '9ef6e71b94eb'],
  'shadcn.chart-bar-active': [1, 'd03249aedd99'],
  'shadcn.chart-bar-negative': [1, 'a14c26ca42a2'],
  'shadcn.chart-line-dots-colors': [1, '5b16c6d1aea4'],
  'shadcn.chart-bar-horizontal': [1, '540659fc79fb'],
  'shadcn.chart-bar-mixed': [1, 'b018ecd6e0a5'],
  'shadcn.chart-bar-label-custom': [1, 'bfa4dd2b42c3'],
  'shadcn.chart-area-axes': [1, '19192948cd5d'],
  'shadcn.chart-bar-interactive': [1, '0aae7a015181'],
  'shadcn.chart-line-interactive': [1, '3b0c7cc2c013'],
  'shadcn.chart-area-interactive': [1, '2a5429abc5b0'],
  'shadcn.chart-pie-interactive': [1, '862f8af451e4'],
  'shadcn.chart-area-icons': [1, '5cead899a144'],
  'shadcn.chart-line-dots-custom': [1, 'b4bfa2f1d1a8'],
  'shadcn.chart-pie-donut-active': [1, '429c06838f8a'],
  'shadcn.chart-pie-stacked': [1, '144f5c2f97b6'],
  'shadcn.chart-tooltip-icons': [1, 'fb7ae6af96b2'],
  'shadcn.chart-tooltip-formatter': [1, '0d879c2912be'],
  'shadcn.chart-tooltip-advanced': [1, '884d73d35bf0'],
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
    for (const b of ui.blocks ?? []) if (!(b.id in TREES[style]) && !COMPOSED.includes(b.id)) assert.equal(digest(b.id, reg2), digest(b.id), b.id)
  })
}
