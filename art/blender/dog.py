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
    # the head bone runs from the back of the skull to the muzzle, so the whole head and snout weight to it
    if name == 'head': tail = B(points['mouth'])
    if (tail - bone.head).length < .005: tail = bone.head + Vector((0,0,.045))
    bone.tail=tail
    bone.use_deform = not (name == 'root' or name.startswith(('ear','eye')) or name in ('mouth','tongue'))
for name,parent in parents.items(): arm_data.edit_bones[name].parent=arm_data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); mesh.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
# Heat weighting rarely gives the short head bone anything (the head went with the chest and could not turn):
# the part of the mesh in front of the neck and above the shoulders belongs to the head, blended over a band.
def smooth(e0, e1, x):
    t = min(1, max(0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
zs = [-v.co.y for v in mesh.data.vertices]; ys = [v.co.z for v in mesh.data.vertices]
zfront, ytop = max(zs), max(ys)
z0, y0 = zfront - 0.17, ytop * 0.6
head = mesh.vertex_groups.get('head') or mesh.vertex_groups.new(name='head')
for v in mesh.data.vertices:
    f = smooth(z0, z0 + 0.05, -v.co.y) * smooth(y0, y0 + 0.05, v.co.z)
    if f <= 0: continue
    for g in v.groups:
        if mesh.vertex_groups[g.group].name != 'head': g.weight *= (1 - f)
    head.add([v.index], f, 'ADD')
# report which bone carries how many vertices (the head must carry the skull and muzzle)
counts = {}
for v in mesh.data.vertices:
    if v.groups:
        g = max(v.groups, key=lambda g: g.weight)
        name = mesh.vertex_groups[g.group].name
        counts[name] = counts.get(name, 0) + 1
print('dominant bone per vertex:', dict(sorted(counts.items(), key=lambda kv: -kv[1])))
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_animations=False,export_skins=True,export_materials='EXPORT')
print('wrote rigged dog',out)
