"""Lightmap atlas + GLB export for one layout. usage: prep.py <room|suite|penthouse .blend> <work dir>; writes ready.blend and <layout>.glb"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SRC, OUT = sys.argv[1], sys.argv[2]; NAME = os.path.basename(SRC).split('.')[0]; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=SRC); G = {}
for o in bpy.data.objects: G.setdefault(o['g'], []).append(o)
for o in G['static'] + G['ceiling'] + G['glass'] + G['caps']: world_uv(o)
def edit(objs, fn):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); fn(); bpy.ops.object.mode_set(mode='OBJECT')
base = G['static'] + G['ceiling']
for o in base:
    a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', [int(o['g'] == 'ceiling')] * len(o.data.polygons))
    if 'lm' not in o.data.uv_layers: o.data.uv_layers.new(name='lm')
    o.data.uv_layers.active = o.data.uv_layers['lm']
raw = [o for o in base if not o.get('lmgrid')]; soft = [o for o in base if o.get('lmgrid')]
r = join(raw, 'raw'); r.data.uv_layers.active = r.data.uv_layers['lm']; edit([r], lambda: bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False))
s = join(soft, 'soft'); b = join([r, s], 'baked'); b.data.uv_layers.active = b.data.uv_layers['lm']
def pack(): bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=.0012, rotate=True, shape_method='AABB')
edit([b], pack)
g = join(G['glass'], 'glass'); p = join(G['plants'], 'plants'); c = join(G['caps'], 'caps'); x = join(G['proxy'], 'proxy')
uv = np.empty(len(b.data.loops)*2, np.float32); b.data.uv_layers['lm'].data.foreach_get('uv', uv); print('uv range', uv.min(), uv.max(), 'layers', [l.name for l in b.data.uv_layers])
b.data.update(); A = 0; UV = uv.reshape(-1, 2)
for q in b.data.polygons: v = UV[list(q.loop_indices)]; A += abs(np.dot(v[:,0], np.roll(v[:,1], 1)) - np.dot(v[:,1], np.roll(v[:,0], 1)))/2
print('atlas fill %.2f' % A); bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/ready.blend')
# split for export
e = b.copy(); e.data = b.data.copy(); bpy.context.scene.collection.objects.link(e); part = np.empty(len(e.data.polygons), int); e.data.attributes['part'].data.foreach_get('value', part)
def keep(k, name):
    o = b.copy(); o.data = b.data.copy(); bpy.context.scene.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.nonzero(part != k)[0]], context='FACES'); bm.to_mesh(o.data); bm.free(); o.name = o.data.name = name
    l = o.data.uv_layers; l['uv'].active_render = True; o.data.attributes.remove(o.data.attributes['part']); return o
out = [keep(0, 'interior'), keep(1, 'ceiling'), g, c, x, p]; [bpy.data.objects.remove(o) for o in (e, b)]
for o in out:
    used = sorted({q.material_index for q in o.data.polygons}); print(o.name, tris(o), [o.data.materials[i].name for i in used])
export(f'{OUT}/{NAME}.glb', out); print(os.path.getsize(f'{OUT}/{NAME}.glb')//1024, 'KB')
