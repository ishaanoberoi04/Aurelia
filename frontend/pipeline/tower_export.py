"""Bakes ambient occlusion for every tower module (with its real neighbours in place) and exports GLBs.
usage: tower_export.py <tower.blend> <city.blend> <out dir> [samples]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SRC, CITY, OUT = sys.argv[1:4]; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 24
bpy.ops.wm.open_mainfile(filepath=SRC); sc = bpy.context.scene; FH, Z0 = 3.3, 7.5
O = {o.name: o for o in bpy.data.objects}; order = ['bayl', 'bayr', 'crown'] + [f'floor_{k}{p}' for k in range(5) for p in range(3)] + ['podium', 'roof', 'island']
CELL, Q = 512, 5; atlas = np.ones((CELL*Q, CELL*Q), np.float32)
def opaque(o):
    q = o.copy(); q.data = o.data.copy(); sc.collection.objects.link(q); g = {i for i, m in enumerate(o.data.materials) if m.name.startswith('glass')}
    bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in g], context='FACES'); bm.to_mesh(q.data); bm.free(); return q
ghost = {n: opaque(o) for n, o in O.items()}
for o in list(O.values()) + list(ghost.values()): o.hide_render = True
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.render.threads_mode = 'FIXED'; sc.render.threads = 5
if not sc.world: sc.world = bpy.data.worlds.new('w')
sc.world.light_settings.distance = 7
im = bpy.data.images.new('ao', CELL, CELL, float_buffer=True, is_data=True)
for m in bpy.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
def place(n, z): g = ghost[n].copy(); sc.collection.objects.link(g); g.location.z = z; g.hide_render = False; return g
def storey(k, p, z, own=True):
    """One whole floor, façade and guest bays. own=False leaves the façade out."""
    return ([place(f'floor_{k}{p}', z)] if own else []) + [place(b, z) for b in (('crown',) if p == 2 else ('bayl', 'bayr'))]
t = time.time()
for i, n in enumerate(order):
    if not n: continue
    o = O[n]; l = o.data.uv_layers.new(name='ao'); o.data.uv_layers.active = l; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.2, island_margin=0, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=.003, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    N = []
    if n in ('bayl', 'bayr'): N = [place('floor_10', 0), place('bayr' if n == 'bayl' else 'bayl', 0)] + storey(2, 0, FH) + storey(0, 0, -FH)
    elif n == 'crown': N = [place('floor_12', 0)] + storey(2, 2, FH) + storey(0, 2, -FH)
    elif n.startswith('floor'):
        k, p = int(n[6]), int(n[7]); N = storey(k, p, 0, False) + ([place('roof', FH)] if (k, p) == (4, 2) else storey((k+1) % 5, p if k < 4 else 1-p, FH)) + storey((k-1) % 5, p if k else 0 if p == 2 else 1-p, -FH)
    elif n == 'podium': N = [place('island', 0), place('floor_00', Z0)]
    elif n == 'roof': N = storey(4, 2, -FH)
    else: N = [place('podium', 0)]
    o.hide_render = False; bpy.ops.object.bake(type='AO', margin=6, use_clear=True, uv_layer='ao'); o.hide_render = True; [bpy.data.objects.remove(g) for g in N]
    a = np.empty(CELL*CELL*4, np.float32); im.pixels.foreach_get(a); y, x = divmod(i, Q); atlas[y*CELL:(y+1)*CELL, x*CELL:(x+1)*CELL] = a.reshape(CELL, CELL, 4)[::-1, :, 0]
    uv = np.empty(len(o.data.loops)*2, np.float32); l = o.data.uv_layers['ao']; l.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); uv = np.stack([(x+uv[:, 0])/Q, 1-(y+1-uv[:, 1])/Q], 1); l.data.foreach_set('uv', uv.ravel()); o.data.uv_layers['uv'].active_render = True
from PIL import Image; Image.fromarray((np.clip(atlas, 0, 1)*255).astype(np.uint8)).save(f'{OUT}/ao.png'); print('AO %.0fs mean %.2f' % (time.time()-t, atlas.mean()))
for o in O.values(): o.hide_render = False
export(f'{OUT}/tower.glb', list(O.values()))
bpy.ops.wm.open_mainfile(filepath=CITY); export(f'{OUT}/city.glb', [bpy.data.objects['city']])
print({f: os.path.getsize(f'{OUT}/{f}')//1024 for f in ('tower.glb', 'city.glb')})
