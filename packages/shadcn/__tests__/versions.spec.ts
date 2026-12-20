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
  'shadcn.switch': [2, '8637480799eb'],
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
  'shadcn.chart-area-default': [1, 'e0f281eb1058'],
  'shadcn.chart-bar-multiple': [1, '3317ef0f2181'],
  'shadcn.chart-line-dots': [1, '235e4362eee8'],
  'shadcn.chart-pie-donut-text': [1, '1c1647626eeb'],
  'shadcn.chart-radar-default': [1, '9767ac91efe9'],
  'shadcn.chart-radial-simple': [1, '2c15b427850b'],
  'shadcn.chart-tooltip-default': [1, '68847709d589'],
  'shadcn.chart-bar-default': [1, '13530e7c8f98'],
  'shadcn.chart-line-default': [1, 'aae75da88c5f'],
  'shadcn.chart-pie-donut': [1, 'af3615bf07e4'],
  'shadcn.chart-pie-simple': [1, 'c671b1df2d52'],
  'shadcn.chart-pie-separator-none': [1, 'f21a38132727'],
  'shadcn.chart-bar-label': [1, '880cfc50587e'],
  'shadcn.chart-line-label': [1, 'b7e0c4a06d48'],
  'shadcn.chart-tooltip-indicator-line': [1, '8d282b387547'],
  'shadcn.chart-tooltip-indicator-none': [1, '5e8c60f0188b'],
  'shadcn.chart-tooltip-label-none': [1, 'b58be5e8ae89'],
  'shadcn.chart-tooltip-label-custom': [1, '2171d6d565b4'],
  'shadcn.chart-tooltip-label-formatter': [1, '7a3e9edc3ad1'],
  'shadcn.chart-pie-legend': [1, '4a4f70e415a2'],
  'shadcn.chart-pie-label': [1, '124341d05d8c'],
  'shadcn.chart-pie-label-custom': [1, 'bae6f03eb2bd'],
  'shadcn.chart-pie-label-list': [1, '7f5dfe2d1f6e'],
  'shadcn.chart-bar-stacked': [1, '7cdd800cb5e6'],
  'shadcn.chart-line-label-custom': [1, '48827bb70b7e'],
  'shadcn.chart-area-linear': [1, 'b33450bf8af4'],
  'shadcn.chart-area-step': [1, '3f87783ab654'],
  'shadcn.chart-line-linear': [1, '9c05a99353f2'],
  'shadcn.chart-line-step': [1, '0249726ef0a2'],
  'shadcn.chart-line-multiple': [1, 'b8426fd77f65'],
  'shadcn.chart-area-stacked': [1, '546ec1522c92'],
  'shadcn.chart-area-stacked-expand': [1, '1d32a662d0c9'],
  'shadcn.chart-area-gradient': [1, '7268ac8c4a64'],
  'shadcn.chart-area-legend': [1, '266bd0955e6e'],
  'shadcn.chart-bar-active': [1, '07a2e646f0c9'],
  'shadcn.chart-bar-negative': [1, 'cfe362184dcd'],
  'shadcn.chart-line-dots-colors': [1, 'c0d7da73d397'],
  'shadcn.chart-bar-horizontal': [1, '54bb159bc692'],
  'shadcn.chart-bar-mixed': [1, '7629527ce70d'],
  'shadcn.chart-bar-label-custom': [1, '3083375e41bb'],
  'shadcn.chart-area-axes': [1, '54ff0d512743'],
  'shadcn.chart-bar-interactive': [1, 'b7a8f99f0164'],
  'shadcn.chart-line-interactive': [1, '741e41b1e7e1'],
  'shadcn.chart-area-interactive': [1, 'ed6df702db28'],
  'shadcn.chart-pie-interactive': [1, '4a8c3c543d43'],
  'shadcn.chart-area-icons': [1, 'd427f5323dd0'],
  'shadcn.chart-line-dots-custom': [1, 'd20d3d7afa41'],
  'shadcn.chart-pie-donut-active': [1, '3c340780ff5c'],
  'shadcn.chart-pie-stacked': [1, '7635be0eb503'],
  'shadcn.chart-tooltip-icons': [1, '6eeca70a1e84'],
  'shadcn.chart-tooltip-formatter': [1, 'f6f696fb4057'],
  'shadcn.chart-tooltip-advanced': [1, '50234114ce30'],
  'shadcn.chart-radar-grid-none': [1, '94354711c9b2'],
  'shadcn.chart-radar-grid-circle': [1, '21bca3fbbc81'],
  'shadcn.chart-radar-grid-circle-fill': [1, 'e192f01e4bd6'],
  'shadcn.chart-radar-grid-circle-no-lines': [1, '4c6200af78c1'],
  'shadcn.chart-radar-grid-custom': [1, 'e707ca02aeed'],
  'shadcn.chart-radar-grid-fill': [1, 'ecc9b5ead2e0'],
  'shadcn.chart-radar-dots': [1, 'b8f032089a64'],
  'shadcn.chart-radar-lines-only': [1, '9fef6b4480b9'],
  'shadcn.chart-radar-multiple': [1, 'd86c21c67823'],
  'shadcn.chart-radar-legend': [1, '8db5bdf661dc'],
  'shadcn.chart-radar-icons': [1, 'cd7512cc0609'],
'shadcn.chart-radar-label-custom': [1, '43eecc9ff657'],
  'shadcn.chart-radar-radius': [1, '8f9953fc811f'],
  'shadcn.chart-radial-grid': [1, '0b7a80b76b58'],
  'shadcn.chart-radial-label': [1, '71e654bede1e'],
  'shadcn.chart-radial-text': [1, '311366bba1f2'],
  'shadcn.chart-radial-shape': [1, '5c6e785f774c'],
  'shadcn.chart-radial-stacked': [1, '53f07c51e99b'],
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
