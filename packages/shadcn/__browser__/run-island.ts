// A page string loads no module (the gate and the popup specs shoot one): this runs a kit module in it, without core's policy. The built site under the real policy is the behaviour spec's.
import { MODULES } from '../src/islands/generated.ts'

export function runIsland(html: string, name: string): string {
  const src = `data:text/javascript,${encodeURIComponent(MODULES[name]!)}`
  const boot = `<script type="module">import mount from ${JSON.stringify(src)};for(const e of document.querySelectorAll('[data-i="shadcn-${name}"]'))mount(e,JSON.parse(e.getAttribute('data-i-c')||'{}'),{})</script>`
  return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '').replace('</body>', () => `${boot}</body>`)
}
