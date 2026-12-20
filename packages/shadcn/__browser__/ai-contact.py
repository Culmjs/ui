#!/usr/bin/env python3
"""One contact picture per AI element: every cell of its page, shadcn's on the left and the kit's on the right, at 1x (text is readable):
1280 light and dark at rest, 834 light, 390 light and dark, and the hover and focus states where the cell has them (1280 light).
Usage: python3 -I ai-contact.py <dump folders...> <out dir>   (dumps made with CULM_SHEETS by exact-ai.rhea.spec.ts and exact-ai2.rhea.spec.ts)"""
import os, sys
from PIL import Image, ImageDraw
*dumps, out = sys.argv[1:]
os.makedirs(out, exist_ok=True)
def shots(d, key):
    a, b = os.path.join(d, key + '-ref.png'), os.path.join(d, key + '-culm.png')
    return (Image.open(a).convert('RGB'), Image.open(b).convert('RGB')) if os.path.exists(a) else None
pages = {}
for dump in dumps:
    for page in os.listdir(dump): pages.setdefault(page, []).append(os.path.join(dump, page))
for page, roots in sorted(pages.items()):
    rows = []
    for root in roots:
        for cell in sorted(os.listdir(root)):
            d = os.path.join(root, cell)
            keys = ['1280-light-rest', '1280-dark-rest', '834-light-rest', '390-light-rest', '390-dark-rest'] + [k for k in ('1280-light-hover', '1280-light-focus-visible') if os.path.exists(os.path.join(d, k + '-ref.png'))]
            for k in keys:
                s = shots(d, k)
                if s: rows.append((f'{cell}  {k}', *s))
    if not rows: continue
    G = 8
    # pages of at most 1400 px, so that a viewer does not shrink the text away
    chunks, cur, h = [], [], 0
    for r in rows:
        rh = max(r[1].height, r[2].height) + 18 + G
        if cur and h + rh > 1400: chunks.append(cur); cur, h = [], 0
        cur.append(r); h += rh
    chunks.append(cur)
    for n, chunk in enumerate(chunks, 1):
        W = max(a.width + b.width for _, a, b in chunk) + 3 * G
        H = sum(max(a.height, b.height) + 18 + G for _, a, b in chunk) + G
        im = Image.new('RGB', (W, H), (128, 128, 128)); dr = ImageDraw.Draw(im); y = G
        for label, a, b in chunk:
            dr.text((G, y), f'{label}   shadcn | kit   {a.width}x{a.height} / {b.width}x{b.height}', fill=(255, 255, 255)); y += 18
            im.paste(a, (G, y)); im.paste(b, (a.width + 2 * G, y)); y += max(a.height, b.height) + G
        name = f'{page}-{n}.png' if len(chunks) > 1 else f'{page}.png'
        im.save(os.path.join(out, name)); print(name, im.size)
