"""Rooms and furniture shared by the three layouts. Import after setting argv: <polyhaven dir> <out.blend>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SRC, OUT = sys.argv[1], sys.argv[2]
reset(); D, H, BAL = 10.5, 2.75, 2.2
tag = {}                                   # object -> export group
def group(name):
    class G(Group):
        def __exit__(s, *a): super().__exit__(); [tag.setdefault(o.name, name) for o in s.o]
    return G()
caps = []
def wall(x0, y0, x1, y1, m='plaster', z0=0, z1=H):
    box(x0, y0, z0, x1, y1, z1, m); 
    if z1 == H: caps.append((x0, y0, x1, y1))

def glaze(a0, a1, n, axis, c, sign, slide=None, z1=H):
    t, d = .05, .09
    P = lambda a, b, z0, z, e0=-d/2, e1=d/2: box(a, c+e0, z0, b, c+e1, z, 'bronze', .004) if axis == 'x' else box(c+e0, a, z0, c+e1, b, z, 'bronze', .004)
    P(a0, a1, 0, .05); P(a0, a1, z1-.09, z1); w = (a1 - a0) / n
    for i in range(n + 1): P(a0 + i*w - t/2, a0 + i*w + t/2, .05, z1-.09)
    for i in range(n):
        o = i + 1 if i == slide else i; off = .035 if i == slide else 0
        x0, x1 = a0 + o*w + t/2, a0 + (o+1)*w - t/2
        with group('glass'): (box(x0, c-.006+off, .05, x1, c+.006+off, z1-.09, 'glass_window') if axis == 'x' else box(c-.006, x0, .05, c+.006, x1, z1-.09, 'glass_window'))
        if i == slide: P(x0-t, x0, .05, z1-.09, off, off+.05)
def down(x, y): cyl(x, y, H-.012, H+.02, .045, 'bronze', 16); cyl(x, y, H-.016, H-.010, .032, 'glow_spot', 12)
# ---------------------------------------------------------------- furniture kit
def arc_body(cx, cy, sec, a0, a1, m, n=64, cap=.5, facing=0):
    """Sweeps an upholstery section (r, z) round an arc and rounds both ends off."""
    sec = np.array(sec, float); c = (sec.min(0) + sec.max(0)) / 2; R = c[0]; P = []
    e = cap / R; T = np.concatenate([a0 + e*(1-np.cos(np.linspace(0, np.pi/2, 8))), np.linspace(a0+e, a1-e, n)[1:-1], a1 - e*(1-np.cos(np.linspace(np.pi/2, 0, 8)))])
    for t in T:
        s = min(1, (t - a0) / e, (a1 - t) / e); s = max(.02, math.sqrt(max(0, 1 - (1 - s)**2)))
        q = c + (sec - c) * [s, .55 + .45 * s] if s > .03 else c + (sec - c) * [.02, .5]
        P.append([(cx + r*math.cos(t), cy + r*math.sin(t), z) for r, z in q])
    return grid(P, m, closed_u=True, smooth=180, name='body')
def rsec(r0, r1, z0, z1, k=.1, n=7, crown=0.):
    out = []
    for (cx, cz, s) in ((r1-k, z0+k, -90), (r1-k, z1-k, 0), (r0+k, z1-k, 90), (r0+k, z0+k, 180)):
        for i in range(n): t = math.radians(s + 90*i/(n-1)); out.append((cx + k*math.cos(t), cz + k*math.sin(t)))
    if crown:
        top = [(r0+k + (r1-r0-2*k)*(1-i/6), z1 + crown*math.sin(math.pi*i/6)) for i in range(1, 6)]; out = out[:2*n] + top + out[2*n:]
    return out
def barrel(x, y, face, m='velvet'):
    with Group() as g:
        P = []
        for t in np.linspace(math.radians(-128), math.radians(128), 49):
            k = abs(t) / math.radians(128); h = .74 - .17 * smoothstep(.35, 1, k); e = max(.25, math.sqrt(max(0, 1 - max(0, (k-.93)/.07)**2)))
            s = rsec(.335 + .04*(1-e), .43 - .04*(1-e), .10, h - .03*(1-e), .045, 6); P.append([(r*math.cos(t), r*math.sin(t), z) for r, z in s])
        grid(P, m, closed_u=True, smooth=180); lathe([(0,.1),(.30,.1),(.335,.13),(.345,.36),(.33,.41),(.27,.435),(.12,.445),(0,.447)], m, n=48, smooth=180); lathe([(0,.0),(.33,.0),(.34,.02),(.34,.09),(.31,.1),(0,.1)], 'dark', n=48)
    return move(g.o, x, y, rz=face)
def smoothstep(a, b, x): t = min(1, max(0, (x-a)/(b-a))); return t*t*(3-2*t)
def dome_lamp(x, y, z, s=1.):
    with Group() as g:
        lathe([(0,0),(.075,0),(.08,.006),(.08,.02),(.05,.026),(.046,.03),(.046,.20),(.052,.21),(0,.215)], 'brass', n=32)
        lathe([(0,.40),(.05,.395),(.11,.365),(.15,.31),(.165,.235),(.158,.235),(.143,.305),(.105,.355),(0,.385)], 'bronze', n=40); lathe([(0,.22),(.04,.23),(.05,.27),(0,.32)], 'glow_lamp', n=16)
    return move(g.o, x, y, z, s=s)
def floor_lamp(x, y, dx=0, dy=0):
    lathe([(0,0),(.15,0),(.155,.01),(.15,.022),(0,.025)], 'bronze', (x, y, 0), 36); tube(fillet([(x, y, .02), (x, y, 1.62), (x+dx, y+dy, 1.62)], .06), .011, 'bronze')
    lathe([(.205,0),(.215,.28),(.21,.28),(.2,0)], 'glow_shade', (x+dx, y+dy, 1.36), 40); 
def books(x, y, z, seed=0, n=3):
    r = random.Random(seed); 
    for i in range(n):
        w, d, h = .26 - i*.02, .19 - i*.012, .022 + r.random()*.014
        with Group() as g: box(-w/2, -d/2, 0, w/2, d/2, h, r.choice(['books','linen','velvet','leather','stone']), .003); box(-w/2+.004, -d/2-.001, .004, w/2-.003, d/2-.004, h-.004, 'white')
        move(g.o, x, y, z, rz=r.uniform(-.25, .25)); z += h
    return z
def vase(n, x, y, z, h):
    o = import_model(f'{SRC}/{n}/{n}.gltf'); s = drop(o); [decimate(q, .3) for q in o]
    for q in o: q.data.materials.clear(); q.data.materials.append(M('ceramic')); [q.data.uv_layers.remove(l) for l in list(q.data.uv_layers)]; shade(q, 60)
    return move(o, x, y, z, s=h/s[2])

def dining_chair(x, y, f):
    with Group() as g:
        lathe([(0,.40),(.2,.40),(.235,.42),(.24,.455),(.2,.48),(0,.487)], 'boucle', n=36, smooth=180, sy=.95); P = []
        for t in np.linspace(-1.75, 1.75, 33):
            k = abs(t)/1.75; h = .79 - .13*smoothstep(.3, 1, k); e = max(.3, math.sqrt(max(0, 1-max(0, (k-.9)/.1)**2))); P.append([(r*math.cos(t), r*math.sin(t)*.95, zz) for r, zz in rsec(.225+.01*(1-e), .27-.01*(1-e), .44, h, .022, 5)])
        grid(P, 'boucle', closed_u=True, smooth=180)
        for a in (.75, 2.4, -.75, -2.4): tube([(.17*math.cos(a), .17*math.sin(a), .41), (.23*math.cos(a), .23*math.sin(a), 0)], .014, 'walnut', 10)
    return move(g.o, x, y, rz=f)
def plant(n, names, x, y, z, h, rz=0, dec=None, pot=None):
    o = import_model(f'{SRC}/{n}/{n}.gltf', names=names); s = drop(o)
    for q in o:
        if dec: decimate(q, dec)
        for i, m in enumerate(q.data.materials): q.data.materials[i] = mat('plant_' + m.name.split('.')[0], (.12, .2, .06), .6)
    return move(o, x, y, z, rz=rz, s=h/s[2])

# ---------------------------------------------------------------- fitted pieces, modelled where the suite has them and moved into place elsewhere
def kitchen(dx=0, front='walnut', stone='travertine'):
    with Group() as g:
        x0, x1, y0 = 2.0, 5.65, 9.78
        box(x0, y0+.05, 0, x1, 10.38, .09, 'dark'); n = 5; w = (x1-x0)/n
        for i in range(n):
            for z0, z1 in (((.1, .86),) if i in (1, 3) else ((.1, .47), (.48, .86))): box(x0+i*w+.002, y0, z0, x0+(i+1)*w-.002, 10.38, z1-.004, front, .003); box(x0+i*w+.03, y0-.004, z1-.03, x0+(i+1)*w-.03, y0+.01, z1-.018, 'bronze')
        box(x0-.01, y0-.02, .86, x1, 10.38, .89, stone, .004); box(x0, 10.35, .89, x1, 10.39, 1.5, stone)
        box(x0, 10.05, 1.5, x0+w*1.4, 10.38, 2.3, front, .003); box(x1-w*1.4, 10.05, 1.5, x1, 10.38, 2.3, front, .003); box(x0+w*1.4+.01, 9.92, 1.62, x1-w*1.4-.01, 10.38, H, stone, .004)
        for a, b in ((x0, x0+w*1.4), (x1-w*1.4, x1)): box(a+.02, 10.1, 1.488, b-.02, 10.12, 1.499, 'glow_strip'); 
        box(x0, 10.3, 2.3, x1, 10.38, H, 'plaster')
        box(3.45, 9.88, .888, 4.25, 10.28, .896, 'black', .002)
        for x in (3.65, 4.05):
            for y in (9.98, 10.17): lathe([(.06,.0),(.075,.0),(.075,.002),(.06,.002)], 'steel', (x, y, .897), 28)
        # tall units: ovens and fridge
        for a, b in ((x1+.01, 6.42), (6.43, 7.27)): box(a, 9.76, .09, b-.003, 10.38, 2.42, front, .003); box(a, 9.8, 0, b, 10.38, .09, 'dark')
        box(x1, 9.8, 2.42, 7.3, 10.38, H, 'plaster'); 
        for z in (.95, 1.42): box(5.70, 9.745, z, 6.38, 9.77, z+.44, 'black', .004); box(5.76, 9.71, z+.37, 6.32, 9.725, z+.385, 'steel', .004)
        box(6.50, 9.72, .7, 6.515, 9.735, 1.9, 'bronze', .004)
        # island with waterfall ends
        a, b, c, d = 2.55, 5.65, 8.0, 8.85
        box(a, c, .86, b, d, .90, stone, .004); box(a, c, 0, a+.04, d, .862, stone, .003); box(b-.04, c, 0, b, d, .862, stone, .003); box(a+.04, c+.28, .08, b-.04, d-.02, .86, front); box(a+.04, c+.3, 0, b-.04, d-.05, .08, 'dark')
        fluted(a+.04, b-.04, .08, .86, c+.28, front, axis='x', face=-1); box(a+.05, c+.262, .845, b-.05, c+.272, .855, 'glow_strip')
        box(4.55, 8.42, .895, 5.15, 8.76, .902, 'steel', .002); box(4.57, 8.44, .899, 5.13, 8.74, .9035, 'dark')
        tube(fillet([(4.85, 8.80, .9), (4.85, 8.80, 1.27), (4.85, 8.56, 1.27), (4.85, 8.56, 1.17)], .11, 8), .011, 'brass', 12); cyl(4.85, 8.80, .9, .925, .022, 'brass', 20); vase('ceramic_vase_04', 2.95, 8.55, .9, .26); books(3.5, 8.6, .9, 41, 2)
        for i in range(3): box(2.25+i*.02, 10.30+i*.012, .892, 2.5+i*.03, 10.315+i*.012, 1.26-i*.04, front, .004)
        for x in (3.1, 4.1, 5.1):
            with Group() as stool:
                lathe([(0,.62),(.17,.62),(.195,.64),(.2,.67),(.17,.69),(0,.695)], 'boucle', n=32, smooth=180); P = []
                for t in np.linspace(-1.5, 1.5, 25): k = abs(t)/1.5; P.append([(r*math.cos(t), r*math.sin(t), zz) for r, zz in rsec(.185, .225, .66, .90-.12*k*k, .02, 5)])
                grid(P, 'boucle', closed_u=True, smooth=180); ang = np.linspace(0, 2*np.pi, 32, endpoint=False); tube([(.175*math.cos(t), .175*math.sin(t), .22) for t in ang], .007, 'bronze', 8, True)
                for k in (.78, 2.36, -.78, -2.36): tube([(.13*math.cos(k), .13*math.sin(k), .62), (.2*math.cos(k), .2*math.sin(k), 0)], .011, 'bronze', 8)
            move(stool.o, x, 7.72, rz=-math.pi/2)
    return move(g.o, dx)
def tub(dx=0, dy=0, m='travertine'):
    with Group() as g:
        lathe([(0,0),(.27,0),(.31,.02),(.36,.2),(.395,.42),(.41,.55),(.405,.568),(.385,.57),(.37,.555),(.35,.42),(.30,.2),(.24,.12),(0,.10)], m, (12.05, 7.35, 0), 72, sy=2.0)
        cyl(11.35, 7.35, 0, .02, .05, 'brass', 24); tube(fillet([(11.35, 7.35, 0), (11.35, 7.35, .98), (11.62, 7.35, .98), (11.62, 7.35, .84)], .09, 8), .014, 'brass', 12)
    return move(g.o, dx, dy)
def vanity(dx=0, dy=0, m='travertine'):
    with Group() as g:
        box(8.35, 9.86, .52, 11.0, 10.38, .84, m, .006); box(8.4, 10.3, .49, 10.95, 10.33, .515, 'glow_strip')
        for x in (9.05, 10.3):
            lathe([(0,.012),(.13,.014),(.175,.06),(.19,.115),(.185,.12),(.17,.065),(0,.03)], 'ceramic', (x, 10.08, .838), 44); tube(fillet([(x, 10.31, .84), (x, 10.31, 1.06), (x, 10.15, 1.06)], .05, 6), .010, 'brass', 10)
        box(8.6, 10.355, 1.12, 10.75, 10.375, 2.12, 'mirror', .002); box(8.62, 10.376, 1.14, 10.73, 10.38, 2.10, 'glow_strip')
        for x in (8.45, 10.9): box(x-.03, 10.30, 1.35, x+.03, 10.36, 1.85, 'glow_shade', .012, 3); box(x-.018, 10.355, 1.30, x+.018, 10.38, 1.90, 'brass')
    return move(g.o, dx, dy)
def shower(dx=0, dy=0):
    with Group() as g:
        # shower
        box(11.4, 9.0, 0, 11.42, 10.38, .012, 'bronze'); cyl(12.2, 9.9, 2.18, 2.2, .14, 'brass', 40); tube(fillet([(12.2, 9.9, 2.2), (12.2, 9.9, 2.32), (12.2, 10.38, 2.32)], .05), .011, 'brass'); box(12.1, 10.36, 1.05, 12.3, 10.38, 1.15, 'brass', .004)
    return move(g.o, dx, dy)
def toilet(dx=0, dy=0):
    with Group() as g:
        # wall-hung toilet
        lathe([(0,0),(.11,.0),(.15,.06),(.18,.16),(.185,.2),(.18,.215),(0,.217)], 'ceramic', (7.78, 7.4, .2), 40, sx=1.35); box(7.47, 7.24, .22, 7.72, 7.56, .40, 'ceramic', .03, 3); box(7.47, 7.28, 1.0, 7.485, 7.52, 1.16, 'brass', .003)
        tube([(7.5, 8.5, 1.5), (7.5, 9.1, 1.5)], .01, 'brass')
    return move(g.o, dx, dy)
def duvet(by, mattress):
    """Real cloth simulation, so the folds are physical. The settled mesh is cached next to the output file."""
    cache = os.path.join(os.path.dirname(SRC), 'duvet.npz')
    if os.path.exists(cache):
        z = np.load(cache); o = obj('duvet', z['v'], z['f'].tolist(), 'linen'); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); return shade(o, 180)
    n, m = 96, 104; X = np.linspace(8.22, 10.02, n); Y = np.linspace(by-1.30, by+1.30, m)
    V = [(x, y, .70 + .05*math.sin(x*7+y*3)*math.sin(y*6)) for y in Y for x in X]
    o = obj('duvet', V, [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(m-1) for i in range(n-1)], 'linen', None, None, [((x-8), (y-by+2)) for y in Y for x in X])
    col = []
    for q in (mattress, box(7.55, by-.98, .10, 9.68, by+.98, .34, 'linen', .05), box(7, 0, -.1, 12, 6, .03, 'dark')): q.modifiers.new('c', 'COLLISION'); q.collision.thickness_outer = .012; q.collision.cloth_friction = 12; col.append(q)
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 4; s.bending_stiffness = 1.2; s.shrink_min = -.045
    c.collision_settings.use_self_collision = True; c.collision_settings.self_distance_min = .008; c.collision_settings.distance_min = .012; c.collision_settings.collision_quality = 3
    F = 42; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = F; c.point_cache.frame_end = F
    for f in range(1, F+1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    for q in col[1:]: bpy.data.objects.remove(q)
    mattress.modifiers.clear()
    t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = .03; t.offset = 1; sm = o.modifiers.new('s', 'SMOOTH'); sm.iterations = 2; sm.factor = .4
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='t'); bpy.ops.object.modifier_apply(modifier='s'); shade(o, 180)
    P = np.array([v.co for v in o.data.vertices]); print('duvet bounds', P.min(0).round(2), P.max(0).round(2)); np.savez(cache, v=P, f=np.array([list(p.vertices) for p in o.data.polygons if len(p.vertices) == 4])); return o
def bed(dx=0, dy=0, rz=0, head='boucle', accent='velvet', wood='walnut', bench=True):
    """King bed, bedside tables and lamps. Built against a wall at x = 7.45, centred on y = 2.6, then moved."""
    by = 2.6
    with Group() as g:
        box(7.55, by-.98, .10, 9.68, by+.98, .34, 'linen', .05, 4); box(7.7, by-.85, 0.02, 9.55, by+.85, .1, 'dark')
        box(7.49, by-1.02, .1, 7.60, by+1.02, 1.12, head, .045, 5); mattress = box(7.62, by-.93, .34, 9.63, by+.93, .60, 'linen', .07, 5)
        for i, (off, x, tilt, w, h, m) in enumerate(((-.47,7.80,62,.74,.50,'linen'), (.47,7.80,62,.74,.50,'linen'), (-.46,7.98,54,.68,.46,'linen'), (.46,7.98,54,.68,.46,'linen'), (0,8.16,52,.55,.34,accent))):
            cushion(w, h, .20, m, (x, by+off, .62+h*.42), (math.radians(tilt), 0, math.pi/2), puff=.45, seed=50+i, res=18)
        for s in (-1, 1):
            c = by + s*1.36; box(7.49, c-.29, .34, 7.92, c+.29, .52, wood, .006); box(7.915, c-.27, .428, 7.924, c+.27, .432, 'dark'); dome_lamp(7.68, c, .52)
            box(7.52, c-.27, .325, 7.54, c+.27, .335, 'glow_strip')
        duvet(by, mattress); f = box(8.2, by-.96, .628, 8.62, by+.96, .672, 'linen', .02, 3); bpy.data.objects.remove(f)
        if bench:
            # upholstered bench
            box(9.98, by-.7, .36, 10.40, by+.7, .47, head, .04, 4)
            for y in (by-.6, by+.6): tube(fillet([(10.04, y, .37), (10.04, y, .012), (10.34, y, .012), (10.34, y, .37)], .03), .011, 'bronze')
    return move(g.o, dx, dy, rz=rz, about=(7.45, by, 0))

# ---------------------------------------------------------------- pieces used by the room and the penthouse
def sq(cx, cy, a, b, p): return [(cx+math.copysign(abs(math.cos(t))**p, math.cos(t))*a, cy+math.copysign(abs(math.sin(t))**p, math.sin(t))*b) for t in np.linspace(0, 2*np.pi, 72, endpoint=False)]
def rug(cx, cy, a, b, p=.2, m='rug'): return grid([[(cx+(x-cx)*f, cy+(y-cy)*f, z) for x, y in sq(cx, cy, a, b, p)] for f, z in ((1, .002), (1, .016), (.993, .022), (.6, .022), (.02, .022))], m, closed_u=True, smooth=40)
def cove(o, i, m='plaster'):
    """Ceiling with a raised field, lit from a hidden ledge. o = outer, i = raised rectangle."""
    (x0, y0, x1, y1), (a, b, c, d), z = o, i, H
    for q in ((x0, y0, x1, b), (x0, d, x1, y1), (x0, b, a, d), (c, b, x1, d)): box(q[0], q[1], z, q[2], q[3], z+.03, m)
    box(a-.15, b-.15, z+.17, c+.15, d+.15, z+.2, m)
    for q in ((a-.15, b-.13, c+.15, b-.11), (a-.15, d+.11, c+.15, d+.13), (a-.13, b-.15, a-.11, d+.15), (c+.11, b-.15, c+.13, d+.15)): box(q[0], q[1], z+.05, q[2], q[3], z+.075, 'glow_cove')
    for q in ((a-.15, b-.15, c+.15, b-.14), (a-.15, d+.14, c+.15, d+.15), (a-.15, b-.15, a-.14, d+.15), (c+.14, b-.15, c+.15, d+.15)): box(q[0], q[1], z+.03, q[2], q[3], z+.17, m)
def pendants(xs, y):
    for x in xs:
        lathe([(0, .19), (.02, .19), (.05, .175), (.10, .145), (.135, .09), (.15, 0), (.143, 0), (.128, .085), (.09, .135), (0, .165)], 'brass', (x, y, 1.82), 40)
        cyl(x, y, 2.0, H, .006, 'bronze', 8); lathe([(0, .05), (.03, .06), (.045, .1), (0, .14)], 'glow_bulb', (x, y, 1.8), 14)
def jambs(axis, c0, c1, a, b, m='walnut', h=2.34):
    """Timber lining round a doorway a..b in a wall spanning c0..c1."""
    B = (lambda p, q, z0, z1: box(p, c0-.04, z0, q, c1+.04, z1, m, .004)) if axis == 'x' else (lambda p, q, z0, z1: box(c0-.04, p, z0, c1+.04, q, z1, m, .004))
    B(a-.04, a+.02, 0, h); B(b-.02, b+.04, 0, h); B(a-.04, b+.04, h-.04, h+.02)
def door(axis, c0, c1, a, b, wallm='plaster', h=2.32):
    """Lintel above an opening, its lining and the cap for the cutaway."""
    q = (a, c0, b, c1) if axis == 'x' else (c0, a, c1, b); box(q[0], q[1], h, q[2], q[3], H, wallm); caps.append(q); jambs(axis, c0, c1, a, b, h=h)
def balcony(W, planters, right='rail', left=None):
    n = max(3, round(W/1.6)); w = (W-.15)/n
    box(-.1, -BAL, -.03, W, -.02, 0, 'travertine'); box(0, -BAL+.035, 1.04, W, -BAL+.105, 1.075, 'bronze', .006)
    for i in range(n+1): x = .05+i*w; box(x-.012, -BAL+.05, 0, x+.012, -BAL+.09, 1.04, 'bronze', .003)
    if right == 'rail': box(W-.1, -BAL+.05, 1.04, W-.03, 0, 1.075, 'bronze', .006)
    else: box(W-.09, -BAL+.02, 0, W, -.02, H, 'stone', .01)
    if left: box(-.1, -BAL+.02, 0, 0, -.02, H, 'stone', .01)
    for x0, x1 in planters: box(x0, -BAL+.14, 0, x1, -BAL+.56, .46, 'stone', .012); box(x0+.05, -BAL+.19, .40, x1-.05, -BAL+.51, .463, 'soil')
    with group('glass'):
        for i in range(n): x = .05+i*w; box(x+.03, -BAL+.064, .06, x+w-.03, -BAL+.076, 1.03, 'glass_rail')
        if right == 'rail': box(W-.07, -BAL+.12, .06, W-.058, -.06, 1.03, 'glass_rail')
def planting(planters, seed=5):
    r = random.Random(seed)
    for x0, x1 in planters:
        n = max(3, round((x1-x0)/.46))
        for i in range(n): plant('calathea_orbifolia_01' if i % 2 else 'fern_02', None, x0+.3+i*(x1-x0-.6)/(n-1), -1.85+r.uniform(-.04, .04), .42, r.uniform(.4, .62), r.uniform(0, 6), .3)
def pot(x, y, h=1.75, m='travertine', kind='d', rz=.4, s=1.):
    with Group() as g: lathe([(0,0),(.17,0),(.2,.02),(.25,.2),(.265,.36),(.25,.46),(.235,.46),(.24,.36),(.2,.4),(0,.4)], m, n=48); lathe([(0,.40),(.235,.40)], 'soil', n=32)
    move(g.o, x, y, s=s)
    with group('plants'): plant('pachira_aquatica_01', [f'pachira_aquatica_01_bark_{kind}', f'pachira_aquatica_01_leaves_{kind}'], x, y, .36*s, h, rz, .5)
def sofa(x, y, rz, L, m='boucle', accent='velvet', seed=0):
    """Straight sofa facing +y before it is turned."""
    n = max(2, round((L-.4)/.95)); w = (L-.4)/n
    with Group() as g:
        box(-L/2+.08, -.42, 0, L/2-.08, .42, .09, 'dark'); box(-L/2, -.5, .09, L/2, .5, .30, m, .05, 4); box(-L/2, -.5, .2, L/2, -.24, .78, m, .1, 6)
        for s in (-1, 1): box(min(s*L/2, s*(L/2-.21)), -.5, .2, max(s*L/2, s*(L/2-.21)), .5, .60, m, .085, 6)
        for i in range(n): box(-L/2+.2+i*w+.004, -.27, .27, -L/2+.2+(i+1)*w-.004, .50, .455, m, .065, 5); cushion(w*.94, .46, .2, m, (-L/2+.2+(i+.5)*w, -.17, .66), (math.radians(-74), 0, 0), seed=seed+i, puff=.5)
        for i, (s, c) in enumerate(((-1, accent), (1, 'linen'))): cushion(.44, .44, .16, c, (s*(L/2-.44), -.03, .66), (math.radians(-68), 0, s*.35), seed=seed+20+i)
    return move(g.o, x, y, rz=rz)
def round_table(x, y, r, h, m='travertine', foot='bronze'): return lathe([(0,0),(r*.55,0),(r*.56,.02),(r*.18,.06),(r*.14,h*.5),(r*.2,h-.05),(r*.9,h-.035),(r,h-.02),(r,h-.006),(r*.985,h),(0,h)], m, (x, y, 0), 56)
def screen(axis, c, a, b, z0, z1, face):
    t = .035*face; q = (min(c, c+t), a, max(c, c+t), b) if axis == 'y' else (a, min(c, c+t), b, max(c, c+t)); box(q[0], q[1], z0, q[2], q[3], z1, 'black', .006)
def bookcase(x, y0, y1, depth=.36, face=1, seed=0, wood='walnut', levels=(.09, .52, .95, 1.38, 1.81, 2.24)):
    """Full-height shelving on a wall at x, looking along +x or -x."""
    r = random.Random(seed); X = lambda a: x+face*a; bx = lambda a, b, *q, **k: box(min(X(a), X(b)), q[0], q[1], max(X(a), X(b)), q[2], q[3], q[4], *q[5:]); n = max(2, round((y1-y0)/.95)); w = (y1-y0)/n
    bx(0, .02, y0, 0, y1, H, 'dark')
    for i in range(n+1): y = y0+i*w; bx(0, depth, y-.014, 0, y+.014, H, wood)
    for z in levels+(H-.02,): bx(0, depth, y0, z-.022, y1, min(z, H), wood)
    for z in levels[1:]: bx(depth-.05, depth-.035, y0+.02, z-.03, y1-.02, z-.023, 'glow_strip')
    for i in range(n):
        for k, z in enumerate(levels):
            y = y0+i*w+.05; end = y0+(i+1)*w-.05; mode = r.random()
            if mode < .62:                                                   # a run of upright books with the last one leaning
                stop = y+(end-y)*r.uniform(.45, .95)
                while y < stop: t = r.uniform(.018, .045); h = r.uniform(.19, .29); bx(.06, .06+r.uniform(.15, .2), y, z, min(y+t-.002, end), z+h, r.choice(['books','books','linen','leather','velvet','ink','stone','dark'])); y += t
            elif mode < .8: books(X(.19), (y+end)/2, z, r.randrange(999), r.choice((2, 3, 4)))
            else: vase(r.choice(('ceramic_vase_01', 'ceramic_vase_02', 'ceramic_vase_04')), X(.19), (y+end)/2, z, r.uniform(.2, .3))
def wardrobe(x, y0, y1, face=1, depth=.6, seed=0, wood='walnut'):
    """Open dressing-room joinery: drawers below, hanging rail and lit shelves above."""
    r = random.Random(seed); X = lambda a: x+face*a; bx = lambda a, b, y0, z0, y1, z1, m, *e: box(min(X(a), X(b)), y0, z0, max(X(a), X(b)), y1, z1, m, *e); n = max(2, round((y1-y0)/1.0)); w = (y1-y0)/n
    bx(0, .02, y0, 0, y1, 2.5, wood); bx(0, depth, y0, 0, y1, .08, 'dark'); bx(0, depth, y0, 2.46, y1, 2.5, wood); bx(0, depth, y0, 2.5, y1, H, 'plaster')
    for i in range(n+1): bx(0, depth, y0+i*w-.015, .08, y0+i*w+.015, 2.46, wood)
    for i in range(n):
        a, b = y0+i*w+.02, y0+(i+1)*w-.02; bx(depth-.05, depth-.035, a, 2.44, b, 2.455, 'glow_strip')
        for k in range(2): bx(.02, depth-.01, a, .09+k*.24, b, .32+k*.24, wood, .003); bx(depth-.012, depth-.002, a+.05, .295+k*.24, b-.05, .305+k*.24, 'bronze')
        if i % 2 == 0:
            tube([(X(.3), a, 2.12), (X(.3), b, 2.12)], .011, 'brass', 8); y = a+.05
            while y < b-.07: t = r.uniform(.035, .06); h = r.uniform(.8, 1.15); bx(.09, .51, y, 2.06-h, y+t, 2.07, r.choice(['linen', 'curtain', 'ink', 'dark', 'boucle', 'velvet', 'stone']), .016, 3); y += t+r.uniform(.008, .03)
        else:
            for z in (.98, 1.4, 1.82): bx(.02, depth-.04, a, z-.02, b, z, wood); bx(depth-.08, depth-.07, a, z-.028, b, z-.021, 'glow_strip')
            for z in (.58, .98, 1.4, 1.82):
                if r.random() < .55: [bx(.12, .46, a+.08+j*.4, z+.001, a+.4+j*.4, z+r.uniform(.12, .22), r.choice(['linen', 'boucle', 'curtain']), .03, 3) for j in range(2) if a+.4+j*.4 < b]
                else: bx(.1, .44, a+.1, z+.001, b-.12, z+.2, r.choice(['leather', 'stone', 'walnut']), .012, 2)
def fireplace(x, y0, y1, depth=.38, face=-1, m='nero'):
    X = lambda a: x+face*a; bx = lambda a, b, y0, z0, y1, z1, m, *e: box(min(X(a), X(b)), y0, z0, max(X(a), X(b)), y1, z1, m, *e); a, b = y0+.32, y1-.32
    bx(0, depth, y0, 0, y1, .42, m, .004); bx(0, depth, y0, .90, y1, H, m, .004); bx(0, depth, y0, .42, a, .90, m); bx(0, depth, b, .42, y1, .90, m); bx(.01, .04, a, .42, b, .90, 'black'); bx(.10, .24, a+.12, .421, b-.12, .455, 'bronze'); r = random.Random(4); y = a+.2
    while y < b-.2: h = r.uniform(.10, .24); lathe([(.001, 0), (.020, h*.18), (.024, h*.38), (.013, h*.72), (.001, h)], 'glow_fire', (X(.17)+r.uniform(-.02, .02), y, .45), 9, smooth=180); y += r.uniform(.035, .06)
    bx(depth, depth+.36, y0-.1, .26, y1+.1, .32, 'travertine', .006); bx(depth, depth+.30, y0, 0, y1, .26, 'dark')
def piano(x, y, rz):
    """Concert grand: keyboard along x at y = 0, tail towards +y, lid open."""
    key = [(-.76, 0), (.76, 0), (.76, .42), (.755, .78), (.66, 1.04), (.42, 1.22), (.20, 1.42), (.06, 1.70), (-.16, 1.93), (-.46, 1.97), (-.70, 1.86), (-.76, 1.62)]; P = []
    for i in range(len(key)):
        p0, p1, p2, p3 = (np.array(key[(i+j) % len(key)]) for j in (-1, 0, 1, 2)); straight = i in (0, 1, len(key)-1)
        for t in np.linspace(0, 1, 7)[:-1]: P.append(tuple(p1+(p2-p1)*t) if straight else tuple(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)))
    N = len(P); C = np.mean(P, 0); q = lambda f: [tuple(C+(np.array(p)-C)*f) for p in P]
    with Group() as g:
        grid([[(*p, z) for p in q(f)] for f, z in ((.93, .62), (1, .64), (1, 1.0), (.972, 1.0), (.965, .93))], 'black', closed_u=True, smooth=40); obj('belly', [(*p, .62) for p in q(.93)], [tuple(range(N))[::-1]], 'black'); obj('board', [(*p, .93) for p in q(.968)], [tuple(range(N))], 'brass')
        for i in range(26): t = i/25; box(-.62+.95*t, .30, .945, -.618+.95*t, 1.72-1.05*t, .947, 'steel')
        with Group() as lid: grid([[(*p, z) for p in q(1.01)] for z in (0, .022)], 'black', closed_u=True, smooth=40); obj('lt', [(*p, .022) for p in q(1.01)], [tuple(range(N))], 'black'); obj('lb', [(*p, 0) for p in q(1.01)], [tuple(range(N))[::-1]], 'black')
        T = Matrix.Translation((-.76, 0, 1.005)) @ Matrix.Rotation(math.radians(-36), 4, 'Y') @ Matrix.Translation((.76, 0, 0)); [o.data.transform(T) for o in lid.o]
        tube([(.70, .62, 1.0), (.36, .62, 1.80)], .009, 'brass', 8); box(-.76, -.30, .60, .76, .02, .72, 'black', .012); box(-.76, -.30, .72, -.66, 0, .80, 'black', .01); box(.66, -.30, .72, .76, 0, .80, 'black', .01); box(-.655, -.27, .72, .655, -.10, .742, 'white')
        for i in range(52):
            if i % 7 not in (1, 4): k = -.655+1.31*(i+.0)/52; box(k-.006, -.21, .742, k+.006, -.10, .753, 'black')
        box(-.36, .10, 1.0, .36, .115, 1.24, 'black', .004); box(-.655, -.10, .72, .655, -.085, .84, 'black')
        for a, b in ((-.6, .15), (.6, .15), (-.42, 1.62)): lathe([(0,.0),(.03,0),(.035,.05),(.045,.1),(.06,.45),(.075,.62),(0,.62)], 'black', (a, b, 0), 20)
        tube([(-.06, -.02, .6), (-.06, .06, .12)], .012, 'black', 6); tube([(.06, -.02, .6), (.06, .06, .12)], .012, 'black', 6); box(-.12, -.04, .06, .12, .1, .13, 'black', .01)
        for i in (-.05, 0, .05): box(i-.012, -.16, .05, i+.012, -.03, .06, 'brass', .003)
        box(-.42, -.86, .40, .42, -.50, .49, 'leather', .03, 4); [box(a-.018, b-.018, 0, a+.018, b+.018, .41, 'black') for a in (-.36, .36) for b in (-.81, -.55)]
    return move(g.o, x, y, rz=rz)
def globes(x, y, n=11, r=.9, sy=.42, seed=3):
    """Brass canopy with hand-blown globes hung at different heights."""
    q = random.Random(seed); box(x-r, y-.09, H-.03, x+r, y+.09, H, 'brass', .006)
    for i in range(n): a, b, z, s = x-r*.93+1.86*r*i/(n-1), y+q.uniform(-sy, sy)*.5, q.uniform(1.72, 2.28), q.uniform(.055, .095); cyl(a, y+(b-y)*.35, z+s, H-.02, .0035, 'bronze', 6); lathe([(.001, -s)]+[(s*math.cos(t), s*math.sin(t)) for t in np.linspace(-1.4, 1.4, 11)]+[(.001, s)], 'glow_globe', (a, y+(b-y)*.35, z), 20, smooth=180); cyl(a, y+(b-y)*.35, z+s-.012, z+s+.03, .017, 'brass', 12)
def dining_table(x, y, L, w=1.04, top='walnut', foot='travertine'):
    e = sq(0, 0, L/2, w/2, .72); grid([[(x+a*f, y+b*f, zz) for a, b in e] for f, zz in ((.02, .712), (.95, .712), (.99, .728), (1, .74), (.99, .752), (.97, .755), (.02, .755))], top, closed_u=True, smooth=50)
    for s in (-1, 1): lathe([(0,0),(.27,0),(.28,.02),(.22,.05),(.14,.2),(.12,.38),(.15,.6),(.24,.712),(0,.712)], foot, (x+s*L*.27, y, 0), 48)
def spa(x, y, r=.98):
    lathe([(0,.10),(r-.16,.10),(r-.15,.50),(r-.13,.56),(r,.57),(r+.02,.555),(r+.02,.02),(r,0),(0,0)], 'travertine', (x, y, 0), 80, smooth=35); lathe([(0,.485),(r-.151,.485)], 'pool', (x, y, 0), 64); ang = np.linspace(0, 2*np.pi, 72, endpoint=False); tube([(x+(r-.165)*math.cos(t), y+(r-.165)*math.sin(t), .46) for t in ang], .010, 'glow_ring', 6, True)
def sunbed(x, y, rz):
    with Group() as g:
        box(-.36, -.95, .16, .36, .95, .23, 'walnut', .01); [box(a-.025, b-.025, 0, a+.025, b+.025, .17, 'bronze') for a in (-.31, .31) for b in (-.88, .88)]; box(-.34, -.93, .23, .34, .28, .34, 'linen', .045, 5); c = box(-.34, 0, 0, .34, .72, .11, 'linen', .045, 5); c.data.transform(Matrix.Translation((0, .26, .24)) @ Matrix.Rotation(math.radians(34), 4, 'X'))
    return move(g.o, x, y, rz=rz)
def picture(axis, c, a, b, z0, z1, face, m='art'):
    B = (lambda d0, d1, p, q, y, z, mm: box(min(c+face*d0, c+face*d1), p, y, max(c+face*d0, c+face*d1), q, z, mm, .003)) if axis == 'y' else (lambda d0, d1, p, q, y, z, mm: box(p, min(c+face*d0, c+face*d1), y, q, max(c+face*d0, c+face*d1), z, mm, .003))
    B(0, .035, a, b, z0, z1, 'bronze'); B(.035, .042, a+.025, b-.025, z0+.025, z1-.025, m)

def finish():
    for o in bpy.data.objects:
        if o.name in tag: o['g'] = tag[o.name]
    n = {}
    for o in bpy.data.objects: n[o.get('g')] = n.get(o.get('g'), 0) + tris(o)
    print('TRIS', n); bpy.ops.wm.save_as_mainfile(filepath=OUT)
