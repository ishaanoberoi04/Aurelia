"""Budapest along the Danube: Chain Bridge, Parliament, embankment terraces, Castle Hill. usage: city.py <out.blend>
Placed far from the tower; metres; -Y is towards the viewer, +Y is behind the hotel."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
reset(); R = random.Random(2); st = 'quay'
def shell(x, y, z, w, d, h, rot=0, roof=True):
    """City block: façade tile on the walls, mansard on top."""
    c, s = math.cos(rot), math.sin(rot); T = lambda a, b, zz: (x+a*c-b*s, y+a*s+b*c, z+zz); q = [(-w/2,-d/2), (w/2,-d/2), (w/2,d/2), (-w/2,d/2)]; r = min(5, h*.28)
    V = []; F = []; U = []
    for i in range(4):
        a, b = q[i], q[(i+1)%4]; L = math.hypot(a[0]-b[0], a[1]-b[1]); n = max(1, round(L/4)); m = max(1, round(h/4)); k = len(V); o = R.randrange(6)
        V += [T(*a, 0), T(*b, 0), T(*b, h), T(*a, h)]; F.append((k, k+1, k+2, k+3)); U += [(o/6, 0), ((n+o)/6, 0), ((n+o)/6, m/4), (o/6, m/4)]
    obj('wall', V, F, 'city', None, U)
    if roof:
        i = 3.2; t = [(-w/2+i,-d/2+i), (w/2-i,-d/2+i), (w/2-i,d/2-i), (-w/2+i,d/2-i)]; k = [T(a*1.02, b*1.02, h) for a, b in q]+[T(a, b, h+r) for a, b in t]
        obj('roof', k, [(0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7), (4,5,6,7)], 'roof')
def quayline(pts, h=4):
    for (ax, ay), (bx, by) in zip(pts, pts[1:]): obj('q', [(ax, ay, -4.5), (bx, by, -4.5), (bx, by, h*0+.5), (ax, ay, .5)], [(0,1,2,3)], st)
def row(ax, ay, bx, by, n, hmin, hmax, depth=26, z=.5):
    L = math.hypot(bx-ax, by-ay); a = math.atan2(by-ay, bx-ax); t = 0
    while t < L-14: w = R.uniform(24, 46); w = min(w, L-t); c = t+w/2; shell(ax+math.cos(a)*c-math.sin(a)*depth/2, ay+math.sin(a)*c+math.cos(a)*depth/2, z, w-1, depth, R.choice([16, 20, 20, 24]) if hmax > 20 else R.uniform(hmin, hmax), a); t += w+(8 if R.random() < .2 else 0)
def spire(x, y, z, r, h, m='city'): lathe([(r, 0), (r, h*.55), (r*1.25, h*.56), (r*1.1, h*.6), (.05, h)], 'pale', (x, y, z), 8, smooth=20)
# far bank straight behind the hotel, bending with the river (left = north-west, right = east)
FAR = 330
quayline([(-1400, FAR+120), (-620, FAR+20), (-100, FAR), (420, FAR-10), (900, FAR-120), (1500, FAR-420)])
obj('land', [(-3000, FAR+200, .4), (-1400, FAR+120, .4), (-620, FAR+20, .4), (-100, FAR, .4), (420, FAR-10, .4), (900, FAR-120, .4), (1500, FAR-420, .4), (3200, FAR-900, .4), (3200, 3200, .4), (-3000, 3200, .4)], [tuple(range(10))], 'ground')
row(-1150, FAR+112, -640, FAR+50, 0, 16, 24); row(-280, FAR+30, 420, FAR+22, 0, 16, 24); row(430, FAR+20, 900, FAR-88, 0, 16, 24); row(920, FAR-100, 1480, FAR-370, 0, 16, 24)
for k in range(1, 6):
    for a, b in ((-1150, -300), (-280, 420), (430, 1000)): row(a+R.uniform(-20,20), FAR+30+k*52+(abs(a) > 1000)*50, b, FAR+30+k*52-(a == 430)*60, 0, 14, 22, 24, z=.5+k*1.5)
# Parliament
P = (-455, FAR+62)
shell(*P, .5, 210, 44, 22, 0); shell(P[0], P[1]-14, .5, 74, 46, 28, 0)
lathe([(15.5, 0), (15.5, 17), (17, 17.5), (16.4, 19), (15.4, 27), (12.5, 35), (8, 41), (3, 44.5), (2.4, 45), (2.2, 50), (1.4, 53), (.05, 66)], 'pale', (*P, 28), 32, smooth=30)
for t in range(16): a = t*math.pi/8; spire(P[0]+17.5*math.cos(a), P[1]+17.5*math.sin(a), 28, 1.0, 22)
for x in range(-100, 101, 14): spire(P[0]+x, P[1]-22, 18, .9, 17); spire(P[0]+x, P[1]+22, 18, .9, 17)
for x in (-104, 104, -38, 38):
    for y in (-22, 22): spire(P[0]+x, P[1]+y, 12, 2.6, 46)
# Chain Bridge, crossing the river to the left of the hotel
BXX = -300; y0, y1 = -330, FAR+5; ty = (-95, 150); dk = 9.5
box(BXX-7.5, y0, dk-1.2, BXX+7.5, y1, dk, 'pale'); 
for s in (-7, 7): box(BXX+s-.15, y0, dk, BXX+s+.15, y1, dk+1.2, 'bronze')
for y in ty:
    lathe([(10, -5), (10, 2), (9, 3), (8.6, dk-1)], st, (BXX, y, 0), 20, sx=1.25, sy=.7); 
    for s in (-1, 1): box(BXX+s*5.2-2.6, y-4, dk-1, BXX+s*5.2+2.6, y+4, dk+15, 'pale')
    ang = np.linspace(0, math.pi, 13); arch = [(BXX+3.0*math.cos(a), dk+11+3.0*math.sin(a)) for a in ang]
    for yy, f in ((y-4, 1), (y+4, -1)): v = [(x, yy, z) for x, z in arch]+[(x, yy, dk+17) for x, z in arch]; n = 13; obj('arch', v, [((i, i+1, i+1+n, i+n) if f < 0 else (i+n, i+1+n, i+1, i)) for i in range(n-1)], 'pale')
    grid([[(x, yy, z) for x, z in arch] for yy in (y-4, y+4)], 'pale', smooth=40); box(BXX-8.6, y-4.6, dk+15, BXX+8.6, y+4.6, dk+18, 'pale'); box(BXX-9.4, y-5.2, dk+18, BXX+9.4, y+5.2, dk+19.2, 'pale'); box(BXX-7, y-3.6, dk+19.2, BXX+7, y+3.6, dk+21.5, 'pale')
def chain(a, b, za, zb, sag):
    for s in (-7, 7):
        pts = [(BXX+s, a+(b-a)*t, za+(zb-za)*t-4*sag*t*(1-t)) for t in np.linspace(0, 1, 25)]; tube(pts, .42, 'bronze', 6); grid([[(p[0], p[1]-.0, p[2]+.45) for p in pts], [(p[0], p[1], p[2]+.75) for p in pts]], 'glow_city')
        for p in pts[1:-1]: box(p[0]-.09, p[1]-.09, dk, p[0]+.09, p[1]+.09, p[2], 'bronze')
chain(ty[0], ty[1], dk+17, dk+17, 15); chain(ty[0], y0+60, dk+17, dk+2, 5); chain(ty[1], FAR-25, dk+17, dk+2, 5)
# Castle Hill to the right, with the palace
def hill(cx, cy, rx, ry, h, n=56, m=14, seed=0, z=.3, mt='hill'):
    r = random.Random(seed); ph = [r.random()*6 for _ in range(6)]; Prof = []
    for j in range(m+1):
        t = j/m; Prof.append([(cx+rx*(1-t)*(1+.10*math.sin(3*a+ph[0])+.05*math.sin(7*a+ph[1]))*math.cos(a), cy+ry*(1-t)*(1+.10*math.sin(2*a+ph[2])+.05*math.sin(5*a+ph[3]))*math.sin(a), z+h*smoothstep(t*1.15)*(1+.03*math.sin(9*a+t*8))) for a in np.linspace(0, 2*np.pi, n, endpoint=False)])
    return grid(Prof, mt, closed_u=True, smooth=80)
def smoothstep(x): x = min(1, max(0, x)); return x*x*(3-2*x)
hill(560, FAR+330, 420, 190, 52, seed=1); C = (560, FAR+300)
shell(*C, 46, 230, 30, 20, .04); shell(C[0]-100, C[1]-6, 46, 42, 44, 24, .04); shell(C[0]+105, C[1]-6, 46, 42, 44, 24, .04); shell(C[0], C[1]-6, 46, 60, 42, 26, .04)
lathe([(11, 0), (11, 10), (12, 10.5), (11.4, 12), (10.6, 18), (7.8, 24), (3, 27), (2, 27.5), (1.8, 32), (.05, 38)], 'copper', (C[0], C[1]-4, 72), 28, smooth=30)
spire(330, FAR+300, 34, 5, 62); shell(345, FAR+306, 34, 44, 20, 18, .1)
# hills on the horizon
for i, (x, y, rx, ry, h) in enumerate(((-1500, 1900, 900, 400, 150), (-700, 2300, 900, 420, 190), (200, 2500, 1000, 420, 165), (1100, 2200, 900, 430, 235), (1900, 1500, 800, 420, 210), (-2300, 1300, 800, 420, 140))): hill(x, y, rx, ry, h, 48, 8, 10+i, 0, 'hillfar')
# the bank behind the camera, seen from the suites
NEAR = -520
quayline([(1500, NEAR+60), (500, NEAR), (-500, NEAR), (-1500, NEAR+90)]); obj('land2', [(3200, NEAR+100, .4), (1500, NEAR+60, .4), (500, NEAR, .4), (-500, NEAR, .4), (-1500, NEAR+90, .4), (-3200, NEAR+200, .4), (-3200, -3200, .4), (3200, -3200, .4)], [tuple(range(8))], 'ground')
for k in range(6):
    for a, b in ((1300, 520), (480, -480), (-520, -1300)): row(a, NEAR-34-k*54, b, NEAR-34-k*54, 0, 14, 22, z=.5+k*1.2)
shell(120, NEAR-60, .5, 60, 60, 34, 0); lathe([(14, 0), (14, 12), (15, 12.5), (13, 22), (8, 29), (3, 32), (2.4, 38), (.05, 47)], 'copper', (120, NEAR-60, 34), 28, smooth=30)
for x in (92, 148): spire(x, NEAR-32, 20, 4, 48)
for i, (x, y, rx, ry, h) in enumerate(((-900, -2000, 1000, 420, 210), (300, -2300, 1000, 420, 160), (1500, -1900, 900, 420, 190))): hill(x, y, rx, ry, h, 48, 8, 30+i, 0, 'hillfar')
# embankment trees and lamps are instanced in the browser from these lines
for o in bpy.data.objects:
    world_uv(o)
    for l in [l for l in o.data.uv_layers if l.name == 'lm']: o.data.uv_layers.remove(l)
j = join(list(bpy.data.objects), 'city'); print('TRIS', tris(j), [m.name for m in j.data.materials]); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1])
