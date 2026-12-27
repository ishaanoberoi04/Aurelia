"""Builds the PBR texture set. usage: python textures.py <polyhaven dir> <out dir>
Each material gets <name>_map.png (albedo), _nor.png (GL normal), _arm.png (AO, roughness, metal)."""
import sys, os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

def load(n, k, size, grey=False):
    p = f'{SRC}/{n}/{k}.jpg'
    if not os.path.exists(p): return None
    im = Image.open(p).convert('L' if grey else 'RGB').resize((size, size), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255
def save(a, name):
    a = np.clip(a, 0, 1)
    Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.png', compress_level=1)
def noise(size, seed, fx=1., fy=1., lo=0, hi=40, slope=1.6):
    """Tileable noise shaped in frequency space. fx/fy stretch it along an axis."""
    r = np.random.default_rng(seed).normal(size=(size, size))
    u = np.fft.fftfreq(size) * size
    f = np.hypot(u[None] * fx, u[:, None] * fy)
    amp = np.where((f >= lo) & (f <= hi) & (f > 0), 1 / np.maximum(f, .7) ** slope, 0)
    n = np.fft.ifft2(np.fft.fft2(r) * amp).real
    return (n - n.mean()) / n.std()
def normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * strength
    n = np.dstack([-dx, -dy, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def arm(ao, rough, metal=0.):
    s = next(x.shape for x in (ao, rough) if isinstance(x, np.ndarray))
    return np.dstack([np.broadcast_to(np.float32(x), s) for x in (ao, rough, metal)])
def srgb(h): return np.array([int(h[i:i+2], 16) / 255 for i in (1, 3, 5)], np.float32)
def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def herringbone():
    S, n, cells = 2048, 6, 24
    D, N, R = load('oak_veneer_01','Diffuse',S), load('oak_veneer_01','nor_gl',S), load('oak_veneer_01','Rough',S,True)
    g = np.abs(np.diff(D.mean(2), axis=0)).mean() > np.abs(np.diff(D.mean(2), axis=1)).mean()   # grain runs along x
    if not g: D, R = D.transpose(1,0,2), R.T; N = N.transpose(1,0,2)[..., [1,0,2]]
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) * cells / S
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    k = (i - j) % (2 * n); hor = k < n
    along = np.where(hor, k + x - i, (2 * n - 1 - k) + y - j)
    across = np.where(hor, y - j, x - i)
    a = np.where(hor, j, i) % cells; b = np.where(hor, i - k, j - (2 * n - 1 - k)) % cells
    pid = a * cells + b + np.where(hor, 0, cells * cells)
    rnd = np.random.default_rng(4).random((pid.max() + 1, 4)).astype(np.float32)
    q = rnd[pid]
    sx = ((q[..., 0] + along / n * .5) % 1 * (S - 1)).astype(int)
    sy = ((q[..., 1] + across * .085) % 1 * (S - 1)).astype(int)
    c = D[sy, sx]; grey = c.mean(2, keepdims=True)
    c = (grey + (c - grey) * .82) * srgb('#e2bb92') * 1.02 * (.80 + .36 * q[..., 2:3])
    c *= 1 + (q[..., 3:4] - .5) * np.array([.10, 0, -.10])
    edge = np.minimum(np.minimum(across, 1 - across), np.minimum(along, n - along))
    gap = smooth(.0, .028, edge)
    c *= .38 + .62 * gap[..., None]
    nn = N[sy, sx] * 2 - 1
    nx = np.where(hor, nn[..., 0], -nn[..., 1]); ny = np.where(hor, nn[..., 1], nn[..., 0])
    bev = normal(gap * .5, 5.) * 2 - 1
    out = np.dstack([nx * .7 + bev[..., 0], ny * .7 + bev[..., 1], np.ones_like(nx)])
    out /= np.linalg.norm(out, axis=2, keepdims=True)
    r = np.clip(.40 + (R[sy, sx] - R.mean()) * .8 + (q[..., 2] - .5) * .08, .28, .7)
    save(c, 'herringbone_map'); save(out * .5 + .5, 'herringbone_nor'); save(arm(gap * .5 + .5, r + (1 - gap) * .3), 'herringbone_arm')

def travertine():
    S = 2048
    warp = noise(S, 1, 1, 2.2, hi=9) * 26
    y, x = np.mgrid[0:S, 0:S]
    yy = (y + warp).astype(int) % S
    bands = noise(S, 2, 7, 1, hi=90, slope=1.15)[yy, x]
    fine = noise(S, 3, 5, 1, hi=420, slope=.75)[yy, x]
    cloud = noise(S, 4, 1, 1.6, hi=14)
    t = np.clip(.5 + bands * .17 + fine * .05 + cloud * .08, 0, 1)[..., None]
    c = srgb('#b99f80') * (1 - t) + srgb('#e9dcc8') * t
    c = c * (1 - .10 * smooth(.9, 2.2, -bands)[..., None])
    p = noise(S, 5, 4.5, 1, lo=60, hi=420, slope=.4)[yy, x] + .5 * noise(S, 6, 3, 1, hi=30)[yy, x]
    pit = smooth(2.5, 3.1, p)
    c *= 1 - .50 * pit[..., None]
    h = -pit * 1.2 + fine * .02
    save(c, 'travertine_map'); save(normal(h, 2.2), 'travertine_nor'); save(arm(1 - .6 * pit, np.clip(.46 + fine * .025 + pit * .35, 0, 1)), 'travertine_arm')

def recolour(src, name, tint, rough, size=1024, contrast=.55, nstr=1., sat=0.):
    D, N, R, A = load(src,'Diffuse',size), load(src,'nor_gl',size), load(src,'Rough',size,True), load(src,'AO',size,True)
    l = D.mean(2); l = l / max(l.mean(), .02)
    col = srgb(tint) * (1 + (l[..., None] - 1) * contrast)
    if sat: col = col * (1 - sat) + D / D.mean((0,1)) * srgb(tint) * sat
    n = N * 2 - 1; n[..., :2] *= nstr; n /= np.linalg.norm(n, axis=2, keepdims=True)
    ao = A if A is not None else np.ones_like(l)
    save(col * (.35 + .65 * ao[..., None] if name in ('boucle','rug') else 1), name + '_map')
    save(n * .5 + .5, name + '_nor')
    save(arm(ao, np.clip(rough + (R - R.mean()) * .8, .05, 1)), name + '_arm')

def metal():
    S = 512
    s = noise(S, 8, .35, 26, hi=9000, slope=.25)
    save(np.broadcast_to(np.float32(1), (S, S, 3)), 'bronze_map')
    save(normal(s * .05, .7), 'bronze_nor'); save(arm(np.ones((S, S)), np.clip(.34 + s * .035, 0, 1), 1.), 'bronze_arm')

def art():
    """Quiet abstract canvas: layered plaster fields."""
    S = 1024; c = np.ones((S, S, 3), np.float32) * srgb('#d9cdbb'); y, x = np.mgrid[0:S, 0:S] / S
    for m, col in [((x < .44) & (y < .52), '#c8b79f'), ((x > .44) & (y < .36), '#b7a48c'), ((x > .62) & (y > .36) & (y < .8), '#e6dccd'), ((x < .3) & (y > .62), '#8d7a63'), ((x > .3) & (x < .62) & (y > .74), '#cdbfa8')]:
        c = np.where(m[..., None], srgb(col), c)
    n = noise(S, 12, 1, 2, hi=200, slope=.9); c *= (1 + .035 * n)[..., None]
    save(c, 'art_map'); save(normal(n * .3, 1.), 'art_nor'); save(arm(np.ones((S, S)), .85 + 0 * n), 'art_arm')

def city():
    """Classical façade tile: 6 bays by 4 storeys. Alpha-free; lit windows live in arm.b"""
    S = 1024; rng = np.random.default_rng(3); bw, fh = S / 6, S / 4
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    bx, fy = x % bw / bw, y % fh / fh; bi, fi = (x // bw).astype(int), (y // fh).astype(int)
    win = (abs(bx - .5) < .20) & (fy > .24) & (fy < .80)
    frame = (abs(bx - .5) < .27) & (fy > .17) & (fy < .85) & ~win
    hood = (abs(bx - .5) < .31) & (fy > .10) & (fy < .17)
    corn = (fy > .955) | (fy < .02)
    bars = win & ((abs(bx - .5) < .013) | (abs(fy - .42) < .012))
    n = noise(S, 21, hi=160, slope=1.)
    c = np.ones((S, S, 3), np.float32) * srgb('#cbb99b'); c *= (1 + n * .035)[..., None]
    c = np.where(frame[..., None], srgb('#ded0b5'), c); c = np.where((hood | corn)[..., None], srgb('#e6dac2'), c)
    c = np.where(((fy > .85) & (fy < .885))[..., None] , c * .72, c); c = np.where((fy > .02) & (fy < .05), 0.7, 1.)[..., None] * c
    c = np.where(win[..., None], srgb('#252b33') * (1 + .5 * fy[..., None]), c); c = np.where(bars[..., None], srgb('#8d8373'), c)
    lit = rng.random((4, 6)) < .42; g = np.where(lit, .45 + .55 * rng.random((4, 6)), 0)[fi, bi]
    glow = np.where(win & ~bars, g * (1 - .45 * abs(fy - .6)), 0)
    h = np.where(win, -1, 0) + np.where(frame, .5, 0) + np.where(hood | corn, 1.1, 0)
    save(c, 'city_map'); save(normal(h.astype(np.float32), .5), 'city_nor'); save(np.dstack([np.where(win, .5, 1), np.where(win, .15, .85), glow]), 'city_arm')

def water():
    S = 512; h = noise(S, 31, 1, 1.5, hi=60, slope=1.55) + .35 * noise(S, 32, 1.6, 1, lo=20, hi=130, slope=1.1)
    save(normal(h, 1.35), 'water_nor')

def clouds():
    """Wispy cirrus, tileable. Stored as density only; colour comes from the sun position at run time."""
    S = 1024; y, x = np.mgrid[0:S, 0:S]; w = noise(S, 41, 1, 1, hi=6) * 60; v = noise(S, 42, 1, 1, hi=7) * 46
    a = noise(S, 43, .8, 4.2, hi=300, slope=1.35)[(y + w).astype(int) % S, (x + v).astype(int) % S]; m = noise(S, 44, 1, 1.4, hi=8)
    d = smooth(-.1, 2.6, a + m * .8) * smooth(-.9, 1.2, m); Image.fromarray((np.clip(d, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/clouds.webp', quality=88)

def deck():
    S, n = 1024, 7
    D, N, R = load('walnut_veneer_02','Diffuse',S), load('walnut_veneer_02','nor_gl',S), load('walnut_veneer_02','Rough',S,True)
    if np.abs(np.diff(D.mean(2), axis=0)).mean() < np.abs(np.diff(D.mean(2), axis=1)).mean(): D, R = D.transpose(1,0,2), R.T; N = N.transpose(1,0,2)[..., [1,0,2]]
    y, x = np.mgrid[0:S, 0:S]; b = y * n // S; f = y * n / S - b
    q = np.random.default_rng(9).random((n, 2)); sx = (x + (q[b, 0] * S).astype(int)) % S; sy = (y + (q[b, 1] * S).astype(int)) % S
    l = D[sy, sx]; l = l / D.mean((0, 1)); gap = smooth(.0, .035, np.minimum(f, 1 - f))
    c = srgb('#9a6b48') * (1 + (l - 1) * .8) * (.88 + .24 * q[b, 1])[..., None] * (.18 + .82 * gap[..., None])
    m = normal(gap * .8, 4.) * 2 - 1 + (N[sy, sx] * 2 - 1) * [.6, .6, 0]; m /= np.linalg.norm(m, axis=2, keepdims=True)
    save(c, 'deck_map'); save(m * .5 + .5, 'deck_nor'); save(arm(.3 + .7 * gap, .58 + (R[sy, sx] - R.mean()) * .6), 'deck_arm')

def oak():
    """Wide straight boards of pale oak, two staggered lengths per row."""
    S, n = 1024, 12
    D, N, R = load('oak_veneer_01','Diffuse',S), load('oak_veneer_01','nor_gl',S), load('oak_veneer_01','Rough',S,True)
    if np.abs(np.diff(D.mean(2), axis=0)).mean() < np.abs(np.diff(D.mean(2), axis=1)).mean(): D, R = D.transpose(1,0,2), R.T; N = N.transpose(1,0,2)[..., [1,0,2]]
    y, x = np.mgrid[0:S, 0:S].astype(np.float32); b = (y * n / S).astype(int); f = y * n / S - b
    r = np.random.default_rng(14); off = r.random(n)[b]; u = (x / S + off) % 1; e = (u > .54).astype(int); q = r.random((n, 2, 3))[b, e]
    sx = ((u * .5 + q[..., 0]) % 1 * (S - 1)).astype(int); sy = ((f * .16 + q[..., 1]) % 1 * (S - 1)).astype(int); c = D[sy, sx]; c = c / D.mean((0, 1))
    end = np.minimum(np.minimum(u, np.abs(u - .54)), 1 - u) * S; gap = smooth(0, 2.2, np.minimum(np.minimum(f, 1 - f) * S / n, end))
    c = srgb('#b8956b') * (1 + (c - 1) * .8) * (.87 + .26 * q[..., 2:3]) * (.42 + .58 * gap[..., None])
    m = normal(gap * .6, 4.) * 2 - 1 + (N[sy, sx] * 2 - 1) * [.6, .6, 0]; m /= np.linalg.norm(m, axis=2, keepdims=True)
    save(c, 'oak_map'); save(m * .5 + .5, 'oak_nor'); save(arm(.4 + .6 * gap, .46 + (R[sy, sx] - R.mean()) * .7 + (1 - gap) * .3), 'oak_arm')

def veined(name, base, cloud, vein, gold, rough, seed, width, strength):
    """Polished marble: soft clouding under veins that drift across the slab, fade out and return. Tileable."""
    S = 2048; y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S; warp, fine = noise(S, seed, hi=60, slope=1.75), noise(S, seed+1, hi=700, slope=.9); jag = noise(S, seed+2, lo=20, hi=260, slope=1.3)
    haze = smooth(-1.2, 1.8, noise(S, seed+3, 1.4, .9, hi=9)); v = np.zeros((S, S), np.float32); warmth = smooth(-.4, 1.4, noise(S, seed+4, hi=5))
    for i, (kx, ky, bend, w, k) in enumerate(((1, 2, 1.5, 1., 1.), (2, 1, 1.9, .6, .7), (3, 5, 2.4, .3, .5), (5, 3, 2.6, .25, .45))):
        p = np.pi * 2 * (kx * x + ky * y) + warp * bend * (1 if i % 2 else -1) + noise(S, seed+10+i, hi=16, slope=1.5) * bend * .5 + jag * .05
        c = np.sin(p); d = np.abs(c) / np.maximum(np.hypot(*np.gradient(c)), 1e-3); f = smooth(.05, 1.5, noise(S, seed+20+i, hi=8, slope=1.1))      # distance to the vein in pixels, and where it shows
        v = np.maximum(v, k * f * np.maximum(np.exp(-d / (width * w * (.4 + 1.8 * f))), .34 * np.exp(-d / (width * w * 14))))
    v = np.clip(v, 0, 1)[..., None] * strength; c = srgb(base) * (1 - haze[..., None] * .5) + srgb(cloud) * haze[..., None] * .5; g = warmth[..., None] * .5
    c = (c * (1 - v) + (srgb(vein) * (1 - g) + srgb(gold) * g) * v) * (1 + fine[..., None] * .008)
    save(c, name + '_map'); save(normal(fine * .004, 1.), name + '_nor'); save(arm(np.ones((S, S)), np.clip(rough + fine * .008 + v[..., 0] * .05, .04, 1)), name + '_arm')

jobs = dict(oak=oak, marble=lambda: veined('marble', '#efebe4', '#ddd8cf', '#8b8781', '#b39a72', .16, 60, 3.2, .8), nero=lambda: veined('nero', '#211f1d', '#2f2b27', '#d9cfbf', '#b08a56', .12, 80, 1.5, .75), clouds=clouds, deck=deck, herringbone=herringbone, travertine=travertine, bronze=metal, art=art, city=city, water=water) | {a[1]: (lambda a=a: recolour(*a[:4], **a[4])) for a in [
    ('american_walnut_veneer','walnut','#6b4530',.50,dict(contrast=1.0,sat=.35)),
    ('white_plaster_02','plaster','#ece3d5',.90,dict(contrast=.35,nstr=.5)),
    ('wool_boucle','boucle','#e6dccb',.95,dict(contrast=.0,nstr=1.25)),
    ('wool_boucle','rug','#d8ccb9',.97,dict(contrast=.05,nstr=1.5)),
    ('rough_linen','linen','#f1ebe1',.88,dict(contrast=.35,nstr=.8)),
    ('rough_linen','curtain','#cdbda6',.90,dict(contrast=.45)),
    ('cotton_jersey','velvet','#5a5f33',.80,dict(contrast=.5,nstr=.6)),
    ('smooth_concrete_floor','stone','#dccfbc',.74,dict(contrast=.16,nstr=.35)),
    ('large_grey_tiles','paving','#94897d',.40,dict(contrast=.5,nstr=.7)),
    ('leafy_grass','grass','#46562a',.95,dict(contrast=1.0,sat=.5)),
    ('large_sandstone_blocks','quay','#8b8072',.88,dict(contrast=.55)),
    ('brown_leather','leather','#7a4a2c',.55,dict(contrast=.8)),
]}
if sys.argv[3:]: jobs = {k: jobs[k] for k in sys.argv[3:]}   # rebuild selected materials only
with ThreadPoolExecutor(5) as ex:
    for f in [ex.submit(j) for j in jobs.values()]: f.result()
print('ok', len(os.listdir(OUT)))
