#!/usr/bin/env python3
"""Side-by-side sheets of the AI elements: shadcn's cell on the left, the kit's on the right, one state per image, scaled 2x.
Usage: CULM_SHEETS=<dump> node --import tsx --test __browser__/exact-ai.rhea.spec.ts (through chrome-slot.sh), then
       python3 -I __browser__/ai-sheets.py <dump> <out dir>
Each dump folder is <page>/<cell>/<width>-<scheme>-<state>-{ref,culm}.png (the gate's CULM_DUMP)."""
import os, sys
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
Z = 2
for page in sorted(os.listdir(src)):
    for cell in sorted(os.listdir(os.path.join(src, page))):
        d = os.path.join(src, page, cell)
        for f in sorted(os.listdir(d)):
            if not f.endswith('-ref.png'): continue
            key = f[:-8]
            a = Image.open(os.path.join(d, f)).convert('RGB'); b = Image.open(os.path.join(d, key + '-culm.png')).convert('RGB')
            a = a.resize((a.width * Z, a.height * Z), Image.NEAREST); b = b.resize((b.width * Z, b.height * Z), Image.NEAREST)
            dark = '-dark-' in key
            bg = (24, 24, 27) if dark else (255, 255, 255); fg = (250, 250, 250) if dark else (10, 10, 10)
            h = max(a.height, b.height) + 40; w = a.width + b.width + 60
            im = Image.new('RGB', (w, h), (128, 128, 128)); dr = ImageDraw.Draw(im)
            im.paste(a, (20, 30)); im.paste(b, (a.width + 40, 30))
            dr.text((20, 8), f'shadcn (radix-rhea)   {page} / {cell} / {key}', fill=(255, 255, 255)); dr.text((a.width + 40, 8), f'Culm kit   {a.width//Z}x{a.height//Z} vs {b.width//Z}x{b.height//Z}', fill=(255, 255, 255))
            im.save(os.path.join(out, f'{page}__{cell}__{key}.png'))
