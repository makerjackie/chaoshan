"""Shrinks a raw Hunyuan3D shape (150-250k triangles, several MB) to the copy kept in git.
    blender -b --factory-startup -P art/blender/shrink.py -- art/heroes/<name>/raw.glb art/heroes/<name>/shape.glb [faces]
hero.py decimates to its budget anyway; 40k faces keep every fold and finger it can use."""
import bpy, bmesh, sys

args = sys.argv[sys.argv.index('--') + 1:]
src, out = args[0], args[1]
faces = int(args[2]) if len(args) > 2 else 40000
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
# weld the seams the glTF import split, so decimation does not tear the surface
bm = bmesh.new()
bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
bm.to_mesh(ob.data)
bm.free()
m = ob.modifiers.new('dec', 'DECIMATE')
m.ratio = min(1.0, faces / len(ob.data.polygons))
bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_materials='NONE', export_normals=False, export_texcoords=False)
print('shrunk', len(ob.data.polygons))
