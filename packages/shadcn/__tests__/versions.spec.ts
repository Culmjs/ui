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
  'shadcn.alert-dialog': [4, 'f267c6cf4a38'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [4, '7aa7a6f04ce3'],
  'shadcn.attachment-group': [3, 'e731a2b934e7'],
  'shadcn.avatar': [2, 'ab1c5e50e978'],
  'shadcn.avatar-group': [1, '2a6600376266'],
  'shadcn.badge': [2, '1141a87fa88a'],
  'shadcn.breadcrumb': [2, 'eb8f503f7a3e'],
  'shadcn.bubble': [3, '52b61cc71c6c'],
  'shadcn.button': [3, 'b9f45e246b98'],
  'shadcn.button-group': [2, '39ed8302c196'],
  'shadcn.carousel': [1, 'bce56a0a9ab5'],
  'shadcn.card': [3, '7cb980700fd3'],
  'shadcn.checkbox': [2, '604ae46444cc'],
  'shadcn.collapsible': [2, 'b0845a3b7e9d'],
  'shadcn.dialog': [4, '3e04c00de7eb'],
  'shadcn.drawer': [1, '8ab8ea90a328'],
  'shadcn.empty': [2, '6813500d6459'],
  'shadcn.field': [2, 'b2ae19161321'],
  'shadcn.field-layout': [2, '3d5c4ca5a2f6'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [3, '9beee0eec832'],
  'shadcn.input': [2, 'a4f0895f72d0'],
  'shadcn.input-group': [2, '89cce1f4a436'],
  'shadcn.item': [2, '9070cfa43221'],
  'shadcn.item-group': [2, 'f6a0d8aec2f9'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.marker': [1, '7287437bab42'],
  'shadcn.menubar': [1, '79d2ca4cfb03'],
  'shadcn.message': [4, 'aeeda6a05607'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [3, '37c9984a3fa7'],
  'shadcn.spinner': [3, '33e32f383dc8'],
  'shadcn.progress': [2, '067bfdb9443f'],
  'shadcn.navigation-menu': [1, '910f594c4181'],
  'shadcn.popover': [1, 'ccf68c2e88eb'],
  'shadcn.hover-card': [1, '6a5b5dca0681'],
  'shadcn.tooltip': [1, '2aec292a1ddf'],
  'shadcn.dropdown-menu': [1, 'a0d78dea85d9'],
  'shadcn.radio-group': [2, 'd7e8554857ad'],
  'shadcn.native-select': [2, '8bf23f61ea39'],
  'shadcn.pagination': [2, '42833a0e850f'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [2, '8637480799eb'],
  'shadcn.sonner': [1, 'c404ad195c86'],
  'shadcn.table': [2, '044ffacf557a'],
  'shadcn.textarea': [2, '0390cdc85dd3'],
  'shadcn.toast': [1, '0aee664ef824'],
  'shadcn.trace': [1, '18c13011c83c'],
  'shadcn.code-block': [1, 'd30975a8bd29'],
  'shadcn.questionnaire': [1, '74af714d06df'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, '37956905d600'],
  'shadcn.toggle': [1, 'cbd3c95ed12a'],
  'shadcn.toggle-group': [1, '079f14f13773'],
  'shadcn.chart-area-default': [1, '215026f52780'],
  'shadcn.chart-bar-multiple': [1, 'ffd24a6a70fd'],
  'shadcn.chart-line-dots': [1, 'ae6c0116c5f1'],
  'shadcn.chart-pie-donut-text': [1, '7cccc437c15f'],
  'shadcn.chart-radar-default': [1, 'c938dc3e88ed'],
  'shadcn.chart-radial-simple': [1, 'ae3e7b81ab85'],
  'shadcn.chart-tooltip-default': [1, 'ea9f52764181'],
  'shadcn.chart-bar-default': [1, '83209c7dedb0'],
  'shadcn.chart-line-default': [1, 'b95f29860914'],
  'shadcn.chart-pie-donut': [1, 'a9005bd6cfb3'],
  'shadcn.chart-pie-simple': [1, 'fd7c136d51a4'],
  'shadcn.chart-pie-separator-none': [1, 'f9613925f9f1'],
  'shadcn.chart-bar-label': [1, '1cee93370e61'],
  'shadcn.chart-line-label': [1, 'ee94f57ea607'],
  'shadcn.chart-tooltip-indicator-line': [1, '9b98d4977f50'],
  'shadcn.chart-tooltip-indicator-none': [1, '4e55f57419dc'],
  'shadcn.chart-tooltip-label-none': [1, 'ba2ca866b5ed'],
  'shadcn.chart-tooltip-label-custom': [1, '0b426643caeb'],
  'shadcn.chart-tooltip-label-formatter': [1, 'aedc36f9e709'],
  'shadcn.chart-pie-legend': [1, '917d937d6a24'],
  'shadcn.chart-pie-label': [1, '27d9f974de05'],
  'shadcn.chart-pie-label-custom': [1, 'f012c3d2c9d7'],
  'shadcn.chart-pie-label-list': [1, '170a1dbbed44'],
  'shadcn.chart-bar-stacked': [1, '05647a3e540e'],
  'shadcn.chart-line-label-custom': [1, '08d691cfd2dc'],
  'shadcn.chart-area-linear': [1, 'd2ef2e2f206c'],
  'shadcn.chart-area-step': [1, 'a4721177c85f'],
  'shadcn.chart-line-linear': [1, 'c6f144b4c864'],
  'shadcn.chart-line-step': [1, 'a22d0a2e4891'],
  'shadcn.chart-line-multiple': [1, '3d94339bf215'],
  'shadcn.chart-area-stacked': [1, 'ba36aff1d6e2'],
  'shadcn.chart-area-stacked-expand': [1, '9770d2a7a25a'],
  'shadcn.chart-area-gradient': [1, '5baba85efa72'],
  'shadcn.chart-area-legend': [1, '2e72ffadcfdd'],
  'shadcn.chart-bar-active': [1, '32100be33bee'],
  'shadcn.chart-bar-negative': [1, 'e065963b37af'],
  'shadcn.chart-line-dots-colors': [1, 'e778167a8ea4'],
  'shadcn.chart-bar-horizontal': [1, 'd23b35bba639'],
  'shadcn.chart-bar-mixed': [1, '54c7eb08d0d1'],
  'shadcn.chart-bar-label-custom': [1, '78f9d28fab34'],
  'shadcn.chart-area-axes': [1, 'ddcc41897d73'],
  'shadcn.chart-radar-grid-none': [1, '2e50b505d878'],
  'shadcn.chart-radar-grid-circle': [1, '7a572d8cf8ab'],
  'shadcn.chart-radar-grid-circle-fill': [1, '8dfb9535a54d'],
  'shadcn.chart-radar-grid-circle-no-lines': [1, '64d115abea81'],
  'shadcn.chart-radar-grid-custom': [1, 'e5e62549528c'],
  'shadcn.chart-radar-grid-fill': [1, '4b3df7108d57'],
  'shadcn.chart-radar-dots': [1, '85bd7d4a9fad'],
  'shadcn.chart-radar-lines-only': [1, 'eabad85e92be'],
  'shadcn.chart-radar-multiple': [1, '9b0e7fd6b62b'],
  'shadcn.chart-radar-legend': [1, 'ee08c07cd381'],
  'shadcn.chart-radar-icons': [1, 'bc0c3f91c92e'],
  'shadcn.chart-radar-label-custom': [1, 'b4517bb00e8d'],
  'shadcn.chart-radar-radius': [1, 'fcd08f151caf'],
  'shadcn.chart-radial-grid': [1, '62747a41d118'],
  'shadcn.chart-radial-label': [1, '73228152bde8'],
  'shadcn.chart-radial-text': [1, '7799dd33a402'],
  'shadcn.chart-radial-shape': [1, '4bd9edddb21f'],
  'shadcn.chart-radial-stacked': [1, '5894ee5f4f35'],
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
