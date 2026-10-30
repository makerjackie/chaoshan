"""Rig a colored Hunyuan dog GLB for the existing game dog skeleton.

Run after art/hy3d/process.py has oriented and colored the mesh:
  blender -b --factory-startup -P art/blender/dog.py -- input.glb output.glb
"""
import bpy, sys
from mathutils import Vector

src, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
mesh = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
bpy.context.view_layer.objects.active = mesh
mesh.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
# The processing pipeline writes a one-unit-high model; the village dog is half that.
for v in mesh.data.vertices:
    v.co *= 0.5
# Coordinates below are game coordinates (+Y up, +Z forward), matching dog.ts.
def B(p): return Vector((p[0], -p[2], p[1]))
points = {
 'root': (0,0,0), 'body': (0,0,0), 'pelvis': (0,.195,-.105), 'chest': (0,.215,.095),
 'head': (0,.300,.200), 'earL': (.062,.385,.195), 'earR': (-.062,.385,.195),
 'eyeL': (.052,.355,.312), 'eyeR': (-.052,.355,.312), 'mouth': (0,.286,.345),
 'tongue': (0,.270,.328), 'tail1': (0,.240,-.190),
}
parents = {'body':'root','pelvis':'body','chest':'body','head':'chest','earL':'head','earR':'head',
           'eyeL':'head','eyeR':'head','mouth':'head','tongue':'head','tail1':'pelvis'}
for i in range(2,6):
    points[f'tail{i}'] = (0,.240+(i-1)*.072,-.190)
    parents[f'tail{i}'] = f'tail{i-1}'
for name,x,z,base in [('FL',.058,.110,'chest'),('FR',-.058,.110,'chest'),('BL',.062,-.105,'pelvis'),('BR',-.062,-.105,'pelvis')]:
    y=.195 if base == 'chest' else .175
    points[f'leg{name}']=(x,y,z); points[f'shin{name}']=(x,y-.085,z); points[f'paw{name}']=(x,y-.160,z)
    parents[f'leg{name}']=base; parents[f'shin{name}']=f'leg{name}'; parents[f'paw{name}']=f'shin{name}'
arm_data=bpy.data.armatures.new('DogRig')
arm=bpy.data.objects.new('DogRig',arm_data)
bpy.context.collection.objects.link(arm)
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
for name, point in points.items():
    bone=arm_data.edit_bones.new(name); bone.head=B(point)
    child = next((n for n, parent in parents.items() if parent == name and n not in ('earL','earR','eyeL','eyeR','mouth','tongue')), None)
    tail = B(points[child]) if child else bone.head + Vector((0,0,.045))
    if (tail - bone.head).length < .005: tail = bone.head + Vector((0,0,.045))
    bone.tail=tail
    bone.use_deform = not (name == 'root' or name.startswith(('ear','eye')) or name in ('mouth','tongue'))
for name,parent in parents.items(): arm_data.edit_bones[name].parent=arm_data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False,export_skins=True,export_materials='EXPORT')
print('wrote rigged dog',out)
