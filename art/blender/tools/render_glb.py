"""
Render any .glb with the same camera, light and ground as the model previews, for
before/after pictures (for example the old code-made models, exported from the game).

    blender -b -P art/blender/tools/render_glb.py -- --in old.glb --render old.png
"""
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
import bpy  # noqa: E402
import toybrick as tb  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
args = dict(zip([a.lstrip('-') for a in argv[0::2]], argv[1::2]))
tb.reset()
bpy.ops.import_scene.gltf(filepath=args['in'])
top = bpy.data.objects.new('top', None)
bpy.context.scene.collection.objects.link(top)
for ob in list(bpy.context.scene.objects):
    if ob is not top and ob.parent is None:
        ob.parent = top
tb.render(args['render'], top)
