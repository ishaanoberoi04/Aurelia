"""usage: preview.py <blend> <out.png> px py pz tx ty tz lens hide(comma groups) [samples]"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[1:]; bpy.ops.wm.open_mainfile(filepath=a[0]); p = Vector(map(float, a[2:5])); t = Vector(map(float, a[5:8])); sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.get('g') in a[9].split(','): bpy.data.objects.remove(o)
for m in bpy.data.materials:
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    if m.name.startswith('glow'): b.inputs['Emission Strength'].default_value = 6
    if m.name.startswith('glass'): b.inputs['Alpha'].default_value = .12
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.lens = float(a[8]); c.data.clip_start = .05
c.location = p; c.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 5; s.data.angle = .01; s.data.color = (1, .85, .68); sc.collection.objects.link(s); s.rotation_euler = Vector((-.55, .62, -.42)).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; n = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); n.inputs[0].default_value = (.55, .72, 1, 1); n.inputs[1].default_value = 1.1
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(a[10]) if len(a) > 10 else 12; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .08; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
sc.render.resolution_x, sc.render.resolution_y = 640, 360; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .3; sc.render.filepath = a[1]; bpy.ops.render.render(write_still=True)
