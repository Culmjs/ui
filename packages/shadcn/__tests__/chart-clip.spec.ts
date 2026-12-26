// The clip of a line or area card is a layer of a state that is always `on` (chart-parts.ts CLIP): it holds only while nothing on the card can change that state.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRegistry, insertBlock } from '@culmjs/core'
import ui from '../src/index.ts'

// the two places that may say it: the card's own state, and the layer that state holds
const OWN = [{ name: 'clip', values: 'on-off', initial: 'on' }, { state: 'clip', is: 'on', decl: { overflow: 'clip' } }].map((o) => JSON.stringify(o))

test('no control and no setting of any chart card names the state `clip`', () => {
  const r = createRegistry()
  r.use(ui)
  let clipped = 0
  for (const block of ui.blocks!.filter((b) => b.id.startsWith('shadcn.chart-'))) {
    for (const variant of Object.keys((block as any).variants ?? { default: 0 })) {
      const root = (insertBlock(r, block.id, variant, 'x') as any).root
      if (root.state?.some((s: any) => s.name === 'clip')) clipped++
      // whatever names a state is a string: a trigger's `set`, `toggle` or `step`, a control's prop, a setting's path or value. The tree as inserted and the block with its variants and settings (`overflow: 'clip'` is the one other use of the word)
      const rest = JSON.stringify([root, block], (k, v) => (k.endsWith('overflow') || (v && typeof v === 'object' && OWN.includes(JSON.stringify(v))) ? undefined : v))
      assert.deepEqual(rest.match(/.{0,120}[".]clip\\?".{0,60}/g), null, `${block.id} ${variant}`)
    }
  }
  assert.ok(clipped >= 10, `only ${clipped} chart cards clip`)
})
