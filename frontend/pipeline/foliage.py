"""Renders leaf-spray cards from CC0 plant scans and builds instanced trees, bushes, ferns and hanging vines.
usage: foliage.py <polyhaven dir> <out dir>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SRC, OUT = sys.argv[1], sys.argv[2]; R = random.Random(3); reset(); sc = bpy.context.scene
def flat():
    for m in bpy.data.materials:
        if m.get('flat') or not m.node_tree: continue
        nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        e = nt.nodes.new('ShaderNodeEmission'); src = b.inputs['Base Color'].links
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .25; mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = .8
        if src: nt.links.new(src[0].from_socket, mul.inputs[6])
        else: mul.inputs[6].default_value = b.inputs['Base Color'].default_value
        nt.links.new(ao.outputs['Color'], mul.inputs[7]); nt.links.new(mul.outputs[2], e.inputs[0])
        a = b.inputs['Alpha'].links; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
        if a:
            t, x = nt.nodes.new('ShaderNodeBsdfTransparent'), nt.nodes.new('ShaderNodeMixShader'); nt.links.new(a[0].from_socket, x.inputs[0]); nt.links.new(t.outputs[0], x.inputs[1]); nt.links.new(e.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs[0])
        else: nt.links.new(e.outputs[0], o.inputs[0])
        m['flat'] = 1
def sprays(kind):
    """Fills a card with many linked copies of a scanned leaf cluster."""
    def unit(n, names=None, first=None):
        o = import_model(f'{SRC}/{n}/{n}.gltf', names=names)
        if first: [bpy.data.objects.remove(q) for q in o[first:]]; o = o[:first]
        drop(o); P = np.array([v.co for q in o for v in q.data.vertices]); c = (P.min(0)+P.max(0))/2; move(o, *(-c)); move(o, s=1/(P.max(0)-P.min(0)).max()); [setattr(q, 'hide_render', True) for q in o]; return o
    def put(src, x, z, s, ry, rx=0, rz=0, y=0):
        for q in src: n = q.copy(); n.hide_render = False; sc.collection.objects.link(n); n.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)
    broad = lambda: unit('pachira_aquatica_01', ['pachira_aquatica_01_leaves_c']); fine = lambda: unit('shrub_04')
    if kind == 0:
        a = broad()
        for i in range(15): t = R.uniform(0, 6.28); r = math.sqrt(R.random())*.42; put(a, r*math.cos(t), r*math.sin(t), R.uniform(.38, .55), R.uniform(-.8, .8), R.uniform(-.4, .4), R.uniform(0, 6), R.uniform(-.3, .3))
    if kind == 1:
        a = fine()
        for i in range(46): t = R.uniform(0, 6.28); r = math.sqrt(R.random())*.5; put(a, r*math.cos(t), r*math.sin(t), R.uniform(.34, .5), R.uniform(0, 6.28), R.uniform(-.5, .5), 0, R.uniform(-.3, .3))
    if kind == 2:
        a = broad(); decimate(a[0], .35)
        for st in range(9):
            x = -.72+st*.18; L = R.choice([.9, 1.3, 1.6, 1.85]); n = int(L/.075)
            for i in range(n): put(a, x+.05*math.sin(i*.45+st)+R.uniform(-.05, .05), .93-i*.075, R.uniform(.13, .21)*(1-.35*i/n), math.pi+R.uniform(-.9, .9), R.uniform(-.4, .4), R.uniform(0, 6), R.uniform(-.1, .1))
    if kind == 3:
        a = unit('fern_02', first=1)
        for i in range(5): put(a, (i-2)*.13, -.36+R.uniform(0, .1), 1.1, R.uniform(-.35, .35), R.uniform(-.2, .3), i*1.3, R.uniform(-.2, .2))
    return [o for o in bpy.data.objects if o.type == 'MESH']
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; c.location = (0, -6, 0); c.rotation_euler = (math.pi/2, 0, 0)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 24; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.threads_mode = 'FIXED'; sc.render.threads = 8
for k in range(4):
    if os.path.exists(f'{OUT}/card{k}.png') and '--cards' not in sys.argv: continue
    o = sprays(k); flat(); c.data.ortho_scale = 2.0 if k == 2 else 1.5; sc.render.filepath = f'{OUT}/card{k}.png'; bpy.ops.render.render(write_still=True); [bpy.data.objects.remove(q) for q in o]
from PIL import Image
A = np.zeros((1024, 1024, 4), np.float32)
for k in range(4):
    a = np.asarray(Image.open(f'{OUT}/card{k}.png').convert('RGBA'), np.float32)/255; m = a[..., 3:]; col = (a[..., :3]*m).sum((0,1))/m.sum()
    T = np.array([(.27,.43,.13),(.36,.47,.20),(.36,.53,.18),(.30,.47,.17)][k]); g = T/col; a = np.dstack([np.clip(a[..., :3]*g, 0, 1), a[..., 3:]]); col = T; fill = a[..., :3]*m + col*(1-m)            # leaf colour under transparent texels: no dark halo in the mipmaps
    y, x = divmod(k, 2); A[y*512:y*512+512, x*512:x*512+512] = np.dstack([fill, m[..., 0]])
Image.fromarray((np.clip(A, 0, 1)*255).astype(np.uint8)).save(f'{OUT}/leaves.png'); print('card coverage', [round(float(A[(k//2)*512:(k//2)*512+512, (k%2)*512:(k%2)*512+512, 3].mean()), 2) for k in range(4)])

# ---------------------------------------------------------------- geometry
[bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
leaf, bark = mat('leaf', (.1,.2,.05)), mat('bark', (.2,.15,.1))
def cards(L, name):
    """L: (centre, normal, up, w, h, cell, sphere centre, bend). Normals point away from the clump centre for soft volume shading."""
    V, F, U, N = [], [], [], []
    for p, n, up, w, h, cell, c0, bend in L:
        n = Vector(n).normalized(); r = Vector(up).cross(n).normalized(); u = n.cross(r); b = len(V); s = 2 if bend else 1; y, x = divmod(cell, 2)
        for j in range(s+1):
            for i in (0, 1):
                t = j/s; q = Vector(p) + r*(i-.5)*w + u*(.5-t)*h + n*(bend*t*t); V.append(q); N.append(((q-Vector(c0)).normalized()*.8 + Vector((0,0,.35))).normalized()); U.append((x/2+.004+i*.492, 1-(y/2+.004+t*.492)))
        F += [(b+j*2, b+j*2+2, b+j*2+3, b+j*2+1) for j in range(s)]
    o = obj(name, V, F, leaf, None, U); o.data.normals_split_custom_set_from_vertices(N); return o
def ball(rad, squash=1.): 
    a, z = R.uniform(0, 6.28), R.uniform(-.55, 1); k = math.sqrt(1-z*z); return Vector((math.cos(a)*k, math.sin(a)*k, z*squash))*rad
def tree(name, seed, spread, height, cells):
    global R; R = random.Random(seed); trunk = []; tips = []
    def grow(p, d, L, r, lv):
        pts = [p]; q = p.copy()
        for i in range(3): d = (d + Vector((R.uniform(-.22,.22), R.uniform(-.22,.22), R.uniform(-.02,.16)))).normalized(); q = q + d*L/3; pts.append(q.copy())
        T = tube(pts, r, bark, 7 if lv < 2 else 4); P = T.data.vertices; trunk.append(T)
        if lv == 2: tips.append((q, L)); return
        for i in range(3 if lv == 0 else 3): a = i*2.09+R.uniform(-.4,.4); e = R.uniform(.5,.85); grow(q, (d*.55+Vector((math.cos(a)*e, math.sin(a)*e, R.uniform(.4,.95)))).normalized(), L*R.uniform(.68,.85), r*.6, lv+1)
    grow(Vector((0,0,0)), Vector((R.uniform(-.12,.12), 0, 1)), height*.42, height*.032, 0); L = []; top = Vector((0,0,height*.55))
    for q, l in tips:
        for _ in range(10): o = ball(spread*.36, .9); L.append((q+o, o.normalized()+Vector((R.uniform(-.7,.7), R.uniform(-.7,.7), R.uniform(-.2,.6))), (R.uniform(-.5,.5), R.uniform(-.5,.5), 1), spread*.42, spread*.42, R.choice(cells), q-Vector((0,0,spread*.12)) if R.random() < .5 else top, 0))
    for t in trunk: t.data.uv_layers['lm'].name = 'uv'
    return join([cards(L, name)] + trunk, name)
def bush(name, seed, r, n, cells, up=.5):
    global R; R = random.Random(seed); return cards([((o := ball(r*.55, .8)) + Vector((0,0,r*.45)), o.normalized()+Vector((0,0,.2)), (R.uniform(-.3,.3), R.uniform(-.3,.3), 1), r*1.25, r*1.25, R.choice(cells), (0,0,r*.1), 0) for _ in range(n)], name)
def vine():
    global R; R = random.Random(8); L = []
    for i in range(4): L.append(((R.uniform(-.25,.25), -.10-.09*i, -.72+R.uniform(-.1,.12)), (R.uniform(-.45,.45), -1, .12), (0,0,1), R.uniform(.9,1.25), R.uniform(1.4,2.0), 2, (0, 1.2, -.7), -.16+R.uniform(0,.12)))
    L += [((R.uniform(-.5,.5), -.08, .02+R.uniform(-.05,.12)), (R.uniform(-.4,.4), -1, .9), (0,0,1), .75, .6, 1, (0,.6,-.3), 0) for _ in range(4)]; return cards(L, 'vine')
O = [tree('tree0', 11, 2.0, 3.4, (0, 0, 1)), tree('tree1', 23, 1.75, 3.9, (1, 1, 0)), bush('bush0', 5, .72, 16, (0, 1)), bush('bush1', 6, .62, 14, (1,)), bush('fern', 7, .62, 9, (3,)), vine()]
print('TRIS', {o.name: tris(o) for o in O}); export(f'{OUT}/foliage.glb', O)
