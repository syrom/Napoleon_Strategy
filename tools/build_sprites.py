"""Cuts the painted figures in art/ into one sprite sheet.  python3 tools/build_sprites.py  (needs Pillow, numpy, scipy)"""
import json, os
import numpy as np, scipy.ndimage as nd
from PIL import Image
ROWS = {'fr_foot': ['fr_line', 'fr_light', 'fr_guard', 'fr_foot_art'], 'fr_horse': ['fr_cuir', 'fr_drag', 'fr_huss', 'fr_gchass'], 'pr_foot': ['pr_musk', 'pr_gren', 'pr_fus', 'pr_foot_art'], 'pr_horse': ['pr_cuir', 'pr_drag', 'pr_huss', 'pr_general'],
        'allied': ['sx_line', 'sx_heavy', 'sx_chev', 'bv_line'], 'extra': ['pr_jag', 'fr_hgren', 'fr_horse_art', 'pr_horse_art'], 'extra2': ['fr_chass', 'sx_huss', 'sx_art', 'fr_general'],
        'at_foot': ['at_line', 'at_gren', 'at_foot_art', 'at_grenz'], 'at_horse': ['at_cuir', 'at_huss', 'ru_cuir', 'ru_coss'], 'ru_foot': ['ru_line', 'ru_guard', 'ru_jag', 'ru_foot_art'],
        'p3_foot': ['p3_line', 'p3_lw', 'p3_lwcav', 'p3_huss'], 'mixed_1813': ['sw_line', 'pl_line', 'fr_yguard', 'pl_lanc'],
        'late_foot': ['f3_line', 's3_line', 'p3_foot_art', 'at_jag'], 'late_horse': ['p3_cuir', 'p3_drag', 'p3_horse_art', 'p3_jag']}
H, W = 300, 2048
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
figs = {}
for f, names in ROWS.items():
    im = Image.open(f'art/{f}.webp').convert('RGBA'); a = np.array(im)[..., 3] > 60
    l, n = nd.label(nd.binary_dilation(a, iterations=2)); s = nd.sum(a, l, range(1, n + 1)); o = nd.find_objects(l)
    big = sorted([(x[1].start, i) for i, x in enumerate(o) if s[i] > 6000])
    for name, (_, i) in zip(names, big):
        ys, xs = o[i]; px = np.array(im)[ys, xs].copy(); px[l[ys, xs] != i + 1] = 0; g = Image.fromarray(px); g = g.crop(g.getbbox())
        h = int(H * .86) if 'art' in name else H; figs[name] = g.resize((round(g.width * h / g.height), h), Image.LANCZOS)
x = y = 0; pos = {}; sheet = Image.new('RGBA', (W, 8 * (H + 4)))
for k, g in figs.items():
    if x + g.width > W: x = 0; y += H + 4
    sheet.paste(g, (x, y)); pos[k] = [x, y, g.width, g.height]; x += g.width + 4
sheet = sheet.crop((0, 0, W, y + H)); sheet.save('src/ui/assets/sprites.webp', quality=84, method=6); json.dump(pos, open('src/ui/assets/sprites.json', 'w'))
for s in ['title', 'victory', 'defeat']: Image.open(f'art/{s}.webp').convert('RGB').resize((1280, 853) if s != 'x' else None, Image.LANCZOS).save(f'src/ui/assets/{s}.webp', quality=74, method=6)
print(sheet.size, len(pos))
