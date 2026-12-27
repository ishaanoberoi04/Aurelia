"""Small modelling kit on top of Blender. Metres, Z up, front of the building faces -Y."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix

TILE = dict(herringbone=2.16, travertine=1.9, walnut=1.1, plaster=2.4, boucle=.42, rug=.7, linen=.55, curtain=.55, velvet=.45,
            stone=2.6, paving=2.4, grass=3., deck=1., quay=3.2, leather=.4, bronze=.6, art=1., city=24., oak=2.4, marble=2.8, nero=2.4, ink=.45)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color=(.8, .8, .8), rough=.6, metal=0., emit=0.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    return m
def lin(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
# Average colours: these drive light bounces in the bake. The browser applies the full textures.
PAL = dict(herringbone=('#96663f', .4, 0), travertine=('#d3c2a9', .45, 0), walnut=('#6b4530', .5, 0), plaster=('#ece3d5', .9, 0), boucle=('#ddd3c2', .95, 0),
           rug=('#cdc1ae', .95, 0), linen=('#f1ebe1', .9, 0), curtain=('#cdbda6', .9, 0), velvet=('#5a5f33', .8, 0), stone=('#dccfbc', .75, 0), paving=('#94897d', .4, 0),
           grass=('#46562a', .95, 0), deck=('#8a6040', .6, 0), quay=('#8b8072', .9, 0), leather=('#7a4a2c', .55, 0), bronze=('#6d5138', .35, 1), brass=('#b98f55', .3, 1),
           dark=('#1c1a19', .5, 0), steel=('#b9b9b9', .3, 1), ceramic=('#e9e4da', .4, 0), art=('#cdbfa8', .9, 0), black=('#0c0c0d', .15, 0), soil=('#2c2119', 1, 0),
           concrete=('#b7ab9a', .85, 0), mirror=('#dddddd', .03, 1), green=('#4d6330', .8, 0), white=('#f2efe9', .5, 0), asphalt=('#3a3938', .85, 0), pool=('#1f7f92', .1, 0), city=('#cbb99b', .85, 0), pale=('#d9cbb0', .85, 0), roof=('#5d4a40', .8, 0), copper=('#6f9583', .6, 0), ground=('#4c5236', .95, 0), hill=('#38482a', .95, 0), hillfar=('#4a5a48', 1, 0), room_wall=('#d8c7ae', .9, 0), room_ceiling=('#eadfce', .9, 0), books=('#a8987f', .8, 0), oak=('#b8956b', .5, 0), marble=('#e6e1d8', .2, 0), nero=('#24221f', .15, 0), ink=('#1f3a4c', .8, 0))
def M(n):
    if n.startswith('glow'): return mat(n, lin('#ffc98a'), 1, 0, 1)
    if n.startswith('glass'): return mat(n, (.9, .95, .95), .02)
    h, r, k = PAL[n]; return mat(n, lin(h), r, k)

def obj(name, verts, faces, m, smooth=None, uv=None, lm=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(M(m) if isinstance(m, str) else m)
    if smooth is not None: shade(o, smooth)
    if uv is not None: _grid_uv(me, 'uv', uv)
    if lm is not None: _grid_uv(me, 'lm', lm); o['lmgrid'] = 1
    return o
def shade(o, deg=40):
    o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(deg)); return o
def _grid_uv(me, layer, uvs):
    l = me.uv_layers.new(name=layer); idx = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', idx)
    l.data.foreach_set('uv', np.asarray(uvs, np.float32)[idx].ravel())

def box(x0, y0, z0, x1, y1, z1, m, bevel=0., seg=2, name='box'):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    s = Vector((x1 - x0, y1 - y0, z1 - z0)); c = Vector((x0 + x1, y0 + y1, z0 + z1)) / 2
    for v in bm.verts: v.co = Vector((v.co.x * s.x, v.co.y * s.y, v.co.z * s.z)) + c
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(s) * .49), segments=seg, affect='EDGES', profile=.5)
    return _bm(bm, name, m, 35 if bevel else None)
def _bm(bm, name, m, smooth=40):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(M(m) if isinstance(m, str) else m)
    if smooth: shade(o, smooth)
    return o

def grid(P, m, closed_u=False, closed_v=False, name='grid', smooth=50, flip=False, face=None):
    """P[v][u] points -> quads, metric UV0 and a single clean lightmap island."""
    P = np.asarray(P, float); nv, nu = P.shape[:2]
    if closed_u: P = np.concatenate([P, P[:, :1]], 1); nu += 1
    if closed_v: P = np.concatenate([P, P[:1]], 0); nv += 1
    du = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0))]); dv = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))])
    uv = np.array([(a, b) for b in dv for a in du])
    f = [(j*nu+i, j*nu+i+1, (j+1)*nu+i+1, (j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]
    if flip: f = [q[::-1] for q in f]
    o = obj(name, P.reshape(-1, 3), f, m, None, None, uv)
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)       # weld seams, UVs live on loops
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bm.normal_update()
    if closed_u or closed_v:                              # solids: every face looks outwards
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); c = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
        if sum((q.calc_center_median() - c).dot(q.normal) * q.calc_area() for q in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    elif face is not None and sum(q.normal.dot(Vector(face)) * q.calc_area() for q in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free(); return shade(o, smooth)
def lathe(profile, m, at=(0, 0, 0), n=40, name='lathe', smooth=40, sx=1, sy=1):
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    P = [[(at[0] + r * math.cos(t) * sx, at[1] + r * math.sin(t) * sy, at[2] + z) for t in a] for r, z in profile]
    return grid(P, m, closed_u=True, name=name, smooth=smooth)
def cyl(x, y, z0, z1, r, m, n=24, bevel=.004):
    b = min(bevel, r * .4); return lathe([(0, z0), (r - b, z0), (r, z0 + b), (r, z1 - b), (r - b, z1), (0, z1)], m, (x, y, 0), n)
def tube(pts, r, m, n=10, closed=False, name='tube'):
    """Round bar swept along points with parallel-transport frames."""
    p = [Vector(q) for q in pts]; N = len(p); T = []
    for i in range(N):
        a = p[i-1] if i or closed else p[i]; b = p[(i+1) % N] if i < N-1 or closed else p[i]; T.append((b - a).normalized())
    u = T[0].orthogonal().normalized(); R = []
    for i in range(N):
        if i: u = (u - T[i] * u.dot(T[i])).normalized()
        w = T[i].cross(u); R.append([p[i] + (u * math.cos(t) + w * math.sin(t)) * r for t in np.linspace(0, 2*np.pi, n, endpoint=False)])
    o = grid(R, m, closed_u=True, closed_v=closed, name=name, smooth=60)
    if not closed:
        for q, k in ((0, 0), (N - 1, 1)): pass
    return o
def fillet(pts, r, n=5):
    out = [Vector(pts[0])]
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        a, b, c = map(Vector, (a, b, c)); d0, d1 = (a - b), (c - b); q = min(r, d0.length * .49, d1.length * .49)
        s, e = b + d0.normalized() * q, b + d1.normalized() * q
        out += [(1-t)**2 * s + 2*t*(1-t) * b + t*t * e for t in np.linspace(0, 1, n + 1)]
    return out + [Vector(pts[-1])]

def cushion(w, d, h, m, at=(0, 0, 0), rot=(0, 0, 0), puff=.35, r=.45, res=14, seed=0, sag=.0, name='cushion'):
    """Soft upholstered block: superellipsoid pinched to a seam, with low-frequency fabric tension."""
    rng = random.Random(seed); ph = [rng.random() * 6.28 for _ in range(6)]
    def side(s):
        P = []
        for j in range(res + 1):
            row = []
            for i in range(res + 1):
                a, b = i / res * 2 - 1, j / res * 2 - 1
                a, b = math.sin(a * math.pi / 2), math.sin(b * math.pi / 2)
                k = .14; x = a * (1 - k * b * b * .5 * r * 2) ; y = b * (1 - k * a * a * .5 * r * 2)
                e = max(0, (1 - abs(a) ** 6)) ** .5 * max(0, (1 - abs(b) ** 6)) ** .5
                z = e * (1 - puff) + puff * (1 - a * a) * (1 - b * b) ** .8
                z += .035 * e * (math.sin(a * 5 + ph[0]) * math.sin(b * 4 + ph[1]) + .6 * math.sin(a * 9 + b * 7 + ph[2])) - sag * (1 - a*a) * (1 - b*b) * (s > 0)
                row.append((x * w / 2, y * d / 2, s * z * h / 2))
            P.append(row)
        return P
    T = Matrix.Translation(at) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')
    top, bot = side(1), side(-1)
    objs = [grid(top, m, name=name, smooth=180, face=(0, 0, 1)), grid(bot, m, name=name, smooth=180, face=(0, 0, -1))]
    for o in objs: o.data.transform(T)
    return objs
def move(objs, dx=0, dy=0, dz=0, rz=0, about=(0, 0, 0), s=1):
    T = Matrix.Translation(Vector(about) + Vector((dx, dy, dz))) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4) @ Matrix.Translation(-Vector(about))
    for o in objs: o.data.transform(T)
    return objs
class Group:
    """with Group() as g: objects created inside are listed in g.o"""
    def __enter__(self): self.b = set(bpy.data.objects); self.o = []; return self
    def __exit__(self, *a): self.o = [o for o in bpy.data.objects if o not in self.b]
def copy(objs, **k):
    out = []
    for o in objs:
        n = o.copy(); n.data = o.data.copy(); bpy.context.scene.collection.objects.link(n); out.append(n)
    return move(out, **k)

def fluted(x0, x1, z0, z1, y, m, pitch=.045, depth=.022, axis='x', face=-1, name='fluted'):
    """Continuous scalloped timber panelling. face is the direction the flutes look towards."""
    n = max(2, round((x1 - x0) / pitch)); p = (x1 - x0) / n; pts = []
    for i in range(n):
        for t in (0, .12, .3, .5, .7, .88): pts.append((x0 + (i + t) * p, depth * math.sin(math.pi * min(1, max(0, (t - .06) / .88))) ** .55 if t else 0))
    pts.append((x1, 0))
    row = lambda z: [((a, y + face * b, z) if axis == 'x' else (y + face * b, a, z)) for a, b in pts]
    return grid([row(z0), row(z1)], m, name=name, smooth=70, face=(0, face, 0) if axis == 'x' else (face, 0, 0))
def curtain(a0, a1, y, z0, z1, m='curtain', axis='x', folds=7, amp=.055, seed=0, name='curtain', face=(0, 1, 0)):
    rng = random.Random(seed); ph = rng.random() * 6; n = folds * 10; P = []
    for z in np.linspace(z0, z1, 7):
        k = (z - z0) / (z1 - z0); row = []
        for i in range(n + 1):
            t = i / n; w = math.sin(t * folds * 2 * math.pi + ph + .5 * math.sin(t * 9 + ph)); d = amp * (1.0 - .35 * k) * (abs(w) ** .7 * math.copysign(1, w)) + .012 * math.sin(t * 31 + z * 2)
            a = a0 + (a1 - a0) * t; row.append((a, y + d, z) if axis == 'x' else (y + d, a, z))
        P.append(row)
    return grid(P, m, name=name, smooth=180, face=face)

def slab_with_hole(x0, y0, x1, y1, z0, z1, m): return box(x0, y0, z0, x1, y1, z1, m)

def world_uv(o, rot=0.):
    """Metric box projection into the texture's real size."""
    me = o.data; t = TILE.get(me.materials[0].name.split('.')[0], 1.)
    if 'uv' in me.uv_layers: return
    if o.get('lmgrid') and me.materials[0].name in ('curtain', 'walnut', 'linen', 'boucle', 'velvet', 'ink', 'leather', 'bronze'):
        src = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['lm'].data.foreach_get('uv', src)
        me.uv_layers.new(name='uv').data.foreach_set('uv', src / t); return
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    l = me.uv_layers.new(name='uv'); out = np.empty((len(me.loops), 2), np.float32); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi)
    s = np.empty(len(me.polygons), int); c = s.copy(); nrm = np.empty(len(me.polygons) * 3, np.float32)
    me.polygons.foreach_get('loop_start', s); me.polygons.foreach_get('loop_total', c); me.polygons.foreach_get('normal', nrm); nrm = np.abs(nrm.reshape(-1, 3))
    ax = np.repeat(nrm.argmax(1), c); P = co[vi]
    out[:, 0] = np.where(ax == 0, P[:, 1], P[:, 0]); out[:, 1] = np.where(ax == 2, P[:, 1], P[:, 2])
    if me.materials[0].name == 'walnut':            # timber grain runs along the long edge
        d = co.max(0) - co.min(0)
        if d[2] >= max(d[0], d[1]) * .999: out = out[:, ::-1]
    l.data.foreach_set('uv', (out / t).ravel())

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o

def import_model(path, m=None, names=None):
    b = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in b]; keep = []
    for o in new:
        if o.type != 'MESH': continue
        o.data = o.data.copy(); o.data.transform(o.matrix_world); mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Identity(4); keep.append(o)
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    if names: 
        for o in keep[:]:
            if o.name.split('.')[0] not in names and o.name not in names: keep.remove(o); bpy.data.objects.remove(o)
    return keep
def drop(objs):
    """Sit a group on z=0 and centre it."""
    P = np.array([v.co for o in objs for v in o.data.vertices]); lo, hi = P.min(0), P.max(0)
    move(objs, -(lo[0]+hi[0])/2, -(lo[1]+hi[1])/2, -lo[2]); return hi - lo
def decimate(o, ratio):
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = ratio; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); return o
def tris(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_extras=True, export_normals=True, export_tangents=False)
