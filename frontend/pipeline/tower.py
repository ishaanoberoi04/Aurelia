"""The tower: guest bays repeated up the building, fifteen façade modules (five storeys by two mirrored tiers and a crown), podium, roof and island.
usage: python tower.py <out.blend> <out planting.json>"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
OUT, PLANT = sys.argv[1], sys.argv[2]
reset(); FH, Z0, N = 3.3, 7.5, 50; X0, X1, Y0, Y1 = -27., 27., -18., 18.; BX, BY = 14., -7.5; H = 2.75
planting = {}; objs = {}; cur = None
def begin(n): global cur; cur = n; planting.setdefault(n, [])
def rng(n): return random.Random(n)
class part(Group):
    def __init__(s, n): s.n = n
    def __enter__(s): begin(s.n); return super().__enter__()
    def __exit__(s, *a): super().__exit__(); objs.setdefault(s.n, []).extend(s.o)
def veg(kind, x, y, z, s=1., r=None): planting[cur].append([kind, round(x, 2), round(z, 2), round(-y, 2), round(s, 2), round(R.uniform(0, 6.28) if r is None else r, 2)])   # three.js axes
R = rng(1)

def rounded(x0, y0, x1, y1, r, n=6):
    r = min(r, (x1-x0)/2-.01, (y1-y0)/2-.01); out = []
    for cx, cy, s in ((x1-r, y0+r, -90), (x1-r, y1-r, 0), (x0+r, y1-r, 90), (x0+r, y0+r, 180)):
        for i in range(n+1): t = math.radians(s + 90*i/n); out.append((cx + r*math.cos(t), cy + r*math.sin(t)))
    return out
def ring(poly, off):
    P = np.array(poly); a = P - np.roll(P, 1, 0); b = np.roll(P, -1, 0) - P; n = np.stack([a[:,1]+b[:,1], -(a[:,0]+b[:,0])], 1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); return P + n*off
def tray(x0, y0, x1, y1, z, r=.9, h=.52, up=.0, led=True, top='paving', n=5):
    """Cream stone tray with softly rounded corners, a shadow gap and a light line under the lip."""
    p = rounded(x0, y0, x1, y1, r, n); L = [(0, -h), (0, up)] ; k = len(p)
    rows = [[(*q, z+zz) for q in ring(p, o)] for o, zz in ((-.10, -h), (-.10, -h+.05), (0, -h+.07), (0, up-.03), (-.03, up))]
    grid(rows, 'stone', closed_u=True, smooth=35, name='tray')
    obj('soffit', [(*q, z-h) for q in ring(p, -.10)], [tuple(range(k))[::-1]], 'plaster'); obj('traytop', [(*q, z+up) for q in ring(p, -.03)], [tuple(range(k))], top)
    if led: grid([[(*q, z-h+a) for q in ring(p, b)] for a, b in ((.052, -.02), (.052, -.075))], 'glow_led', closed_u=True, name='led')
def rail(pts, z, h=1.05):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx-ax, by-ay); n = max(1, round(L/1.7)); dx, dy = (bx-ax)/L, (by-ay)/L
        obj('pane', [(ax, ay, z+.05), (bx, by, z+.05), (bx, by, z+h-.03), (ax, ay, z+h-.03)], [(0,1,2,3)], 'glass_rail')
        tb(ax, ay, bx, by, z+h-.03, z+h, .03)
        for i in range(n+1): x, y = ax+dx*L*i/n, ay+dy*L*i/n; box(x-.018, y-.018, z, x+.018, y+.018, z+h-.03, 'bronze')
def tb(ax, ay, bx, by, z0, z1, w):
    L = math.hypot(bx-ax, by-ay) or 1; nx, ny = -(by-ay)/L*w, (bx-ax)/L*w
    v = [(ax+nx, ay+ny), (bx+nx, by+ny), (bx-nx, by-ny), (ax-nx, ay-ny)]; obj('bar', [(*q, z0) for q in v]+[(*q, z1) for q in v], [(0,1,2,3)[::-1], (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], 'bronze')
def planter(x0, y0, x1, y1, z, h=.5, bush=1., vines=0, side='front', tree=0):
    box(x0, y0, z, x1, y1, z+h, 'stone'); obj('soil', [(x0+.05, y0+.05, z+h+.005), (x1-.05, y0+.05, z+h+.005), (x1-.05, y1-.05, z+h+.005), (x0+.05, y1-.05, z+h+.005)], [(0,1,2,3)], 'soil')
    along = x1-x0 > y1-y0; L = max(x1-x0, y1-y0); w = min(x1-x0, y1-y0); n = max(1, round(L/.85*bush))
    for i in range(n):
        t = (i+.5)/n*L; j = R.uniform(-.1, .1)*w; x, y = (x0+t, (y0+y1)/2+j) if along else ((x0+x1)/2+j, y0+t); veg(R.choice(['bush0','bush0','bush1','fern']), x, y, z+h-.05, R.uniform(.75, 1.25))
    for i in range(tree): t = (i+.5+R.uniform(-.15,.15))/tree*L; x, y = (x0+t, (y0+y1)/2) if along else ((x0+x1)/2, y0+t); veg(R.choice(['tree0','tree1']), x, y, z+h-.05, R.uniform(.62, .92))
def vines(ax, ay, bx, by, z, n, nx, ny, s=1.):
    for i in range(n):
        t = (i+R.uniform(.2,.8))/n; veg('vine', ax+(bx-ax)*t+nx*.05, ay+(by-ay)*t+ny*.05, z, s*R.uniform(.7, 1.35), math.atan2(nx, -ny)+R.uniform(-.15,.15))

def glazing(ax, ay, bx, by, z, h, n, nx, ny, curtains=.4, room=True, seed=0, depth=4.2):
    """Floor-to-ceiling bronze curtain wall. n = outward normal. Rooms behind are real, shallow geometry."""
    L = math.hypot(bx-ax, by-ay); dx, dy = (bx-ax)/L, (by-ay)/L; q = rng(seed); w = L/n
    def bar(t0, t1, z0, z1, d=.05): 
        v = [(ax+dx*t0+nx*d, ay+dy*t0+ny*d), (ax+dx*t1+nx*d, ay+dy*t1+ny*d), (ax+dx*t1-nx*d, ay+dy*t1-ny*d), (ax+dx*t0-nx*d, ay+dy*t0-ny*d)]
        obj('bar', [(*p, z0) for p in v]+[(*p, z1) for p in v], [(0,3,2,1), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], 'bronze')
    bar(0, L, z, z+.06); bar(0, L, z+h-.10, z+h)
    for i in range(n+1): bar(i*w-.03, i*w+.03, z+.06, z+h-.10, .07)
    f = (lambda v: v) if (dy*nx - dx*ny) >= 0 else (lambda v: v[::-1])
    obj('glass', [(ax, ay, z+.06), (bx, by, z+.06), (bx, by, z+h-.1), (ax, ay, z+h-.1)], [(0,1,2,3)], 'glass_tower')
    P = lambda t, d: (ax+dx*t-nx*d, ay+dy*t-ny*d)
    if not room: return
    for i in range(n):
        if q.random() < curtains:
            a, b = (i*w+.05, i*w+w*q.uniform(.3, .5)) if q.random() < .5 else (i*w+w*q.uniform(.5,.7), (i+1)*w-.05); m = 9; row = []
            for j in range(m*2+1): t = a+(b-a)*j/(m*2); row.append(P(t, .22+(.05 if j % 2 else -.03)))
            obj('curt', [(*p, z+.02) for p in row]+[(*p, z+h-.1) for p in row], [(j, j+1, j+m*2+2, j+m*2+1) for j in range(m*2)], 'curtain')
    k = max(1, round(L/6.5)); s = L/k
    for i in range(k):
        t0, t1 = i*s, (i+1)*s; a, b = P(t0+.05, depth), P(t1-.05, depth)
        obj('back', [(*a, z), (*b, z), (*b, z+h), (*a, z+h)], [(0,1,2,3)], 'walnut' if q.random() < .6 else 'room_wall')
        for t in (t0+.05, t1-.05): a, b = P(t, .35), P(t, depth); obj('party', [(*a, z), (*b, z), (*b, z+h), (*a, z+h)], [(0,1,2,3)], 'room_wall')
        # simple bed / sofa / lamp masses, only ever seen through glass
        c = (t0+t1)/2+q.uniform(-.6,.6); w2 = 1.0
        def blk(t0, t1, d0, d1, z0, z1, m): v = [P(t0,d0), P(t1,d0), P(t1,d1), P(t0,d1)]; obj('blk', [(*p, z0) for p in v]+[(*p, z1) for p in v], [(4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], m)
        blk(c-w2, c+w2, depth-2.1, depth-.1, z+.1, z+.58, 'linen'); blk(c-1.6, c+1.6, depth-.12, depth-.02, z+.1, z+1.15, 'boucle')
        for e in (-1.45, 1.45): lathe([(.001,.36),(.13,.33),(.15,.14),(.001,.14)], 'glow_lamp', (*P(c+e, depth-.35), z+.55), 8); blk(c+e-.25, c+e+.25, depth-.6, depth-.1, z+.25, z+.5, 'walnut')
    a, b, c, d = P(0,0), P(L,0), P(L,depth), P(0,depth); obj('floor', [(*p, z+.004) for p in (a,b,c,d)], [(0,1,2,3)], 'herringbone'); obj('ceil', [(*p, z+h+.02) for p in (a,b,c,d)], [(3,2,1,0)], 'room_ceiling')

def stonepier(x, y, w=.55, d=.55): box(x-w/2, y-d/2, -.35, x+w/2, y+d/2, FH-.35, 'stone')

# ------------------------------------------------ guest bays, removed for the floor whose rooms are opened
# bayl: one room wide (floors 1-10 open only this half). bayr: the corner half of a suite. crown: the whole penthouse front, floors 46-50.
BC, BM = 5.8, BX+7.35
def guest(x0, x1, left):
    box(x0-.1*left, Y0-2.2, -.36, x1, BY+.2, -.03, 'stone'); obj('deck', [(x0-.1*left, Y0-2.2, -.02), (x1, Y0-2.2, -.02), (x1, Y0, -.02), (x0-.1*left, Y0, -.02)], [(0,1,2,3)], 'travertine')
    e = .05*(x1 == X1); obj('led', [(x0, Y0-2.13, -.365), (x1-e, Y0-2.13, -.365), (x1-e, Y0-2.08, -.365), (x0, Y0-2.08, -.365)], [(3,2,1,0)], 'glow_led')
    if x1 == X1: rail([(x0, Y0-2.13), (X1-.06, Y0-2.13), (X1-.06, Y0)], 0, 1.075)
    else: rail([(x0, Y0-2.13), (x1, Y0-2.13)], 0, 1.075)
def corner():
    glazing(X1, Y0+.05, X1, Y0+5.8, 0, H, 3, 1, 0, .4, room=False, seed=7); glazing(X1, Y0+5.95, X1, Y0+8.95, 0, H, 2, 1, 0, .3, room=False, seed=8); box(X1-.1, Y0+8.95, -.03, X1+.05, BY+.1, H+.3, 'stone')
with part('bayl'):
    guest(BX, BM, 1); glazing(BX+.1, Y0, BM, Y0, 0, H, 4, 0, -1, .5, seed=5); box(BX-.1, Y0+.06, 0, BX+.1, BY, H, 'room_wall'); planter(BX+.2, Y0-2.06, BX+3.4, Y0-1.64, 0, .46, .9)
with part('bayr'):
    guest(BM, X1, 0); glazing(BM+.1, Y0, X1, Y0, 0, H, 3, 0, -1, .5, seed=6); corner(); box(BM, Y0+.06, 0, BM+.1, BY, H, 'room_wall'); planter(BX+9.4, Y0-2.06, BX+12.6, Y0-1.64, 0, .46, .9)
with part('crown'):
    guest(BC, X1, 1); corner(); box(BC-.1, Y0+.06, 0, BC+.1, BY, H, 'room_wall')
    for a, b, n, sd in ((BC+.1, BC+4.7, 3, 41), (BC+4.85, BC+14.3, 5, 42), (BC+14.45, X1, 4, 43)): glazing(a, Y0, b, Y0, 0, H, n, 0, -1, .4, seed=sd)
    for a, b in ((.3, 3.4), (7.2, 9.6), (18.0, 20.8)): planter(BC+a, Y0-2.06, BC+b, Y0-1.64, 0, .46, 1.0)

# ------------------------------------------------ façade modules: k = storey within a five-floor tier, p = mirrored tier, crown = the top tier, where the penthouse takes over the right wing
def facade(k, p, crown=False):
    global R; R = rng(100+k*2+p); z = 0; q = k*7+p; E = (BC if crown else BX)-.1
    box(X0, Y0, -.36, E, Y1, -.02, 'stone'); box(E, BY+.2, -.36, X1, Y1, -.02, 'stone')
    # front: three bays separated by stone piers and a recessed, bronze-lined centre
    glazing(X0+.3, Y0, -11.8, Y0, z, H, 6, 0, -1, seed=q); glazing(-11.2, Y0, -2.8, Y0, z, H, 4, 0, -1, seed=q+20); glazing(-2.2, Y0+1.1, 5.2, Y0+1.1, z, H, 3, 0, -1, seed=q+40, depth=3.4)
    if not crown: glazing(5.8, Y0, BX-.15, Y0, z, H, 3, 0, -1, seed=q+80)
    for x in (-11.5, -2.5, 5.5): stonepier(x, Y0+.45, .6, 1.5)
    for x in (-2.25, 5.25): box(x-.06, Y0+.25, 0, x+.06, Y0+1.15, H, 'bronze')
    box(-2.25, Y0, -.40, 5.25, Y0+1.15, -.02, 'stone'); stonepier(X0+.02, Y0+.02, .62, .62); stonepier(X0+.02, Y1, .62, .62); stonepier(X1, Y1, .62, .62)
    for a, b, i in ((Y1-.3, 6.3, 11), (5.7, -5.7, 14), (-6.3, Y0+.4, 17)): glazing(X0, a, X0, b, z, H, 5, -1, 0, seed=q+i)
    for y in (6, -6): box(X0-.05, y-.3, -.35, X0+.5, y+.3, FH-.35, 'stone')
    for a, b, i in ((BY+.5, 4.7, 23), (5.3, Y1-.3, 29)): glazing(X1, a, X1, b, z, H, 5, 1, 0, seed=q+i)
    box(X1-.5, 4.7, -.35, X1+.05, 5.3, FH-.35, 'stone'); glazing(X1-.3, Y1, X0+.3, Y1, z, H, 16, 0, 1, seed=q+31, room=False)
    T = lambda x0, y0, x1, y1, **w: tray(x0, y0, x1, y1, z, **w)
    def garden(x0, y0, x1, y1, side, trees, r=2.0, h=1.05, scale=1.5):
        """Deep cantilevered terrace: thick stone edge, planted all round, vines spilling over."""
        T(x0, y0, x1, y1, r=r, h=h); e = .55; w = 1.5
        if side in 'fl': box(x0+e+r*.4, y0+e, 0, x1-e-r*.4, y0+e+w, .55, 'stone'); L = [(x0+r+(x1-x0-2*r)*(i+.5)/trees, y0+e+w*.5) for i in range(trees)]; ev = ((x0+r*.6, y0, x1-r*.6, y0), (0, -1))
        if side in 'LR':
            x = x0+e if side == 'L' else x1-e-w; box(x, y0+e+r*.4, 0, x+w, y1-e-r*.4, .55, 'stone'); L = [(x+w*.5, y0+r+(y1-y0-2*r)*(i+.5)/trees) for i in range(trees)]; o = x0 if side == 'L' else x1; ev = ((o, y0+r*.6, o, y1-r*.6), (-1 if side == 'L' else 1, 0))
        for i, (x, y) in enumerate(L): veg(R.choice(['tree0', 'tree0', 'tree1']), x+R.uniform(-.6, .6), y, .45, scale*R.uniform(.8, 1.2))
        (ax, ay, bx, by), (nx, ny) = ev; n = round(math.hypot(bx-ax, by-ay)/1.05)
        for i in range(n): t = (i+.5)/n; veg(R.choice(['bush0', 'bush0', 'bush1', 'fern']), ax+(bx-ax)*t-nx*R.uniform(.5, 1.7), ay+(by-ay)*t-ny*R.uniform(.5, 1.7), .45, R.uniform(1.0, 1.7))
        for i in range(n):
            t = (i+R.random())/n; clump = .5+.5*math.sin(t*9+q)                                      # vines gather in curtains, not an even fringe
            if R.random() < .25+.75*clump: veg('vine', ax+(bx-ax)*t+nx*.04, ay+(by-ay)*t+ny*.04, .1, R.uniform(1.1, 1.7)+1.3*clump, math.atan2(nx, -ny)+R.uniform(-.15, .15))
    if k == 0:
        if p == 0:
            garden(-33.5, -24.5, -9, -12, 'f', 6); garden(-34, -13, -26, 3, 'L', 3); garden(17.5, -23.6, 32.4, -20.25, 'f', 3, r=1.5, h=.9, scale=1.25); garden(26, -5.5, 33.2, 13, 'R', 5)
        else:
            garden(-16, -24.4, 5.4 if crown else 11.5, -17, 'f', 5 if crown else 6); garden(-33.4, -8, -26, 14, 'L', 5); garden(27.1, -16.5, 33, -5, 'R', 3, h=.9)
            if not crown: garden(21, -23.3, 33.2, -20.25, 'f', 2, r=1.5, h=.9, scale=1.2)
    else:
        spans = {1: ((-28.5, -18), (-2.4, 5.4)), 2: ((-22, -11.6), (5.6, 13.6)), 3: ((-28.5, -20.5), (-11, -2.6)), 4: ((-17.5, -11.6), (-2.4, 5.4))}[k]
        for i, (a, b) in enumerate(spans):
            if p and i == 0: a, b = a+3.4, min(-2.6, b+3.4)
            if crown and b > 5.4: a, b = -2.4, 5.4
            d = 2.1 + .6*((k+i+p) % 2); T(a, Y0-d, b, Y0+.3, r=.7, h=.5, n=4); e = .12
            rail([(a+e, Y0-.1), (a+e, Y0-d+.75), (a+.75, Y0-d+e), (b-.75, Y0-d+e), (b-e, Y0-d+.75), (b-e, Y0-.1)], 0); w = min(b-a-1.6, R.uniform(3, 5.5)); s = a+.8+(b-a-1.6-w)*(i ^ p); planter(s, Y0-d+.3, s+w, Y0-d+.8, 0, .46, 1.0); vines(s, Y0-d, s+w, Y0-d, .05, max(2, round(w/1.1)), 0, -1, 1.0)
        for sx in (-1, 1):
            a = (-11 if k % 2 else 3) if sx < 0 else (-5 if k % 2 else 6); b = a+8.5; x = sx*X1; T(min(x, x+sx*2), a, max(x, x+sx*2), b, r=.6, h=.46, n=4)
            rail([(x+sx*.1, a+.1), (x+sx*1.4, a+.1), (x+sx*1.9, a+.6), (x+sx*1.9, b-.6), (x+sx*1.4, b-.1), (x+sx*.1, b-.1)], 0); w = a+1+R.random()*3; planter(min(x+sx*1.2, x+sx*1.7), w, max(x+sx*1.2, x+sx*1.7), w+4, 0, .46, 1.); vines(x+sx*2, w, x+sx*2, w+4, .05, 4, sx, 0, 1.0)
for k in range(5):
    for p in range(2):
        with part(f'floor_{k}{p}'): facade(k, p)
    with part(f'floor_{k}2'): facade(k, 1, True)

# ------------------------------------------------ podium with the restaurant
R = rng(7)
with part('podium'):
    h = 6.6; F = Y0+.4; W2 = X1-.3
    obj('pfloor', [(-W2, F, .02), (W2, F, .02), (W2, Y1-.4, .02), (-W2, Y1-.4, .02)], [(0,1,2,3)], 'paving'); obj('pceil', [(X0, Y0, h+.05), (X1, Y0, h+.05), (X1, Y1, h+.05), (X0, Y1, h+.05)], [(3,2,1,0)], 'room_ceiling')
    for a, b in ((-W2, -2.8), (2.8, W2)): glazing(a, F, b, F, .02, h, 9, 0, -1, room=False)
    glazing(-W2, Y1-.4, -W2, F, .02, h, 13, -1, 0, room=False); glazing(W2, F, W2, Y1-.4, .02, h, 13, 1, 0, room=False); box(-W2, 4.6, 0, W2, 5, h, 'walnut')
    for x in (-2.8, 2.8): box(x-.28, F-.5, 0, x+.28, F+.3, 4.6, 'brass')
    box(-3.08, F-.5, 4.1, 3.08, F+.3, 4.7, 'brass'); glazing(-2.5, F, 2.5, F, .02, 4.1, 4, 0, -1, room=False); glazing(-2.8, F, 2.8, F, 4.7, h-4.7, 4, 0, -1, room=False)
    for x in (-22, -14.5, -7, 7, 14.5, 22):
        for y in (-11, -1): lathe([(.5, 0), (.5, h)], 'walnut', (x, y, 0), 20)
    for zz in (1.2, 1.9, 2.6, 3.3): box(-9, 4.25, zz, 9, 4.6, zz+.05, 'walnut'); box(-9, 4.5, zz+.07, 9, 4.56, zz+.16, 'glow_strip')
    box(-9.5, 2.4, 0, 9.5, 3.2, 1.1, 'travertine')
    for x in (-24.5, -19, -11, -5, 5, 11, 19, 24.5):
        for y in (-14.4, -8, -3.5):
            lathe([(.02,.75),(.65,.75),(.68,.5),(.66,0.05)], 'linen', (x, y, 0), 20); lathe([(.02,-.3),(.36,-.27),(.52,-.02),(.52,.22),(.36,.38),(.02,.4)], 'glow_shade', (x, y, 3.3), 18); tube([(x, y, 3.68), (x, y, h)], .012, 'bronze', 5)
            for a in range(4): t = a*math.pi/2+.6; lathe([(.02,.45),(.26,.45),(.27,.38),(.22,0)], 'leather', (x+1.02*math.cos(t), y+1.02*math.sin(t), 0), 10)
    for x0, x1 in ((-26, -3.4), (3.4, 26)): box(x0, F+.5, h-.14, x1, F+.62, h-.06, 'glow_led')
    for x in (-15, 15): veg('tree0', x, -5.5, .1, 1.1)
    tray(-33, -25, 33, 20, 7.45, r=5, h=1.15, n=10, top='paving'); box(X0, Y0, 6.4, X1, Y1, 7.2, 'stone')
    for x0, y0, x1, y1 in ((-28, -24.3, 28, -22.6), (-32.3, -19, -30.6, 15), (30.6, -19, 32.3, 15)): box(x0, y0, 7.45, x1, y1, 7.95, 'stone')
    for i in range(48): t = -28+56*(i+.5)/48; veg(R.choice(['bush0', 'bush1', 'fern']), t, -23.4+R.uniform(-.5, .5), 7.85, R.uniform(1.1, 1.9))
    for i in range(6): 
        for x in (-31.4, 31.4): veg('tree0', x, -17+i*6.2, 7.8, R.uniform(1.0, 1.5)); veg('bush0', x, -14+i*6.2, 7.8, 1.5); veg('bush1', x, -15.5+i*6.2, 7.8, 1.3)
    for x in (-26, -21, -11, 11, 21, 26): veg('tree1', x, -23.3, 7.8, R.uniform(.9, 1.3))
    vines(-29, -25, 29, -25, 7.5, 46, 0, -1, 1.7); vines(-33, -20, -33, 15, 7.5, 24, -1, 0, 1.6); vines(33, -20, 33, 15, 7.5, 24, 1, 0, 1.6)

# ------------------------------------------------ roof: infinity pool, concrete frame, garden
R = rng(8)
with part('roof'):
    tray(-32.5, -24, 32.5, 21, 0, r=3.2, h=1.35, n=10, top='deck')
    box(-20, -16.5, 0, 8, -7.5, .55, 'travertine'); obj('pool', [(-19.7, -16.3, .56), (7.7, -16.3, .56), (7.7, -7.8, .56), (-19.7, -7.8, .56)], [(0,1,2,3)], 'pool')
    for a in ((-21, -6.4, -19.8, 6), (8.4, -6.4, 9.6, 6)): box(a[0], a[1], 0, a[2], a[3], 4.6, 'concrete')
    box(-21, -6.4, 4.6, 9.6, 6, 5.25, 'concrete'); box(-19.8, 4.6, 0, 8.4, 5, 4.6, 'walnut'); glazing(-19.6, -1, 8.2, -1, 0, 4.5, 10, 0, -1, .2, depth=4.4)
    for i in range(8): x = -16+i*3; box(x, -6.1, .12, x+.75, -4.2, .3, 'linen'); obj('back', [(x, -4.3, .3), (x+.75, -4.3, .3), (x+.75, -3.7, .9), (x, -3.7, .9)], [(0,1,2,3)], 'linen'); box(x, -6.1, 0, x+.75, -4.0, .12, 'walnut')
    for x0, y0, x1, y1 in ((-29, -23.3, 29, -21.2), (-31.8, -20, -29.7, 18), (29.7, -20, 31.8, 18), (-26, 9, 26, 17)): box(x0, y0, 0, x1, y1, .6, 'stone')
    for i in range(12): veg(R.choice(['tree0', 'tree1']), -27+i*4.9, -22.2, .5, R.uniform(1.5, 2.2))
    for i in range(8): [veg(R.choice(['tree0', 'tree1']), x, -18+i*4.9, .5, R.uniform(1.5, 2.3)) for x in (-30.8, 30.8)]
    for i in range(12): veg(R.choice(['tree0', 'tree1']), -25+i*4.5, 13+R.uniform(-2, 2), .5, R.uniform(1.8, 2.5))
    for i in range(6): veg('tree0', 14+R.uniform(0, 12), -16+i*4, .1, R.uniform(1.3, 1.9))
    for i in range(54): veg(R.choice(['bush0', 'bush1', 'fern']), -28.5+i*1.06, -22.6+R.uniform(-.6, .6), .5, R.uniform(1.1, 1.8))
    for i in range(34): [veg('bush0', x+R.uniform(-.5, .5), -19.5+i*1.1, .5, R.uniform(1.1, 1.8)) for x in (-31, 31)]
    vines(-30, -24, 30, -24, .1, 50, 0, -1, 2.3); vines(-32.5, -21, -32.5, 18, .1, 30, -1, 0, 2.2); vines(32.5, -21, 32.5, 18, .1, 30, 1, 0, 2.2); box(13, 1, 0, 22, 8, 4.2, 'concrete')

# ------------------------------------------------ river island
R = rng(9)
with part('island'):
    p = rounded(-76, -56, 76, 48, 28, 14); k = len(p); T = [(*q, 0.) for q in p]
    grid([[(*q, zz) for q in ring(p, o)] for o, zz in ((1.6, -4.5), (.5, -.35), (.75, -.35), (.75, -.05), (.1, 0))], 'quay', closed_u=True, smooth=30); obj('lawn', [(*q, -.01) for q in ring(p, .1)], [tuple(range(k))], 'grass')
    q = rounded(-36, -54.5, 36, 22, 6, 8); obj('plaza', [(*a, .01) for a in q], [tuple(range(len(q)))], 'paving')
    for i in range(7): box(-13, -56.9-i*.42, -.17*(i+1)-.6, 13, -56.3-i*.42, -.17*(i+1)+.17, 'stone')
    # forecourt drive and planting beds
    d = rounded(-74, -50, 74, 44, 25, 14); grid([[(*a, .015) for a in d], [(*a, .015) for a in ring(d, -5.2)]], 'asphalt', closed_u=True); grid([[(*a, .0) for a in ring(d, .16)], [(*a, .10) for a in ring(d, .16)], [(*a, .10) for a in d], [(*a, .0) for a in d]], 'stone', closed_u=True, smooth=20)
    for x in (-21, 21):
        lathe([(5.2,0),(5.25,.62),(4.9,.65),(4.9,.5),(.02,.56)], 'stone', (x, -35, 0), 48); lathe([(4.88,.57),(.02,.6)], 'soil', (x, -35, 0), 32); grid([[(x+5.27*math.cos(t), -35+5.27*math.sin(t), zz) for t in np.linspace(0, 2*np.pi, 48, endpoint=False)] for zz in (.04, .09)], 'glow_led', closed_u=True)
        veg('tree0', x, -35, .5, 2.2); [veg('bush0' if i % 2 else 'bush1', x+4*math.cos(i*.63), -35+4*math.sin(i*.63), .5, 1.2) for i in range(10)]; [veg('fern', x+2.4*math.cos(i*.9), -35+2.4*math.sin(i*.9), .5, 1.3) for i in range(7)]
    for i in range(60):
        a = i/60*len(p); j = int(a) % k; q = np.array(ring(p, -3.2 if i % 3 else -1.6)); x, y = q[j]+(q[(j+1) % k]-q[j])*(a % 1)
        if abs(x) < 17 and y < -40: continue
        veg(R.choice(['tree0','tree1']), x+R.uniform(-1.5,1.5), y+R.uniform(-1.5,1.5), 0, R.uniform(1.8, 3.0)); [veg('bush0', x+R.uniform(-3,3), y+R.uniform(-2,2), 0, R.uniform(1.2,2.2)) for _ in range(3)]
    # quay lamps
    for i in range(0, k, 2):
        x, y = ring(p, -.9)[i]; lathe([(.07,0),(.045,.3),(.03,3.4),(.001,3.42)], 'bronze', (x, y, 0), 8); lathe([(.001,3.4),(.14,3.45),(.16,3.62),(.001,3.75)], 'glow_shade', (x, y, 0), 10)

T = {}
for n, L in objs.items():
    for o in L: world_uv(o); [o.data.uv_layers.remove(l) for l in [l for l in o.data.uv_layers if l.name == 'lm']]
    j = join(L, n); T[n] = tris(j)
print('TRIS', T, 'instanced total', (T['bayl']+T['bayr'])*45 + T['crown']*5 + sum(v*(1 if q[-1] == '2' else 5 if q[-1] == '0' else 4) for q, v in T.items() if q.startswith('floor')))
print('PLANTS', {n: len(v) for n, v in planting.items()})
json.dump(planting, open(PLANT, 'w'), separators=(',', ':')); bpy.ops.wm.save_as_mainfile(filepath=OUT)
