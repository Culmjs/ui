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
  'shadcn.chart-area-default': [1, '1b2814bb41bf'],
  'shadcn.chart-bar-multiple': [1, '5f0edec884b7'],
  'shadcn.chart-line-dots': [1, 'd2ecdded3b0f'],
  'shadcn.chart-pie-donut-text': [1, 'dbeafb209286'],
  'shadcn.chart-radar-default': [1, 'ee8d41f58954'],
  'shadcn.chart-radial-simple': [1, '82641c92b975'],
  'shadcn.chart-tooltip-default': [1, 'a3c3211a3013'],
  'shadcn.chart-bar-default': [1, '8ba2f9281936'],
  'shadcn.chart-line-default': [1, 'e5bfcb83f4d4'],
  'shadcn.chart-pie-donut': [1, 'ddbaf93ba328'],
  'shadcn.chart-pie-simple': [1, '036b3c7271fe'],
  'shadcn.chart-pie-separator-none': [1, 'bf6bc2d6ec52'],
  'shadcn.chart-bar-label': [1, 'f5ee00c0de53'],
  'shadcn.chart-line-label': [1, '63d288fc3e8c'],
  'shadcn.chart-tooltip-indicator-line': [1, '96fe209fd383'],
  'shadcn.chart-tooltip-indicator-none': [1, '29d12461c896'],
  'shadcn.chart-tooltip-label-none': [1, 'e95c7ede00cd'],
  'shadcn.chart-tooltip-label-custom': [1, 'f794d1ca8e93'],
  'shadcn.chart-tooltip-label-formatter': [1, 'cb57344769af'],
  'shadcn.chart-pie-legend': [1, '917d937d6a24'],
  'shadcn.chart-pie-label': [1, '551ccbd3a1f5'],
  'shadcn.chart-pie-label-custom': [1, '94020637eff0'],
  'shadcn.chart-pie-label-list': [1, '59a4cbe2e8cf'],
  'shadcn.chart-bar-stacked': [1, 'a77fb9e2b477'],
  'shadcn.chart-line-label-custom': [1, '468d80f48f96'],
  'shadcn.chart-area-linear': [1, '7bfb41893251'],
  'shadcn.chart-area-step': [1, '2cea058f40f3'],
  'shadcn.chart-line-linear': [1, '1241cfd18fc8'],
  'shadcn.chart-line-step': [1, '501a1283b40a'],
  'shadcn.chart-line-multiple': [1, 'bdd7d6d714a8'],
  'shadcn.chart-area-stacked': [1, '196ee051fdad'],
  'shadcn.chart-area-stacked-expand': [1, 'fc2291219a78'],
  'shadcn.chart-area-gradient': [1, 'e30a50eb684b'],
  'shadcn.chart-area-legend': [1, '44b369bbc155'],
  'shadcn.chart-bar-active': [1, '56f421d46c30'],
  'shadcn.chart-bar-negative': [1, 'f73891dc1375'],
  'shadcn.chart-line-dots-colors': [1, '5a2b7ca8a8f0'],
  'shadcn.chart-bar-horizontal': [1, '15768ddc9c82'],
  'shadcn.chart-bar-mixed': [1, '91ae591e8bd6'],
  'shadcn.chart-bar-label-custom': [1, '90098b7d5a42'],
  'shadcn.chart-area-axes': [1, '937ddd3933c3'],
  'shadcn.chart-bar-interactive': [1, '22d555a18482'],
  'shadcn.chart-line-interactive': [1, 'c1afb52a2bd5'],
  'shadcn.chart-area-interactive': [1, '6ca5da574733'],
  'shadcn.chart-pie-interactive': [1, '82a8d7480037'],
  'shadcn.chart-area-icons': [1, 'fac33e8f87fe'],
  'shadcn.chart-line-dots-custom': [1, 'a736dc0eedca'],
  'shadcn.chart-pie-donut-active': [1, 'f3df507852ea'],
  'shadcn.chart-pie-stacked': [1, '9c1ab84227fd'],
  'shadcn.chart-tooltip-icons': [1, 'b7cbc8056a5e'],
  'shadcn.chart-tooltip-formatter': [1, '33997a8f492c'],
  'shadcn.chart-tooltip-advanced': [1, '611a922e9eca'],
  'shadcn.chart-radar-grid-none': [1, 'dc322ac97514'],
  'shadcn.chart-radar-grid-circle': [1, 'e85fddd4ca81'],
  'shadcn.chart-radar-grid-circle-fill': [1, '8511a1f0bd91'],
  'shadcn.chart-radar-grid-circle-no-lines': [1, 'd1f6f298d79e'],
  'shadcn.chart-radar-grid-custom': [1, 'd7c175ad0e58'],
  'shadcn.chart-radar-grid-fill': [1, '0cece908c60e'],
  'shadcn.chart-radar-dots': [1, '00efc77c8eda'],
  'shadcn.chart-radar-lines-only': [1, 'c30f67231602'],
  'shadcn.chart-radar-multiple': [1, 'da61cf4ae095'],
  'shadcn.chart-radar-legend': [1, '69e2417256a1'],
  'shadcn.chart-radar-icons': [1, '38bb8f31167d'],
'shadcn.chart-radar-label-custom': [1, '07949e986d0a'],
  'shadcn.chart-radar-radius': [1, 'b3a7347f0285'],
  'shadcn.chart-radial-grid': [1, '350b919ce35f'],
  'shadcn.chart-radial-label': [1, 'abdbec859612'],
  'shadcn.chart-radial-text': [1, '349f9c372b21'],
  'shadcn.chart-radial-shape': [1, 'a3a7fa807e33'],
  'shadcn.chart-radial-stacked': [1, 'ba9ac3a00c8b'],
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
