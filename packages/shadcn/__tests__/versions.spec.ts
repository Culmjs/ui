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
  'shadcn.accordion': [4, '689e52baed0e'],
  'shadcn.alert': [1, '97f91d7f571c'],
  'shadcn.alert-dialog': [4, 'b8d8074dbc88'],
  'shadcn.aspect-ratio': [1, '123c1c74a435'],
  'shadcn.attachment': [4, '8b2c922b4f80'],
  'shadcn.attachment-group': [3, 'a1b16ee8bd9d'],
  'shadcn.avatar': [2, 'ab1c5e50e978'],
  'shadcn.avatar-group': [1, '2a6600376266'],
  'shadcn.badge': [2, '1e2a41bbd9d0'],
  'shadcn.breadcrumb': [2, 'eb8f503f7a3e'],
  'shadcn.bubble': [3, 'e3bed9b20a71'],
  'shadcn.button': [3, 'c484a4e7e602'],
  'shadcn.button-group': [2, 'ae62b79bb37c'],
  'shadcn.carousel': [1, 'f0291463dd12'],
  'shadcn.card': [3, 'fd89de72666b'],
  'shadcn.checkbox': [2, '5f7b0df32772'],
  'shadcn.collapsible': [2, '261ace1181e1'],
  'shadcn.dialog': [4, '1ecc0abc9b27'],
  'shadcn.drawer': [1, '5e25c916b297'],
  'shadcn.empty': [2, '19a80131b4b4'],
  'shadcn.field': [2, '7408993623ac'],
  'shadcn.field-layout': [2, '6513acfe1193'],
  'shadcn.field-separator': [1, 'd406d500d724'],
  'shadcn.field-text': [1, '4316d4761a59'],
  'shadcn.form': [3, 'a756820dc7ab'],
  'shadcn.input': [2, 'dcb14b2eba53'],
  'shadcn.input-group': [2, '1cd4fc25bc47'],
  'shadcn.item': [2, '21474085f864'],
  'shadcn.item-group': [2, '1159340edd24'],
  'shadcn.label': [1, 'd13f58dbd2a4'],
  'shadcn.kbd': [1, '6dc70e270a31'],
  'shadcn.marker': [1, '7287437bab42'],
  'shadcn.menubar': [1, '968383a85e96'],
  'shadcn.message': [4, '5df2d643d2b1'],
  'shadcn.separator': [1, '1e6cfa0b39e8'],
  'shadcn.skeleton': [3, '37c9984a3fa7'],
  'shadcn.spinner': [3, '33e32f383dc8'],
  'shadcn.progress': [2, '7893b8a86d25'],
  'shadcn.navigation-menu': [1, 'bf6f8695cf32'],
  'shadcn.popover': [1, '500e3f4bdfb9'],
  'shadcn.hover-card': [1, '68415981e3e8'],
  'shadcn.tooltip': [1, 'd83c03cbe85f'],
  'shadcn.dropdown-menu': [1, 'd2e0b47f47b4'],
  'shadcn.radio-group': [2, '20113e8fdcd4'],
  'shadcn.native-select': [2, '1c87b5f94fa0'],
  'shadcn.pagination': [2, '0528525fedef'],
  'shadcn.slider': [1, 'b3333fb442ce'],
  'shadcn.switch': [2, 'e8033a36e972'],
  'shadcn.sonner': [1, '5ff374a7f5c9'],
  'shadcn.table': [2, '87c6324fb6c8'],
  'shadcn.textarea': [2, '5176127ecd4c'],
  'shadcn.toast': [1, '2faee8ac66dd'],
  'shadcn.trace': [1, '18c13011c83c'],
  'shadcn.code-block': [1, '2184136a77aa'],
  'shadcn.questionnaire': [1, 'c16b118156db'],
  'shadcn.typography': [1, 'cd5548e76ad4'],
  'shadcn.tabs': [1, 'e005b7826d34'],
  'shadcn.toggle': [1, 'f1b54caf8c97'],
  'shadcn.toggle-group': [1, '6b98bab6aa18'],
  'shadcn.chart-area-default': [1, 'fd673507105f'],
  'shadcn.chart-bar-multiple': [1, 'd8f0ef97fdbd'],
  'shadcn.chart-line-dots': [1, '08e9dda8d4ee'],
  'shadcn.chart-pie-donut-text': [1, '35b74f695506'],
  'shadcn.chart-radar-default': [1, 'd250be697325'],
  'shadcn.chart-radial-simple': [1, '62496a10197f'],
  'shadcn.chart-tooltip-default': [1, '16693a5fccae'],
  'shadcn.chart-bar-default': [1, '066e214305ca'],
  'shadcn.chart-line-default': [1, '3bbf5f2e6f3e'],
  'shadcn.chart-pie-donut': [1, 'fe8609a8a1a5'],
  'shadcn.chart-pie-simple': [1, 'a9fedfa9d34d'],
  'shadcn.chart-pie-separator-none': [1, 'a091fcfc0847'],
  'shadcn.chart-bar-label': [1, '0c6d3d696013'],
  'shadcn.chart-line-label': [1, '2ce965c6eef3'],
  'shadcn.chart-tooltip-indicator-line': [1, '838daf6f0a16'],
  'shadcn.chart-tooltip-indicator-none': [1, '4fbf49153032'],
  'shadcn.chart-tooltip-label-none': [1, 'afa42a7d2df0'],
  'shadcn.chart-tooltip-label-custom': [1, 'a065aea7afbd'],
  'shadcn.chart-tooltip-label-formatter': [1, '76de76d45b9d'],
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
