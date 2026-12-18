#!/usr/bin/env bash
# Stitch the built gallery into <out>/dist/all.html: every block page in an iframe sized to its content, under a sticky nav of anchors.
# A frame loads when its section scrolls into view (data-src, set by an IntersectionObserver), so a load motion plays in front of the reader, and each heading has a replay button that reloads its frame.
# Run after `culm build` in <out>, and serve <out>/dist over http on loopback only, e.g. python3 -m http.server 8765 --bind 127.0.0.1 (all.html reads and clicks inside its same-origin frames; a file:// page cannot).
# The pages named *-open-* hold one closed dialog: all.html clicks its trigger after load, because core has no static open dialog (see scripts/gallery.mts).
set -euo pipefail
out=${1:?usage: gallery-all.sh <outDir>}
dist=$out/dist
[ -d "$dist" ] || { echo "no $dist: run culm build in $out first" >&2; exit 1; }
# Order: a block's closed page, its further closed pages (name-2), then its open pages (name-open-1, -2, ... in number order, not text order). The nav has one anchor per block.
keys=$(for index in "$dist"/*/index.html; do
  name=$(basename "$(dirname "$index")")
  if [[ $name =~ ^(.*)-open-([0-9]+)$ ]]; then echo "${BASH_REMATCH[1]} 1 ${BASH_REMATCH[2]} $name"
  elif [[ $name =~ ^(.*)-([0-9]+)$ ]]; then echo "${BASH_REMATCH[1]} 0 ${BASH_REMATCH[2]} $name"
  else echo "$name 0 1 $name"; fi
done | LC_ALL=C sort -k1,1 -k2,2n -k3,3n)
nav='' frames='' last=''
while read -r block _ _ name; do
  open='' min=0
  if [[ $name == *-open-* ]]; then open=' data-open' min=720; fi # a modal dialog fills its page
  if [[ $block != "$last" ]]; then nav+="<a href=\"#$name\">$block</a>"; last=$block; fi
  frames+="<section id=\"$name\"><h2>$name <button type=button>replay</button></h2><iframe data-src=\"$name/index.html\" title=\"$name\"$open style=\"min-height:${min}px\"></iframe></section>"
done <<<"$keys"
cat >"$dist/all.html" <<HTML
<!doctype html><meta charset=utf-8><title>shadcn blocks, all pages</title>
<style>body{margin:0;font:14px system-ui,sans-serif}nav{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:4px 12px;padding:8px 12px;background:#fff;border-bottom:1px solid #ddd}
section{border-bottom:4px solid #ddd}h2{margin:0;padding:8px 12px;font-size:13px;background:#f4f4f5}h2 button{margin-left:8px;font:inherit;font-size:12px;cursor:pointer}iframe{display:block;width:100%;border:0;height:100px}</style>
<nav>$nav</nav>$frames
<script>
// the nav wraps to more lines on a narrow window: an anchor lands below it, whatever its height
const nav = document.querySelector("nav")
new ResizeObserver(() => { document.documentElement.style.scrollPaddingTop = nav.offsetHeight + "px" }).observe(nav)
const load = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.src = e.target.dataset.src; load.unobserve(e.target) }
})
for (const f of document.querySelectorAll("iframe")) {
  f.addEventListener("load", () => {
    try {
      const d = f.contentDocument
      if (f.hasAttribute("data-open")) d.querySelector("main button").click()
      new ResizeObserver(() => { f.style.height = Math.ceil(d.body.getBoundingClientRect().height) + "px" }).observe(d.body)
    } catch (e) { console.warn(f.title, "not sized: serve dist over http", e) }
  })
  f.closest("section").querySelector("button").addEventListener("click", () => { if (f.src) f.contentWindow.location.reload(); else f.src = f.dataset.src })
  load.observe(f)
}
</script>
HTML
echo "$dist/all.html: $(grep -o '<iframe' "$dist/all.html" | wc -l | tr -d ' ') pages"
