// What a style's converted blocks are, recorded (read by versions.spec.ts and styles.spec.ts). Not a spec: importing it runs no test.
//
// A block converted to styles (src/styles/) has one tree per style and ONE version, shared by all of them (versions.spec.ts).
// - TREES: the digest of the inserted trees of a block in a style, by block version. Add an entry when the version moves; NEVER edit an existing entry. A tree changed without a bump fails the test, and an edited
//   old entry shows in the diff of this file: that is the only way "re-recorded without a bump" can be seen.
// - DEFINITIONS: the digest of the whole block definition in a style (looks, settings, guide), so a lost variant option or a changed `choose` path fails a unit test; the trees alone do not cover the settings.
// - PLUGINS: the digest of `JSON.stringify(makePlugin(style))`. New York's moves only with a version bump of the blocks that changed and a README Migration line saying so (it is the plug-in every site runs today),
//   or, when only the Looks list grows and the Looks it already had are unchanged (looks.spec.ts pins them), with a Migration line and no bump;
//   Nova's and Rhea's are re-recorded in the commit that changes them. Record them with `node --import tsx __tests__/style-digests.ts` (prints the three tables for the current source).
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { createRegistry, insertBlock } from '@culmjs/core'
import { makePlugin } from '../src/index.ts'
import type { StyleName } from '../src/styles/index.ts'

export const TREES: Record<Exclude<StyleName, 'new-york'>, Record<string, Record<number, string>>> = {
  nova: { 'shadcn.button': { 2: 'b8507358a1d3', 3: 'dc8a1e870e40' }, 'shadcn.card': { 2: '5cbcba1830d5', 3: '941eefa5be01' }, 'shadcn.kbd': { 1: '6dc70e270a31' }, 'shadcn.field': { 2: '7f446f2d8afb' }, 'shadcn.input': { 2: '2f80f0a13826' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: '7724cf406025' }, 'shadcn.textarea': { 2: '33510ff73df6' }, 'shadcn.accordion': { 4: '8237dff972cf' }, 'shadcn.field-separator': { 1: 'd406d500d724' }, 'shadcn.field-text': { 1: 'a952bed64182' }, 'shadcn.table': { 2: '87c6324fb6c8' }, 'shadcn.typography': { 1: 'cd5548e76ad4' }, 'shadcn.carousel': { 1: '5d717bed8e9b' }, 'shadcn.sonner': { 1: 'c89cb37fa299' }, 'shadcn.toast': { 1: 'c41a77b70e04' }, 'shadcn.attachment': { 4: '52ee858375eb' }, 'shadcn.attachment-group': { 3: 'bfb1265085cb' }, 'shadcn.bubble': { 3: '2c97a8ad9a4b' }, 'shadcn.message': { 3: 'bd8094623547' }, 'shadcn.checkbox': { 2: '9da69f00fc7d' }, 'shadcn.radio-group': { 2: 'be0a19a10532' }, 'shadcn.slider': { 1: 'd905021e2b73' }, 'shadcn.switch': { 2: 'bf69f466be20' }, 'shadcn.tabs': { 1: 'b46a86ebb4c3' }, 'shadcn.toggle': { 1: '56d9ac608abf' }, 'shadcn.toggle-group': { 1: '51d3427c97f0' }, 'shadcn.alert-dialog': { 4: '9dfb6d28b7e6' }, 'shadcn.dialog': { 4: '5a7fbc5dfd9d' }, 'shadcn.field-layout': { 2: '91eb337ce0ed' }, 'shadcn.form': { 3: '4140699ab3ee' }, 'shadcn.input-group': { 2: '3ce26cc58de0' } },
  rhea: { 'shadcn.button': { 2: '998031453a2a', 3: '3a46d368b06c' }, 'shadcn.card': { 2: '68f22cdece83', 3: '0bb138afd1a1' }, 'shadcn.kbd': { 1: 'c7a168a565d0' }, 'shadcn.field': { 2: '2f676cf642d8' }, 'shadcn.input': { 2: 'a472fe9830ea' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: 'cd117e74b9fc' }, 'shadcn.textarea': { 2: '1d458a937260' }, 'shadcn.accordion': { 4: '48099483d167' }, 'shadcn.field-separator': { 1: 'd406d500d724' }, 'shadcn.field-text': { 1: '4316d4761a59' }, 'shadcn.table': { 2: '87c6324fb6c8' }, 'shadcn.typography': { 1: 'cd5548e76ad4' }, 'shadcn.carousel': { 1: '81072c89bfb7' }, 'shadcn.sonner': { 1: '3407185eaa4b' }, 'shadcn.toast': { 1: '633cf3bd66ac' }, 'shadcn.attachment': { 4: '8bdbf2d03c2f' }, 'shadcn.attachment-group': { 3: 'b9b6c63b7798' }, 'shadcn.bubble': { 3: '29942d63b162' }, 'shadcn.message': { 3: 'ab43eb10b67d' }, 'shadcn.checkbox': { 2: '79214dec235e' }, 'shadcn.radio-group': { 2: 'd4cb1a218b60' }, 'shadcn.slider': { 1: '7b023d76bda9' }, 'shadcn.switch': { 2: '70b8f001a766' }, 'shadcn.tabs': { 1: '86f3086283fc' }, 'shadcn.toggle': { 1: '3e5342966740' }, 'shadcn.toggle-group': { 1: '9c0e5d22c94c' }, 'shadcn.alert-dialog': { 4: 'ec7b23cdbf5a' }, 'shadcn.dialog': { 4: 'afe346f39488' }, 'shadcn.field-layout': { 2: 'd8bf4548c880' }, 'shadcn.form': { 3: 'a919512624ea' }, 'shadcn.input-group': { 2: 'ee96fd43cf92' } },
}

export const DEFINITIONS: Record<StyleName, Record<string, string>> = {
  'new-york': { 'shadcn.accordion': 'fe3297b50771', 'shadcn.attachment': '3c48759a08a4', 'shadcn.attachment-group': '3077f7f85b1c', 'shadcn.bubble': '9ce0b650eb67', 'shadcn.button': '9f60337d839a', 'shadcn.card': '8affceaaa6b0', 'shadcn.carousel': '53a93620825c', 'shadcn.checkbox': '21d4058b7128', 'shadcn.sonner': '62b6220983ff', 'shadcn.toast': '665db4f02a7f', 'shadcn.field': '77447316e553', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': 'b7c0960d17c6', 'shadcn.input': '88514ecb79d9', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '03a252817b78', 'shadcn.native-select': 'c9addc0c63d6', 'shadcn.radio-group': 'ecfe8f1ed912', 'shadcn.slider': '75495eb04745', 'shadcn.switch': 'aee032d20ef1', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '1af3d8a6bcc6', 'shadcn.tabs': 'f99443ede5a1', 'shadcn.toggle': 'dd1c034d2c3e', 'shadcn.toggle-group': 'dca0352f6a45', 'shadcn.alert-dialog': '3bc1511b5c7f', 'shadcn.dialog': 'adc9e7407ab1', 'shadcn.field-layout': 'b4eb4879ff44', 'shadcn.form': 'aa764bdd07d6', 'shadcn.input-group': '41b50f1ff9f8' },
  nova: { 'shadcn.accordion': 'bcb3aa483d48', 'shadcn.attachment': 'b810fdeac014', 'shadcn.attachment-group': '9bd80e26a57a', 'shadcn.bubble': '66278dd2c989', 'shadcn.button': '20edb2b04aa8', 'shadcn.card': '8db1009ee228', 'shadcn.carousel': 'f77d051e4b56', 'shadcn.checkbox': '72a3a6c6cbe4', 'shadcn.sonner': '4e2834e3675f', 'shadcn.toast': '46bc3a9e526b', 'shadcn.field': '37b19c2955d5', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': '0d13893d0720', 'shadcn.input': '112adc481fb2', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '4b92f6f97931', 'shadcn.native-select': '3fa3d963e162', 'shadcn.radio-group': '3497ef6a2ab1', 'shadcn.slider': '8e8243d59865', 'shadcn.switch': '1aa81f2c3897', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '27054552b502', 'shadcn.tabs': 'c985de0c999c', 'shadcn.toggle': 'a28d29a92ff9', 'shadcn.toggle-group': 'a07de04e61fe', 'shadcn.alert-dialog': '134dbbdcfb71', 'shadcn.dialog': 'c241467da540', 'shadcn.field-layout': '5c3f2c41e95f', 'shadcn.form': '571165b7e930', 'shadcn.input-group': '230e5f72f95c' },
  rhea: { 'shadcn.accordion': 'df7eaf4c7a8a', 'shadcn.attachment': '9b1c4e5698c9', 'shadcn.attachment-group': 'aebd20f14edf', 'shadcn.bubble': 'baa9532a215e', 'shadcn.button': '8aa9805eab2a', 'shadcn.card': '3b818391be18', 'shadcn.carousel': 'c22fc179e214', 'shadcn.checkbox': 'a3290dac4901', 'shadcn.sonner': '0b7a7b1d9106', 'shadcn.toast': 'f8bb9da89be0', 'shadcn.field': '18b072618e74', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': 'b7c0960d17c6', 'shadcn.input': 'c0b73ca5ab8d', 'shadcn.kbd': 'baffe8789445', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '8e9d62b7ada9', 'shadcn.native-select': 'a7ad3ea0308f', 'shadcn.radio-group': '029292a24df4', 'shadcn.slider': '1b6a25d7a6c2', 'shadcn.switch': '17bb21ab249f', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '6a93b6582fff', 'shadcn.tabs': 'f91d0fdb672f', 'shadcn.toggle': '8d162b213dda', 'shadcn.toggle-group': '08b80b85e1b6', 'shadcn.alert-dialog': '3eb100f994c2', 'shadcn.dialog': '3d52d66a12a5', 'shadcn.field-layout': '9adcc3b4bf7f', 'shadcn.form': '0614c638c02c', 'shadcn.input-group': '696ecb04154a' },
}

// W1.B: 26 Looks (was 5) and Nova's and Rhea's colours per Look: every plug-in moves, New York's with no block version bump (the blocks and their trees are untouched; a site keeps the Look it stored, so no site changes).
export const PLUGINS: Record<StyleName, string> = { 'new-york': '7f3211a05287', nova: 'de3f00766da5', rhea: '33b2270b3c35' }

export const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 12)

/** The tree digest of a block in a style, as versions.spec.ts takes it: every look inserted, the origin left out. */
export const treeDigest = (style: StyleName, id: string) => {
  const reg = createRegistry()
  reg.use(makePlugin(style))
  const trees = reg.block(id)!.looks.map((l) => {
    const r = insertBlock(reg, id, l.id, 'v1')
    if (!r.ok) throw new Error(`${id} ${l.id}`)
    const { origin: _origin, ...tree } = r.root
    return tree
  })
  return createHash('sha256').update(JSON.stringify(trees)).digest('hex').slice(0, 12)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { CONVERTED } = await import('../src/index.ts')
  const styles: StyleName[] = ['new-york', 'nova', 'rhea']
  console.log('DEFINITIONS', JSON.stringify(Object.fromEntries(styles.map((s) => [s, Object.fromEntries(CONVERTED.map((id) => [id, sha(makePlugin(s).blocks!.find((b) => b.id === id))]))])), null, 2))
  console.log('TREES (version: digest, per style)', JSON.stringify(Object.fromEntries(styles.filter((s) => s !== 'new-york').map((s) => [s, Object.fromEntries(CONVERTED.map((id) => [id, `${makePlugin(s).blocks!.find((b) => b.id === id)!.version}: ${treeDigest(s, id)}`]))])), null, 2))
  console.log('PLUGINS', JSON.stringify(Object.fromEntries(styles.map((s) => [s, sha(makePlugin(s))])), null, 2))
}
