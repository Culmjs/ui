// oklch -> OKLab -> linear sRGB -> gamma-encoded sRGB (Björn Ottosson's matrices, as in CSS Color 4).
const RE = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/

/** The sRGB channels (0 to 1, unclamped: a value outside is out of gamut) and the alpha (0 to 1) of an `oklch(L C H)` or `oklch(L C H / A%)` string. */
export function oklchChannels(css: string): { rgb: [number, number, number]; alpha: number } {
  const m = RE.exec(css.trim())
  if (!m) throw new Error(`not an oklch() colour: ${css}`)
  const L = Number(m[1]) / (m[2] ? 100 : 1)
  const C = Number(m[3])
  const h = ((m[4] === 'none' ? 0 : Number(m[4])) * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const [l, mm, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3)
  const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s]
  const enc = (x: number) => (Math.abs(x) <= 0.0031308 ? 12.92 * x : Math.sign(x) * (1.055 * Math.abs(x) ** (1 / 2.4) - 0.055))
  const alpha = m[5] === undefined ? 1 : Number(m[5]) / (m[6] ? 100 : 1)
  return { rgb: lin.map(enc) as [number, number, number], alpha }
}

const hex2 = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')

/** The nearest 8-bit sRGB hex of an oklch colour; out-of-gamut channels are clamped. An alpha (from `/ N%`, times `opacity` percent) other than 1 becomes an 8-digit hex. */
export function oklchToHex(css: string, opacity = 100): `#${string}` {
  const { rgb, alpha } = oklchChannels(css)
  const a = (alpha * opacity) / 100
  return `#${rgb.map(hex2).join('')}${a === 1 ? '' : hex2(a)}`
}
