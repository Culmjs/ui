import type { BlockDef } from '@culmjs/core'
import { c, TRANSPARENT } from '../palette.ts'
import { sliderValues } from '../styles/tick.ts'
import type { StyleName } from '../styles/index.ts'
import { mergedLayers, TIER, tickSettings, tickTree, type TickLayers } from './tick.ts'

const number = (key: string, label: string, also: string[] = []): NonNullable<BlockDef['settings']>[number] => ({ key, label, type: 'number', actions: [key, ...also].map((p) => ({ do: 'set' as const, path: p === key ? `$root.props.${key}` : p })) })

// shadcn.slider: shadcn v4 (new-york) slider.tsx at c666d3cf: a Radix slider of a 6 px track (h-1.5, bg-muted), a primary range and a 16 px thumb (size-4, border-primary, bg-white, shadow-sm). Here a core field with `input: range`, drawn from its own style (core 1.7):
// the track is the control (`input.height`) and the thumb its `mark`. Core draws no filled range, so the track is a hard-stop gradient (primary up to the value, the track colour after it) that the `value` setting moves:
// it is static (a drag does not move it) and right only for min 0 and max 100 (gap slider-live-fill). The thumb has a fixed 2 px brand ring in core: gap slider-thumb (SOURCE.md).
export function sliderKit(style: StyleName): BlockDef {
  const v = sliderValues[style]
  // a stop takes an alpha of its own (a colour with an alpha, core 1.11, is not read there)
  const track = typeof v.trackFill === 'object' && 'alpha' in v.trackFill ? { color: { style: v.trackFill.style }, alpha: v.trackFill.alpha } : { color: v.trackFill }
  const layers: TickLayers = {
    base: {
      size: 14,
      lineHeight: 1,
      weight: 500,
      appearance: 'none',
      // the bg is cleared: core's range has a track colour of its own that an alpha stop (rhea's bg-input/90) would show through
      input: { bg: TRANSPARENT, height: v.track, radius: 999 },
      gradient: { angle: 90, stops: [{ color: c('primary'), at: 0 }, { color: c('primary'), at: 50 }, { ...track, at: 50 }, { ...track, at: 100 }] },
      mark: { color: v.thumbFill, size: v.thumb },
    },
    disabled: { opacity: 0.5 },
  }
  return {
    id: 'shadcn.slider',
    version: 1,
    name: 'Slider',
    category: 'forms',
    guide: `A range input, one thumb: a ${v.track} px track and a ${v.thumb} px thumb drawn from its own style, as shadcn draws them (the filled part follows the Value setting, not a drag). Settings: label, value, min, max, step, posts, disabled. ${TIER} It posts its number as the form's field named in Posts as (default subject).`,
    looks: [tickTree('default', 'Slider', { input: 'range', label: 'Volume', min: 0, max: 100, step: 1, value: 50 }, mergedLayers(layers))],
    settings: [{ ...tickSettings()[0] }, number('value', 'Value', ['$root.style.base.gradient.stops.1.at', '$root.style.base.gradient.stops.2.at']), number('min', 'Min'), number('max', 'Max'), number('step', 'Step'), ...tickSettings().slice(2)],
  }
}

export const sliderBlock: BlockDef = sliderKit('new-york')
