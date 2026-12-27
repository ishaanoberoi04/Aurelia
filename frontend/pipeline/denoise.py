"""Open Image Denoise over baked light maps, through Blender's compositor. usage: denoise.py <in dir> <out dir> [name ...]
Gaps between islands are filled first so the filter never sees a hard edge to black."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); only = sys.argv[3:]
def fill(c, m):
    """Pull-push: every empty texel takes the average of the nearest covered ones."""
    if m.shape[0] == 1: return c
    M = m.reshape(m.shape[0]//2, 2, m.shape[1]//2, 2, 1).sum((1, 3)); C = (c*m).reshape(c.shape[0]//2, 2, c.shape[1]//2, 2, 3).sum((1, 3))/np.maximum(M, 1e-6)
    up = fill(C, (M > 0).astype(np.float32)); return np.where(m > 0, c, up.repeat(2, 0).repeat(2, 1))
for f in sorted(os.listdir(SRC)):
    n = f[:-4]
    if only and n not in only: continue
    reset(); sc = bpy.context.scene; a = np.load(f'{SRC}/{f}').astype(np.float32); m = (a[..., 3:] > 0).astype(np.float32); c = fill(np.maximum(a[..., :3], 0), m); k = 1/max(np.percentile(c, 99), 1e-6); S = len(a)
    im = bpy.data.images.new('i', S, S, float_buffer=True, is_data=True); im.pixels.foreach_set(np.dstack([c*k, np.ones((S, S, 1), np.float32)])[::-1].astype(np.float32).ravel()); im.update(); im.pack()
    t = bpy.data.node_groups.new('c', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); sc.compositing_node_group = t
    i, d, o = t.nodes.new('CompositorNodeImage'), t.nodes.new('CompositorNodeDenoise'), t.nodes.new('NodeGroupOutput'); i.image = im; d.inputs['HDR'].default_value = True; t.links.new(i.outputs['Image'], d.inputs['Image']); t.links.new(d.outputs[0], o.inputs[0])
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = S; sc.render.resolution_percentage = 100; sc.view_settings.view_transform = 'Raw'
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = os.path.abspath(f'{OUT}/{n}.exr'); bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(sc.render.filepath); r.colorspace_settings.name = 'Non-Color'; q = np.empty(S*S*4, np.float32); r.pixels.foreach_get(q); q = q.reshape(S, S, 4)[::-1, :, :3]/k
    print('denoised', n, S, 'mean', c.mean().round(5), q.mean().round(5), 'noise', np.abs(np.diff(c, axis=1)).mean().round(5), np.abs(np.diff(q, axis=1)).mean().round(5)); np.save(f'{OUT}/{f}', np.dstack([np.maximum(q, 0), m]).astype(np.float16)); os.remove(sc.render.filepath)
