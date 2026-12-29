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
  'shadcn.ai.checkpoint': [1, '20df432d0427'],
  'shadcn.ai.confirmation': [3, '73bd33093496'],
  'shadcn.ai.reasoning': [2, '6eab5a39d36d'],
  'shadcn.ai.sources': [2, 'be3573876742'],
  'shadcn.ai.context': [1, '5515c2e54c19'],
  'shadcn.ai.inline-citation': [1, 'dc02e5a7d4b8'],
  'shadcn.ai.test-results': [2, 'cffa22816e91'],
  'shadcn.ai.subagent': [2, 'dc5267c0de78'],
  'shadcn.ai.model-selector': [2, '8a97e7f71a65'],
  'shadcn.ai.prompt-input': [2, '86f6bd92ba02'],
  'shadcn.ai.chat': [4, 'e24285ac738f'],
  'shadcn.ai.suggestion': [1, '9a732994aaec'],
  'shadcn.ai.file-tree': [1, '87fc2a4d3a55'],
  'shadcn.ai.tool': [2, 'dbeba31f2bf7'],
  'shadcn.ai.plan': [2, '2e0b7cfb0e3c'],
  'shadcn.ai.task': [2, '5bbf949eeb69'],
  'shadcn.ai.queue': [2, '83d427dec3db'],
  'shadcn.ai.chain-of-thought': [2, '51632c0d3f84'],
  'shadcn.ai.terminal': [2, '60b2f530447f'],
  'shadcn.ai.stack-trace': [2, '4141833a6a64'],
  'shadcn.alert': [2, '7cb2a1915920'],
  'shadcn.alert-dialog': [4, '8d187dd35ac5'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [7, 'ee05860b4e77'],
  'shadcn.attachment-group': [4, 'b433ef261d77'],
  'shadcn.avatar': [2, 'ab1c5e50e978'],
  'shadcn.avatar-group': [1, '2a6600376266'],
  'shadcn.badge': [2, '8ea7014854a8'],
  'shadcn.breadcrumb': [2, 'c0505326f672'],
  'shadcn.bubble': [4, '303e4ef75fad'],
  'shadcn.button': [3, '70750dfdfdb4'],
  'shadcn.button-group': [2, '09ded003d01d'],
  'shadcn.carousel': [1, '8a029406abed'],
  'shadcn.calendar': [1, 'd32a49659749'],
  'shadcn.card': [3, 'c454345d1f18'],
  'shadcn.checkbox': [2, '57e73d7a5519'],
  'shadcn.collapsible': [2, '4ea954fcd40b'],
  'shadcn.combobox': [1, '39288325e0a5'],
  'shadcn.command': [1, '89b5824e83e0'],
  'shadcn.data-table': [1, '7370741606b3'],
  'shadcn.message-scroller': [1, '309cb3d87334'],
  'shadcn.dialog': [4, 'fc5100fa25b4'],
  'shadcn.drawer': [1, '6aef9a1849ca'],
  'shadcn.sheet': [1, '236e87a66ac4'],
  'shadcn.empty': [3, '9478d303a8f9'],
  'shadcn.field': [2, '6d34ab9e25b7'],
  'shadcn.field-layout': [2, 'ef896af8751f'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [4, '6d785afb991e'],
  'shadcn.input': [2, '9f1f5756a706'],
  'shadcn.input-group': [4, '1b8fbb67507c'],
  'shadcn.item': [3, 'c4d9c87a4281'],
  'shadcn.item-group': [3, '402b002d4010'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.login-01': [2, '5db587e3fda4'],
  'shadcn.login-02': [2, '309f91b9ae05'],
  'shadcn.login-03': [2, 'beaf863afbf9'],
  'shadcn.login-04': [2, '6864650b173a'],
  'shadcn.login-05': [1, '28d95a165e5d'],
  'shadcn.signup-01': [1, '2ee9ce3c00b1'],
  'shadcn.signup-02': [1, 'a238ce31244a'],
  'shadcn.signup-03': [1, '6d24f627516f'],
  'shadcn.signup-04': [1, '0196ef6840e9'],
  'shadcn.signup-05': [1, 'a6e39cb35074'],
  'shadcn.sidebar': [5, '7b0f35f2233b'],
  'shadcn.sidebar-01': [5, '5bd5557fd5cc'],
  'shadcn.sidebar-02': [5, 'c637e6365f8a'],
  'shadcn.sidebar-05': [5, '625d0e89f6f8'],
  'shadcn.sidebar-06': [6, 'd16c3d972ca0'],
  'shadcn.sidebar-04': [5, 'd6cfc60a62a0'],
  'shadcn.sidebar-09': [4, '1812bc2866d2'],
  'shadcn.sidebar-16': [4, 'd11216ae7a71'],
  'shadcn.sidebar-14': [5, 'f7d6cb49e09c'],
  'shadcn.sidebar-10': [6, 'd5be97ae4703'],
  'shadcn.sidebar-13': [3, 'fb915f586afa'],
  'shadcn.sidebar-08': [6, '74a0898dcbe5'],
  'shadcn.sidebar-03': [5, '6262f489274e'],
  'shadcn.sidebar-11': [4, '7e57e89179b7'],
  'shadcn.sidebar-07': [6, '355bf3d067c8'],
  'shadcn.marker': [2, '9f8ac15988bb'],
  'shadcn.menubar': [1, 'a258fad3695d'],
  'shadcn.message': [5, 'b5ea0250a3a4'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [3, '37c9984a3fa7'],
  'shadcn.spinner': [3, '33e32f383dc8'],
  'shadcn.progress': [3, '20f14b397e3c'],
  'shadcn.navigation-menu': [2, '10a263ad2daa'],
  'shadcn.popover': [1, '6200c421f932'],
  'shadcn.hover-card': [1, '8b65dd856875'],
  'shadcn.tooltip': [2, '8bf0594854da'],
  'shadcn.dropdown-menu': [1, '625127064bab'],
  'shadcn.context-menu': [1, 'c9f4bb98174f'],
  'shadcn.resizable': [1, '9b7c95a13c23'],
  'shadcn.input-otp': [1, '95e1cf800ccc'],
  'shadcn.radio-group': [2, 'bf444211ce6f'],
  'shadcn.native-select': [2, 'c6daccaf6265'],
  'shadcn.scroll-area': [1, '088b6b90037f'],
  'shadcn.scroll-fade': [1, '0b2fa580a879'],
  'shadcn.shimmer': [1, 'ec4912394862'],
  'shadcn.select': [1, '00e306404924'],
  'shadcn.pagination': [2, '1e45e79026f9'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [4, '90ff6ed1e8fc'],
  'shadcn.sonner': [1, '26769f001574'],
  'shadcn.table': [2, '044ffacf557a'],
  'shadcn.textarea': [2, '63a4344ed57e'],
  'shadcn.toast': [1, '7b5742a30514'],
  'shadcn.trace': [2, 'e3b9bdcb20d8'],
  'shadcn.code-block': [1, '06a36405ec8c'],
  'shadcn.questionnaire': [1, '1ee93992ab01'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, '02293101a0c5'],
  'shadcn.toggle': [1, '15a36fe731aa'],
  'shadcn.toggle-group': [1, '1a9bf7487b7a'],
  'shadcn.chart-area-default': [1, '6254e3cda1ee'],
  'shadcn.chart-bar-multiple': [1, '3e1c491065e3'],
  'shadcn.chart-line-dots': [1, 'ce916e051578'],
  'shadcn.chart-pie-donut-text': [1, '435c4d36ca79'],
  'shadcn.chart-radar-default': [1, '50f54d793728'],
  'shadcn.chart-radial-simple': [1, '67079c9a24a3'],
  'shadcn.chart-tooltip-default': [1, 'de6af4434e0c'],
  'shadcn.chart-bar-default': [1, '479d8d265cc4'],
  'shadcn.chart-line-default': [1, '2774674b81e1'],
  'shadcn.chart-pie-donut': [1, '7d77ca38b328'],
  'shadcn.chart-pie-simple': [1, '19fe2ccb9ae8'],
  'shadcn.chart-pie-separator-none': [1, 'cd0ac1da1d7f'],
  'shadcn.chart-bar-label': [1, '209fe633cdc9'],
  'shadcn.chart-line-label': [1, '47b9cf45a681'],
  'shadcn.chart-tooltip-indicator-line': [1, '83c5228dbff4'],
  'shadcn.chart-tooltip-indicator-none': [1, '19d5f5051ab1'],
  'shadcn.chart-tooltip-label-none': [1, '82191fd20672'],
  'shadcn.chart-tooltip-label-custom': [1, '89e66ebfab72'],
  'shadcn.chart-tooltip-label-formatter': [1, '1d8505141479'],
  'shadcn.chart-pie-legend': [1, '2f3a3328eade'],
  'shadcn.chart-pie-label': [1, 'ef4c0904e883'],
  'shadcn.chart-pie-label-custom': [1, '8fc5da56616f'],
  'shadcn.chart-pie-label-list': [1, '7a9c436cb04a'],
  'shadcn.chart-bar-stacked': [1, '7d145a935462'],
  'shadcn.chart-line-label-custom': [1, '67ef87c9b20a'],
  'shadcn.chart-area-linear': [1, '431fb2859df6'],
  'shadcn.chart-area-step': [1, 'bddb954bc71d'],
  'shadcn.chart-line-linear': [1, 'f36940af7cd7'],
  'shadcn.chart-line-step': [1, 'a22f674e0cbf'],
  'shadcn.chart-line-multiple': [1, '79010b6a4b05'],
  'shadcn.chart-area-stacked': [1, '651388835ab7'],
  'shadcn.chart-area-stacked-expand': [1, '9a18ff2da795'],
  'shadcn.chart-area-gradient': [1, '43b8775480a2'],
  'shadcn.chart-area-legend': [1, '58bdc4488e3b'],
  'shadcn.chart-bar-active': [1, 'f5111b4e73f3'],
  'shadcn.chart-bar-negative': [1, '917f0fc57a44'],
  'shadcn.chart-line-dots-colors': [1, 'c4832f061664'],
  'shadcn.chart-bar-horizontal': [1, '540659fc79fb'],
  'shadcn.chart-bar-mixed': [1, 'b018ecd6e0a5'],
  'shadcn.chart-bar-label-custom': [1, 'bfa4dd2b42c3'],
  'shadcn.chart': [1, '412c5a1c953d'],
  'shadcn.chart-area-axes': [1, '67c5dc00b099'],
  'shadcn.chart-bar-interactive': [2, 'fc7ff23ed035'],
  'shadcn.chart-line-interactive': [2, 'a4bf5baee341'],
  'shadcn.chart-area-interactive': [3, '1152ea49a8b0'],
  'shadcn.chart-pie-interactive': [2, 'e80d4fbf471b'],
  'shadcn.chart-area-icons': [1, '16ed89d5e1e1'],
  'shadcn.chart-line-dots-custom': [1, 'b12f1356cc94'],
  'shadcn.chart-pie-donut-active': [1, '429c06838f8a'],
  'shadcn.chart-pie-stacked': [1, '144f5c2f97b6'],
  'shadcn.chart-tooltip-icons': [1, '363015bbf65c'],
  'shadcn.chart-tooltip-formatter': [1, '92a8728c2b56'],
  'shadcn.chart-tooltip-advanced': [1, '235bca426c57'],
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
