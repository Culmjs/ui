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
  nova: { 'shadcn.button': { 2: 'b8507358a1d3', 3: '5e24d6e32d54' }, 'shadcn.card': { 2: '5cbcba1830d5', 3: '7fc08d12b2ba' }, 'shadcn.kbd': { 1: '6dc70e270a31' }, 'shadcn.field': { 2: '7f446f2d8afb' }, 'shadcn.input': { 2: '2f80f0a13826' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: '7724cf406025' }, 'shadcn.textarea': { 2: '33510ff73df6' }, 'shadcn.accordion': { 4: '8237dff972cf' }, 'shadcn.field-separator': { 1: 'd406d500d724' }, 'shadcn.field-text': { 1: 'a952bed64182' }, 'shadcn.table': { 2: '87c6324fb6c8' }, 'shadcn.typography': { 1: 'cd5548e76ad4' }, 'shadcn.carousel': { 1: '39daf8401d2f' }, 'shadcn.sonner': { 1: 'fd1f5aee9c73' }, 'shadcn.toast': { 1: 'faa931b9ea99' }, 'shadcn.attachment': { 4: 'd25a58367ad2' }, 'shadcn.attachment-group': { 3: '62573039a2aa' }, 'shadcn.bubble': { 3: 'c56188022272' }, 'shadcn.message': { 3: '058530a7ae6b' }, 'shadcn.checkbox': { 2: '9da69f00fc7d' }, 'shadcn.radio-group': { 2: 'be0a19a10532' }, 'shadcn.slider': { 1: 'd905021e2b73' }, 'shadcn.switch': { 2: 'bf69f466be20' }, 'shadcn.alert-dialog': { 4: '13dfbad3b3fe' }, 'shadcn.dialog': { 4: 'ab8a9328b008' }, 'shadcn.field-layout': { 2: '5f53a1a70a73' }, 'shadcn.form': { 3: '486bfe92ba64' }, 'shadcn.input-group': { 2: '7e981c83cc75' } },
  rhea: { 'shadcn.button': { 2: '998031453a2a', 3: '957edec01636' }, 'shadcn.card': { 2: '68f22cdece83', 3: '5d49527aa168' }, 'shadcn.kbd': { 1: 'c7a168a565d0' }, 'shadcn.field': { 2: '2f676cf642d8' }, 'shadcn.input': { 2: 'a472fe9830ea' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: 'cd117e74b9fc' }, 'shadcn.textarea': { 2: '1d458a937260' }, 'shadcn.accordion': { 4: '48099483d167' }, 'shadcn.field-separator': { 1: 'd406d500d724' }, 'shadcn.field-text': { 1: '4316d4761a59' }, 'shadcn.table': { 2: '87c6324fb6c8' }, 'shadcn.typography': { 1: 'cd5548e76ad4' }, 'shadcn.carousel': { 1: 'df5ed32e092c' }, 'shadcn.sonner': { 1: '786d92fef41b' }, 'shadcn.toast': { 1: 'd4f0b5667219' }, 'shadcn.attachment': { 4: '3d954cc9a645' }, 'shadcn.attachment-group': { 3: '7ccc557f16f5' }, 'shadcn.bubble': { 3: 'cc22af1fc651' }, 'shadcn.message': { 3: 'fa038ca385ee' }, 'shadcn.checkbox': { 2: '79214dec235e' }, 'shadcn.radio-group': { 2: 'd4cb1a218b60' }, 'shadcn.slider': { 1: '7b023d76bda9' }, 'shadcn.switch': { 2: '70b8f001a766' }, 'shadcn.alert-dialog': { 4: 'd546096cd929' }, 'shadcn.dialog': { 4: '6004a37980ea' }, 'shadcn.field-layout': { 2: 'fdc3911df050' }, 'shadcn.form': { 3: 'a94b10384dc1' }, 'shadcn.input-group': { 2: '82ca8873446b' } },
}

export const DEFINITIONS: Record<StyleName, Record<string, string>> = {
  'new-york': { 'shadcn.accordion': 'fe3297b50771', 'shadcn.attachment': '3c48759a08a4', 'shadcn.attachment-group': '3077f7f85b1c', 'shadcn.bubble': '9ce0b650eb67', 'shadcn.button': '9f60337d839a', 'shadcn.card': '8affceaaa6b0', 'shadcn.carousel': '53a93620825c', 'shadcn.checkbox': '21d4058b7128', 'shadcn.sonner': '62b6220983ff', 'shadcn.toast': '665db4f02a7f', 'shadcn.field': '77447316e553', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': 'b7c0960d17c6', 'shadcn.input': '88514ecb79d9', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '03a252817b78', 'shadcn.native-select': 'c9addc0c63d6', 'shadcn.radio-group': 'ecfe8f1ed912', 'shadcn.slider': '75495eb04745', 'shadcn.switch': 'aee032d20ef1', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '1af3d8a6bcc6', 'shadcn.alert-dialog': '3bc1511b5c7f', 'shadcn.dialog': 'adc9e7407ab1', 'shadcn.field-layout': 'b4eb4879ff44', 'shadcn.form': 'aa764bdd07d6', 'shadcn.input-group': '41b50f1ff9f8' },
  nova: { 'shadcn.accordion': 'bcb3aa483d48', 'shadcn.attachment': 'bd34b997bbe5', 'shadcn.attachment-group': '898d10063c57', 'shadcn.bubble': 'eb89601b2af5', 'shadcn.button': '4c207002fef6', 'shadcn.card': 'eb348d5b4a6d', 'shadcn.carousel': '90e772c19445', 'shadcn.checkbox': '72a3a6c6cbe4', 'shadcn.sonner': 'd78f44909285', 'shadcn.toast': '6ecdad537502', 'shadcn.field': '37b19c2955d5', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': '0d13893d0720', 'shadcn.input': '112adc481fb2', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '8dd7d6e59106', 'shadcn.native-select': '3fa3d963e162', 'shadcn.radio-group': '3497ef6a2ab1', 'shadcn.slider': '8e8243d59865', 'shadcn.switch': '1aa81f2c3897', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '27054552b502', 'shadcn.alert-dialog': '54fb4a8f36cb', 'shadcn.dialog': '21c15964ef70', 'shadcn.field-layout': '349f39a10a27', 'shadcn.form': '87da3f06ec9b', 'shadcn.input-group': '7686862f7cbb' },
  rhea: { 'shadcn.accordion': 'df7eaf4c7a8a', 'shadcn.attachment': 'b2c6087b2f7d', 'shadcn.attachment-group': 'e694a26070f6', 'shadcn.bubble': '1bb99dadfa9a', 'shadcn.button': '5aa42299f0a3', 'shadcn.card': '33b79e0bd367', 'shadcn.carousel': 'c9d42e129756', 'shadcn.checkbox': 'a3290dac4901', 'shadcn.sonner': '4472d840ddc5', 'shadcn.toast': '3078e01571f1', 'shadcn.field': '18b072618e74', 'shadcn.field-separator': '7046403dcf7e', 'shadcn.field-text': 'b7c0960d17c6', 'shadcn.input': 'c0b73ca5ab8d', 'shadcn.kbd': 'baffe8789445', 'shadcn.label': '9233db9d48c7', 'shadcn.message': '18cec19203a9', 'shadcn.native-select': 'a7ad3ea0308f', 'shadcn.radio-group': '029292a24df4', 'shadcn.slider': '1b6a25d7a6c2', 'shadcn.switch': '17bb21ab249f', 'shadcn.table': 'f949a086eeb8', 'shadcn.typography': 'e42626b47ce9', 'shadcn.textarea': '6a93b6582fff', 'shadcn.alert-dialog': '6266fa81b2f2', 'shadcn.dialog': '13a182c8b475', 'shadcn.field-layout': '876d0c8c9cc4', 'shadcn.form': '6afedee4d5dc', 'shadcn.input-group': 'f3a6db85aac2' },
}

// W1.B: 26 Looks (was 5) and Nova's and Rhea's colours per Look: every plug-in moves, New York's with no block version bump (the blocks and their trees are untouched; a site keeps the Look it stored, so no site changes).
export const PLUGINS: Record<StyleName, string> = { 'new-york': 'd0e921efa8d9', nova: '8fffd3e8e3c3', rhea: 'f26e8b308005' }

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
