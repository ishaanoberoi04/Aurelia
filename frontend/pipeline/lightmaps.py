"""Cleans the baked maps (island-aware blur, edge dilation) and writes sqrt-encoded WebP plus a scale table. usage: lightmaps.py <lm dir> <out dir>"""
import sys, os, json
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); meta = {}
def blur(a, k):
    for ax in (0, 1): a = sum(np.roll(a, i-len(k)//2, ax)*w for i, w in enumerate(k))
    return a
for f in sorted(os.listdir(SRC)):
    n = f[:-4]; a = np.load(f'{SRC}/{f}').astype(np.float32); m = (a[..., 3:] > 0).astype(np.float32); c = np.maximum(a[..., :3], 0)
    lum = c.mean(2, keepdims=True); med = blur(lum*m, [.2]*5)/np.maximum(blur(m, [.2]*5), 1e-4); c *= np.minimum(1, (med*3+.02)/np.maximum(lum, 1e-5))      # fireflies
    k = [.06, .24, .4, .24, .06] if n != 'sky' else [.12, .76, .12]; c = np.where(m > 0, blur(c*m, k)/np.maximum(blur(m, k), 1e-4), 0)
    for _ in range(6): b, w = blur(c*m, [1, 1, 1]), blur(m, [1, 1, 1]); c = np.where(m > 0, c, b/np.maximum(w, 1e-4)); m = np.maximum(m, (w > 0).astype(np.float32))
    # Lamps are clipped lower, so the 8 bits go to walls rather than to the fittings themselves.
    hi = float(np.percentile(c, 98.8 if n == 'lamps' else 99.95)); e = np.sqrt(np.clip(c/hi, 0, 1))*255 + np.random.default_rng(0).uniform(-.5, .5, c.shape); meta[n] = round(hi, 5)
    Image.fromarray(np.clip(e+.5, 0, 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=96 if n in ('lamps', 'sky') else 88, method=4, use_sharp_yuv=True)
json.dump(meta, open(f'{OUT}/scale.json', 'w')); print(meta, sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))//1024, 'KB')
