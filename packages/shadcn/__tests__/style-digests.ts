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
  nova: { 'shadcn.button': { 2: 'b8507358a1d3', 3: '5e24d6e32d54' }, 'shadcn.card': { 2: '5cbcba1830d5', 3: '7fc08d12b2ba' }, 'shadcn.kbd': { 1: '6dc70e270a31' }, 'shadcn.field': { 2: '7f446f2d8afb' }, 'shadcn.input': { 2: '2f80f0a13826' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: '7724cf406025' }, 'shadcn.textarea': { 2: '33510ff73df6' }, 'shadcn.accordion': { 4: '8237dff972cf' }, 'shadcn.button-group': { 2: 'aa2fcf182b19' }, 'shadcn.collapsible': { 2: '3caa909b3ea7' }, 'shadcn.empty': { 2: '3c912e35bd57' }, 'shadcn.item': { 2: '44a0d38aafa2' }, 'shadcn.item-group': { 2: 'c1f66cbfab85' }, 'shadcn.pagination': { 2: 'b67e5859ab51' } },
  rhea: { 'shadcn.button': { 2: '998031453a2a', 3: '957edec01636' }, 'shadcn.card': { 2: '68f22cdece83', 3: '5d49527aa168' }, 'shadcn.kbd': { 1: 'c7a168a565d0' }, 'shadcn.field': { 2: '2f676cf642d8' }, 'shadcn.input': { 2: 'a472fe9830ea' }, 'shadcn.label': { 1: 'd13f58dbd2a4' }, 'shadcn.native-select': { 2: 'cd117e74b9fc' }, 'shadcn.textarea': { 2: '1d458a937260' }, 'shadcn.accordion': { 4: '48099483d167' }, 'shadcn.button-group': { 2: '98dfccd189bd' }, 'shadcn.collapsible': { 2: 'ff1ab6dd4b68' }, 'shadcn.empty': { 2: 'db14a84768e3' }, 'shadcn.item': { 2: '50fc875a044b' }, 'shadcn.item-group': { 2: 'a6d40ceedfb6' }, 'shadcn.pagination': { 2: '3c0a2f6f9e73' } },
}

export const DEFINITIONS: Record<StyleName, Record<string, string>> = {
  'new-york': { 'shadcn.accordion': 'fe3297b50771', 'shadcn.button': '9f60337d839a', 'shadcn.card': '8affceaaa6b0', 'shadcn.field': '77447316e553', 'shadcn.input': '88514ecb79d9', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.native-select': 'c9addc0c63d6', 'shadcn.textarea': '1af3d8a6bcc6', 'shadcn.button-group': '86182f5c7058', 'shadcn.collapsible': 'c1ab9398dfe9', 'shadcn.empty': '2ecd13dad1a1', 'shadcn.item': 'bc7cf3138309', 'shadcn.item-group': '7b307867ca3e', 'shadcn.pagination': 'a4f1ee5d0279' },
  nova: { 'shadcn.accordion': 'bcb3aa483d48', 'shadcn.button': '4c207002fef6', 'shadcn.card': 'eb348d5b4a6d', 'shadcn.field': '37b19c2955d5', 'shadcn.input': '112adc481fb2', 'shadcn.kbd': 'fecc98b8ac3d', 'shadcn.label': '9233db9d48c7', 'shadcn.native-select': '3fa3d963e162', 'shadcn.textarea': '27054552b502', 'shadcn.button-group': 'fbf355bfb66f', 'shadcn.collapsible': '93746da4f3da', 'shadcn.empty': '80e918ee62e6', 'shadcn.item': '455257fbfae6', 'shadcn.item-group': 'e8dbad378c06', 'shadcn.pagination': 'fd84f0e89f69' },
  rhea: { 'shadcn.accordion': 'df7eaf4c7a8a', 'shadcn.button': '5aa42299f0a3', 'shadcn.card': '33b79e0bd367', 'shadcn.field': '18b072618e74', 'shadcn.input': 'c0b73ca5ab8d', 'shadcn.kbd': 'baffe8789445', 'shadcn.label': '9233db9d48c7', 'shadcn.native-select': 'a7ad3ea0308f', 'shadcn.textarea': '6a93b6582fff', 'shadcn.button-group': '45b297cfffdf', 'shadcn.collapsible': 'fa05840fb47c', 'shadcn.empty': '0f3851f80b1a', 'shadcn.item': '5bcc7b0043c2', 'shadcn.item-group': '55c813bc1f72', 'shadcn.pagination': '59ac07508204' },
}

// W1.B: 26 Looks (was 5) and Nova's and Rhea's colours per Look: every plug-in moves, New York's with no block version bump (the blocks and their trees are untouched; a site keeps the Look it stored, so no site changes).
export const PLUGINS: Record<StyleName, string> = { 'new-york': '5df37be773e8', nova: 'd5e07a64bf06', rhea: '802b34a85bdb' }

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
