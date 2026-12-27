"""Bakes one irradiance map. usage: bake.py <ready.blend> <out.npy> <sky|lamps|HH.H> <size> <samples>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
from sun import sun
SRC, OUT, KIND, SIZE, SPP = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
bpy.ops.wm.open_mainfile(filepath=SRC); sc = bpy.context.scene; bpy.data.objects.remove(bpy.data.objects['glass'])
if 'caps' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['caps'])
STR = dict(glow_cove=9, glow_strip=5, glow_spot=60, glow_ring=16, glow_bulb=30, glow_lamp=26, glow_shade=7, glow_fire=22, glow_globe=8)
b = bpy.data.objects['baked']; im = bpy.data.images.new('b', SIZE, SIZE, float_buffer=True, is_data=True)
for m in bpy.data.materials:
    p = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not p: continue
    p.inputs['Emission Strength'].default_value = STR.get(m.name, 0) if KIND == 'lamps' else 0
    if m.name.startswith('glow'): p.inputs['Base Color'].default_value = (.8, .75, .68, 1); p.inputs['Emission Color'].default_value = (*lin('#ffc58a'), 1)
    if p.inputs['Metallic'].default_value > .5: p.inputs['Metallic'].default_value = 0      # metals still need a diffuse value for the bounce
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0, 0, 0, 1)
if KIND == 'sky':
    tc, sp, mr = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], mr.inputs['Value']); mr.inputs['From Min'].default_value = -.12; mr.inputs['From Max'].default_value = .05; mr.inputs['To Min'].default_value = .28; mr.inputs['To Max'].default_value = 1; nt.links.new(mr.outputs[0], bg.inputs[1]); bg.inputs[0].default_value = (1, 1, 1, 1)
elif KIND != 'lamps':
    d = sun(float(KIND))[0]; s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 1; s.data.angle = .012; sc.collection.objects.link(s); s.rotation_euler = Vector((d[0], -d[2], d[1])).to_track_quat('Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = SPP; c.use_denoising = False; c.max_bounces = c.diffuse_bounces = 7; c.glossy_bounces = 2; c.sample_clamp_indirect = 4; c.caustics_reflective = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get("BAKE_THREADS", 10))
b.data.uv_layers.active = b.data.uv_layers['lm']; bpy.ops.object.select_all(action='DESELECT'); b.select_set(True); bpy.context.view_layer.objects.active = b
t = time.time(); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if KIND not in ('sky', 'lamps') else {'DIRECT', 'INDIRECT'}, margin=0, use_clear=True, uv_layer='lm')
a = np.empty(SIZE*SIZE*4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4)[::-1]
print(KIND, 'bake %.0fs' % (time.time()-t), 'covered %.2f' % (a[..., 3] > 0).mean(), 'mean', a[..., :3][a[..., 3] > 0].mean(0).round(4), 'p99', np.percentile(a[..., :3][a[..., 3] > 0], 99).round(3)); np.save(OUT, a.astype(np.float16))
