import type { BlockDef } from '@culmjs/core'
import { sliderValues } from '../styles/tick.ts'
import type { StyleName } from '../styles/index.ts'
import { mergedLayers, TIER, tickSettings, tickTree, type TickLayers } from './tick.ts'

const number = (key: string, label: string): NonNullable<BlockDef['settings']>[number] => ({ key, label, type: 'number', actions: [{ do: 'set', path: `$root.props.${key}` }] })

// shadcn.slider: shadcn v4 (new-york) slider.tsx at c666d3cf: a Radix slider of a 6 px track (h-1.5, bg-muted), a primary range and a 16 px thumb (size-4, border-primary, bg-white, shadow-sm). Here a core field with `input: range`, drawn from its own style (core 1.7):
// the track is the control (`input.height`, `input.bg`) and the thumb its `mark`. Core draws no filled range and gives the thumb a 2 px brand ring: gaps range-fill and slider-thumb (SOURCE.md).
export function sliderKit(style: StyleName): BlockDef {
  const v = sliderValues[style]
  const layers: TickLayers = {
    base: {
      size: 14,
      lineHeight: 1,
      weight: 500,
      appearance: 'none',
      input: { bg: v.trackFill, height: v.track, radius: 999 },
      mark: { color: v.thumbFill, size: v.thumb },
    },
    disabled: { opacity: 0.5 },
  }
  return {
    id: 'shadcn.slider',
    version: 1,
    name: 'Slider',
    category: 'forms',
    guide: `A range input, one thumb: a ${v.track} px track and a ${v.thumb} px thumb drawn from its own style, as shadcn draws them (core draws no filled part). Settings: label, value, min, max, step, posts, disabled. ${TIER} It posts its number as the form's field named in Posts as (default subject).`,
    looks: [tickTree('default', 'Slider', { input: 'range', label: 'Volume', min: 0, max: 100, step: 1, value: 50 }, mergedLayers(layers))],
    settings: [{ ...tickSettings()[0] }, number('value', 'Value'), number('min', 'Min'), number('max', 'Max'), number('step', 'Step'), ...tickSettings().slice(2)],
  }
}

export const sliderBlock: BlockDef = sliderKit('new-york')
