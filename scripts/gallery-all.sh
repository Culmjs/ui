#!/usr/bin/env bash
# Stitch the built gallery into <out>/dist/all.html: every block page in an iframe sized to its content, under a sticky nav of anchors.
# Run after `culm build` in <out>, and serve <out>/dist over http (all.html reads and clicks inside its same-origin frames; a file:// page cannot).
# The pages named *-open-* hold one closed dialog: all.html clicks its trigger after load, because core has no static open dialog (see scripts/gallery.mts).
set -euo pipefail
out=${1:?usage: gallery-all.sh <outDir>}
dist=$out/dist
[ -d "$dist" ] || { echo "no $dist: run culm build in $out first" >&2; exit 1; }
nav='' frames=''
for index in "$dist"/*/index.html; do
  name=$(basename "$(dirname "$index")")
  open='' min=0
  if [[ $name == *-open-* ]]; then open=' data-open' min=720; fi # a modal dialog fills its page
  nav+="<a href=\"#$name\">$name</a>"
  frames+="<section id=\"$name\"><h2>$name</h2><iframe src=\"$name/index.html\" title=\"$name\"$open style=\"min-height:${min}px\"></iframe></section>"
done
cat >"$dist/all.html" <<HTML
<!doctype html><meta charset=utf-8><title>shadcn blocks, all pages</title>
<style>body{margin:0;font:14px system-ui,sans-serif}nav{max-height:72px;overflow-y:auto;position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:4px 12px;padding:8px 12px;background:#fff;border-bottom:1px solid #ddd}
section{border-bottom:4px solid #ddd}h2{margin:0;padding:8px 12px;font-size:13px;background:#f4f4f5}iframe{display:block;width:100%;border:0;height:100px}</style>
<nav>$nav</nav>$frames
<script>
// the nav wraps to more lines on a narrow window: an anchor lands below it, whatever its height
const nav = document.querySelector("nav")
new ResizeObserver(() => { document.documentElement.style.scrollPaddingTop = nav.offsetHeight + "px" }).observe(nav)
for (const f of document.querySelectorAll("iframe")) f.addEventListener("load", () => {
  try {
    const d = f.contentDocument
    if (f.hasAttribute("data-open")) d.querySelector("main button").click()
    new ResizeObserver(() => { f.style.height = Math.ceil(d.body.getBoundingClientRect().height) + "px" }).observe(d.body)
  } catch (e) { console.warn(f.title, "not sized: serve dist over http", e) }
})
</script>
HTML
echo "$dist/all.html: $(grep -o '<iframe' "$dist/all.html" | wc -l | tr -d ' ') pages"
