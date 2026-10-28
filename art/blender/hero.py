"""Turns a generated character mesh (art/tripo/<name>/) into a skinned game part.

    blender -b --factory-startup -P art/blender/hero.py -- --hero player [--look out.png] [--render out.png]

The mesh comes from Tripo (image-to-model, bare geometry) and the concept image
it was made from. This script
  1. stands it in the game's frame (+Y up, +Z face, feet at 0) at the hero's height,
  2. decimates it to the triangle budget,
  3. colors it by projecting the concept image from the front and snapping every
     face to the nearest color slot (skin, hair, shirt, band, shorts, sandals, eyes),
  4. builds the game skeleton at the joints in art/tripo/<name>/joints.json,
     weights it with Blender's automatic weights (restricted per limb chain), turns
     the arms and legs straight down and applies that as the bind pose,
  5. writes public/models/hero-<name>.bin.gz in the people.bin format (one part
     `hero:<name>` of build `hero-<name>`, with its own rig).
`--look` only does step 1 and renders a front and side view on a 0.05 grid, for
placing the joints.
"""
import bpy, bmesh, math, sys, os, json, importlib.util
import numpy as np
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
os.environ['PEOPLE_LIB'] = '1'
spec = importlib.util.spec_from_file_location('people', os.path.join(HERE, 'people.py'))
people = importlib.util.module_from_spec(spec)
spec.loader.exec_module(people)
B, O = people.B, people.O

NAME = arg('--hero', 'player')
SRC = os.path.join(ROOT, 'art', 'tripo', NAME)
CONF = json.load(open(os.path.join(SRC, 'hero.json')))


# ----------------------------------------------------------------- 1. stand it up
def load():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, CONF['mesh']))
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    ob = obs[0]
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = ob.data
    # Tripo faces +X with Z up; the game's face (+Z) is Blender -Y
    me.transform(Matrix.Rotation(math.radians(CONF.get('turn', -90)), 4, 'Z'))
    zs = [v.co.z for v in me.vertices]
    lo, hi = min(zs), max(zs)
    s = CONF['height'] / (hi - lo)
    cx = sum(v.co.x for v in me.vertices) / len(me.vertices)
    cy = sum(v.co.y for v in me.vertices) / len(me.vertices)
    me.transform(Matrix.Translation(Vector((0, 0, -lo))) @ Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation(Vector((-cx, -cy, 0))))
    # the generator leaves the model a little off-centre in x; re-centre on the legs
    legs = [v.co for v in me.vertices if 0.1 * CONF['height'] < v.co.z < 0.25 * CONF['height']]
    mx = (min(v.x for v in legs) + max(v.x for v in legs)) / 2
    me.transform(Matrix.Translation(Vector((-mx, 0, 0))))
    # glTF import splits vertices at UV seams; weld them or decimation tears the surface open
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.clear()
    ob.name = 'hero'
    return ob


def grid_render(path, ob):
    sc = bpy.context.scene
    mat = bpy.data.materials.new('line')
    mat.diffuse_color = (0.9, 0.2, 0.2, 1)
    H = CONF['height']
    def bar(x, z, w, h):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0.6, z))
        c = bpy.context.active_object
        c.scale = (w, 0.001, h)
        c.data.materials.append(mat)
    for i in range(0, int(H / 0.05) + 2):
        bar(0, i * 0.05, 2, 0.0015 if i % 2 else 0.003)
    for i in range(-12, 13):
        bar(i * 0.05, H / 2, 0.0015 if i % 2 else 0.003, 2)
    for o in bpy.context.scene.objects:
        o.select_set(False)
    cam_data = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cam_data)
    sc.collection.objects.link(cam)
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = H * 1.15
    sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL' if ob.data.materials else 'SINGLE'
    sc.display.shading.show_object_outline = True
    sc.render.resolution_x = sc.render.resolution_y = 1000
    for name, yaw in (('front', 0), ('side', 90)):
        a = math.radians(yaw)
        cam.location = (3 * math.sin(a), -3 * math.cos(a), H / 2)
        cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = path.replace('.png', f'_{name}.png')
        bpy.ops.render.render(write_still=True)


# ----------------------------------------------------------------- 2. decimate
def decimate(ob, tris):
    # iron out the generator's small wrinkles first (they draw as scribbles in the ink pass)
    sm = ob.modifiers.new('smooth', 'LAPLACIANSMOOTH')
    sm.lambda_factor = CONF.get('smooth', 0.6)
    sm.iterations = 4
    sm.use_volume_preserve = True
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=sm.name)
    m = ob.modifiers.new('dec', 'DECIMATE')
    m.ratio = min(1.0, tris / len(ob.data.polygons))
    m.use_symmetry = True
    m.symmetry_axis = 'X'
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)


# ----------------------------------------------------------------- 3. color
def concept_pixels():
    img = bpy.data.images.load(os.path.join(SRC, CONF['concept']))
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)[:, :, :3]  # row 0 is the bottom
    # byte images come back as stored (sRGB values / 255)
    mask = px.min(axis=2) < 0.9
    ys, xs = np.nonzero(mask)
    return px, (xs.min(), xs.max(), ys.min(), ys.max())


ZONES = {
    'head': ('skin', 'hair'),
    'arm': ('skin', 'shirt'),
    'torso': ('shirt', 'band', 'skin', 'shorts'),
    'leg': ('shorts', 'skin', 'sandal'),
}

def zone_of(p):
    chain = chain_of(p)
    if chain.startswith('arm'):
        return 'arm'
    if chain.startswith('leg'):
        return 'leg'
    return 'head' if p.y > J['head'][1] else 'torso'


def projector(ob):
    """Front projection of the concept image onto the mesh's bounding box."""
    px, (x0, x1, y0, y1) = concept_pixels()
    pts = [O(v.co) for v in ob.data.vertices]
    mx0, mx1 = min(p.x for p in pts), max(p.x for p in pts)
    my0, my1 = min(p.y for p in pts), max(p.y for p in pts)
    def sample(x, y):
        # the image shows the character from the front: its left (+x) is the image's right
        ui = int(round(x0 + (x - mx0) / (mx1 - mx0) * (x1 - x0)))
        vi = int(round(y0 + (y - my0) / (my1 - my0) * (y1 - y0)))
        return np.median(px[max(0, vi - 2):vi + 3, max(0, ui - 2):ui + 3].reshape(-1, 3), axis=0)
    return sample


def nearest(col, allowed):
    best, bd = None, 1e9
    for k in allowed:
        for ref in CONF['colors'][k]:
            d = float((((np.array(ref) - col) ** 2) * np.array([1.0, 1.2, 1.0])).sum())
            if d < bd:
                best, bd = k, d
    return best


def band_range(sample):
    """Rows of the chest band down the middle of the concept."""
    ys = [y / 1000 for y in range(380, 720) if nearest(sample(0.0, y / 1000), ('shirt', 'band')) == 'band']
    return (min(ys), max(ys)) if ys else None


def cut_band(ob, band):
    """Straight horizontal cuts at the band's edges across the torso (not the sleeves)."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for y in band:
        faces = [f for f in bm.faces if zone_of(O(f.calc_center_median())) == 'torso' and abs(O(f.calc_center_median()).y - y) < 0.06]
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=B(0, y, 0), plane_no=B(0, 1, 0))
    bm.to_mesh(ob.data)
    bm.free()


def classify(ob):
    """Each face takes the nearest of its body zone's colors in the concept image, then
    geometric rules: the chest band between straight cuts, hair behind the ears, the eyes."""
    sample = projector(ob)
    band = CONF.get('band') or band_range(sample)
    me = ob.data
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    def arm_weight(v):
        return sum(g.weight for g in me.vertices[v].groups if names.get(g.group, '')[:3] in ('arm', 'for', 'han'))
    hc, eyes = CONF['head_center'], CONF['eyes']
    hem = CONF['shorts_hem']
    shoulder = Vector(J['arm'][:2])
    slots = {}
    for poly in me.polygons:
        c = O(poly.center)
        zone = zone_of(c)
        col = sample(c.x, c.y)
        # the concept's white background (side surfaces seen edge-on): decide by place
        unknown = col.min() > 0.88 and zone != 'arm'
        k = None if unknown else nearest(col, ZONES[zone])
        if zone == 'head':
            behind = c.z < hc[2]
            ear = abs(c.x) > CONF['ear_x'] and abs(c.z - hc[2]) < 0.05 and c.y < 0.84
            if (k in (None, 'skin')) and behind and not ear and c.y > CONF['nape_y']:
                k = 'hair'
            if k is None:
                k = 'hair' if c.y > CONF['hairline_y'] else 'skin'
            # hair hanging at the temples shows in front of the cheeks in the concept
            if k == 'hair' and not behind and c.y < CONF['cheek_y'] and abs(c.x) < CONF['cheek_x'] and O(poly.normal).z > -0.2:
                k = 'skin'
            ex, ey = (abs(c.x) - eyes['x']) / eyes['rx'], (c.y - eyes['y']) / eyes['ry']
            fill = CONF.get('eye_fill', 1.6)
            if not CONF.get('paint_eyes') and ex * ex + ey * ey < fill * fill and c.z > hc[2] + 0.04:
                k = 'skin'
            if CONF.get('paint_eyes') and ex * ex + ey * ey < 1 and c.z > hc[2] + 0.04 and O(poly.normal).z > CONF.get('eye_facing', 0.5):
                k = 'eye'
        elif zone == 'arm':
            # inside the sleeve's length it is all sleeve
            s0 = Vector(J['arm'][:2])
            d = (Vector(J['fingers'][:2]) - s0).normalized()
            if (Vector((abs(c.x), c.y)) - s0).dot(d) < CONF['sleeve_along']:
                k = 'shirt'
        elif zone == 'torso':
            near_arm = max(arm_weight(v) for v in poly.vertices) > 0.4
            if c.y > J['head'][1] - 0.04:
                k = 'skin' if k == 'skin' else 'shirt'
            else:
                k = 'band' if band and band[0] < c.y < band[1] and not near_arm else 'shirt'
        elif zone == 'leg':
            if c.y > hem + 0.02:
                k = 'shorts'
            elif k is None:
                k = 'sandal' if c.y < 0.05 else 'skin'
            if k == 'sandal' and c.y > CONF['sandal_top']:
                k = 'skin'
        slots[poly.index] = CONF['slots'][k]
    if arg('--debug'):
        from collections import Counter
        print('slots', Counter(slots.values()), 'band', band)
        inb = [p for p in me.polygons if zone_of(O(p.center)) == 'torso' and band and band[0] < O(p.center).y < band[1]]
        vi = min(range(len(me.vertices)), key=lambda i: (O(me.vertices[i].co) - Vector((0.05, 0.58, 0.12))).length)
        print('chest vertex', O(me.vertices[vi].co), chain_of(O(me.vertices[vi].co)), [(names[g.group], round(g.weight, 3)) for g in me.vertices[vi].groups])
        na = [O(p.center) for p in inb if max(arm_weight(v) for v in p.vertices) > 0.4]
        print('near-arm |x| hist', Counter(round(abs(c.x), 2) for c in na).most_common(12))
        vi = min(range(len(me.vertices)), key=lambda i: (O(me.vertices[i].co) - Vector((0.1, 0.58, 0.1))).length)
        print('v2', O(me.vertices[vi].co), [(names[g.group], round(g.weight, 3)) for g in me.vertices[vi].groups])
        print('torso faces in band', len(inb), 'near arm', sum(1 for p in inb if max(arm_weight(v) for v in p.vertices) > 0.4),
              'zones', Counter(zone_of(O(p.center)) for p in me.polygons if band and band[0] < O(p.center).y < band[1]))
    # slot materials in people.SLOTS order (export_part reads material_index)
    me.materials.clear()
    for s in people.SLOTS:
        m = bpy.data.materials.new(s)
        m.diffuse_color = (*people.SLOT_COLORS.get(s, (0.5, 0.5, 0.5)), 1)
        me.materials.append(m)
    for poly in me.polygons:
        poly.material_index = people.SLOTS.index(slots[poly.index])
    smooth_slots(me)


def smooth_slots(me, rounds=2):
    """Lone faces take their neighbours' majority slot (projection noise at borders)."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    for _ in range(rounds):
        change = {}
        for f in bm.faces:
            counts = {}
            for e in f.edges:
                for g in e.link_faces:
                    if g is not f:
                        counts[g.material_index] = counts.get(g.material_index, 0) + 1
            if counts:
                best = max(counts, key=counts.get)
                if best != f.material_index and counts[best] >= 2 and counts.get(f.material_index, 0) == 0:
                    change[f.index] = best
        for i, m in change.items():
            bm.faces[i].material_index = m
    bm.to_mesh(me)
    bm.free()


def fill_eyes(ob):
    """The generator carves the eyes as sockets; fill them so the game's own eyes
    (which blink) sit on a smooth face. Only depth moves; the rim stays put."""
    hc, eyes = CONF['head_center'], CONF['eyes']
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    grow = CONF.get('eye_fill', 1.6)
    inside = []
    for v in bm.verts:
        p = O(v.co)
        ex, ey = (abs(p.x) - eyes['x']) / (eyes['rx'] * grow), (p.y - eyes['y']) / (eyes['ry'] * grow)
        if ex * ex + ey * ey < 1 and p.z > hc[2] + 0.04:
            inside.append(v)
    for _ in range(60):
        bmesh.ops.smooth_vert(bm, verts=inside, factor=0.5, use_axis_x=False, use_axis_y=True, use_axis_z=False)
    bm.to_mesh(ob.data)
    bm.free()
    print('filled eye sockets', len(inside))


def face_points(ob):
    """Eye and mouth anchors on the face surface (point and normal, game units) for the rig file."""
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    tree = BVHTree.FromBMesh(bm)
    out = {}
    # each eye on its own: the generated face is not quite symmetric
    for name, (x, y) in (('eyeL', (CONF['eyes']['x'], CONF['eyes']['y'])), ('eyeR', (-CONF['eyes']['x'], CONF['eyes']['y'])), ('mouth', (0.0, CONF['mouth_y']))):
        hit, normal, _, _ = tree.ray_cast(B(x, y, 0.5), B(0, 0, -1))
        out[name] = [round(c, 5) for c in O(hit)]
        out[name + 'N'] = [round(c, 4) for c in O(normal)]
    bm.free()
    return out


# ----------------------------------------------------------------- 4. rig
J = CONF['joints']

def make_armature():
    arm = bpy.data.armatures.new('rig_hero')
    ob = bpy.data.objects.new('rig_hero', arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    def bone(n, head, tail, parent=None):
        b = eb.new(n)
        b.head = B(*head)
        b.tail = B(*tail)
        if parent:
            b.parent = eb[parent]
    bone('hips', J['hips'], J['torso'])
    bone('torso', J['torso'], J['head'])
    bone('head', J['head'], (0, J['head'][1] + 0.12, J['head'][2]), 'torso')
    for k, s in (('L', 1), ('R', -1)):
        m = lambda p: (s * p[0], p[1], p[2])
        bone('thigh' + k, m(J['thigh']), m(J['shin']), 'hips')
        bone('shin' + k, m(J['shin']), m(J['foot']), 'thigh' + k)
        bone('foot' + k, m(J['foot']), m(J['toe']), 'shin' + k)
        bone('arm' + k, m(J['arm']), m(J['fore']), 'torso')
        bone('fore' + k, m(J['fore']), m(J['hand']), 'arm' + k)
        bone('hand' + k, m(J['hand']), m(J['fingers']), 'fore' + k)
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def chain_of(p):
    """Which limb a point belongs to (bind units): arms are near the shoulder-to-fingers axis
    and past the shoulder, legs below the crotch."""
    s = Vector((J['arm'][0], J['arm'][1]))
    d = (Vector((J['fingers'][0], J['fingers'][1])) - s).normalized()
    q = Vector((abs(p.x), p.y)) - s
    along, side = q.dot(d), q.x * d.y - q.y * d.x
    # side < 0: above the arm (the sleeve's top, which flares); side > 0: towards the armpit
    reach = CONF['arm_axis_radius'] if side > 0 else CONF.get('arm_axis_radius_above', CONF['arm_axis_radius'])
    if along > CONF.get('arm_start', 0.06) and abs(side) < reach:
        return 'armL' if p.x > 0 else 'armR'
    if p.y < CONF['crotch']:
        return 'legL' if p.x > 0 else 'legR'
    return 'torso'


def fix_weights(ob, arm):
    """Keep each vertex on its limb chain's bones; the torso follows an arm only near
    the shoulder (heat weights spread the arms over a loose shirt)."""
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    reach = CONF.get('shoulder_reach', (0.04, 0.1))
    torso = ob.vertex_groups.get('torso') or ob.vertex_groups.new(name='torso')
    for v in ob.data.vertices:
        p = O(v.co)
        chain = chain_of(p)
        allowed = people.ALLOWED[chain]
        sh = (Vector((abs(p.x), p.y)) - Vector(J['arm'][:2])).length
        falloff = max(0.0, min(1.0, 1 - (sh - reach[0]) / (reach[1] - reach[0])))
        moved = 0.0
        for g in v.groups:
            n = names[g.group]
            if n in people.BONES and n not in allowed:
                g.weight = 0.0
            elif chain == 'torso' and n.startswith('arm'):
                moved += g.weight * (1 - falloff)
                g.weight *= falloff
        if moved > 0:
            torso.add([v.index], moved + sum(g.weight for g in v.groups if g.group == torso.index), 'REPLACE')
        total = sum(g.weight for g in v.groups if names.get(g.group) in people.BONES)
        if total > 1e-6:
            for g in v.groups:
                g.weight /= total
        else:
            best = min(allowed, key=lambda b: distance_to_bone(arm, b, v.co))
            ob.vertex_groups[best].add([v.index], 1.0, 'REPLACE')


def weights(ob, arm):
    """Heat weights fail on the generated surface (open seams, layered cloth), so they are
    computed on a watertight voxel remesh of it and transferred back."""
    proxy = ob.copy()
    proxy.data = ob.data.copy()
    proxy.name = 'proxy'
    bpy.context.scene.collection.objects.link(proxy)
    m = proxy.modifiers.new('remesh', 'REMESH')
    m.mode = 'VOXEL'
    m.voxel_size = CONF.get('voxel', 0.007)
    bpy.context.view_layer.objects.active = proxy
    bpy.ops.object.modifier_apply(modifier=m.name)
    for o in bpy.context.scene.objects:
        o.select_set(False)
    proxy.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    fix_weights(proxy, arm)
    people.copy_weights(proxy, ob, arm)
    fix_weights(ob, arm)
    bpy.data.objects.remove(proxy, do_unlink=True)


def distance_to_bone(arm, name, co):
    b = arm.data.bones.get(name)
    if b is None:
        return 1e9
    a, c = b.head_local, b.tail_local
    t = max(0.0, min(1.0, (co - a).dot(c - a) / max(1e-9, (c - a).length_squared)))
    return (a + (c - a) * t - co).length


def straighten(arm, ob):
    """Bring the arms down to `arm_rest_deg` from vertical and the legs straight down
    (about the shoulder/hip) and make that the rest pose. The game builds this
    hero's rig at these joints, so the arms keep their slight spread at rest."""
    rest_deg = CONF.get('arm_rest_deg', 0)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    for k, s in (('L', 1), ('R', -1)):
        for root, end, deg in (('arm', 'hand', rest_deg), ('thigh', 'foot', 0)):
            pb = arm.pose.bones[root + k]
            head = pb.bone.head_local
            tip = arm.pose.bones[end + k].bone.head_local
            d = (tip - head).normalized()
            a = math.radians(deg)
            want = Vector((s * math.sin(a), 0, -math.cos(a)))
            R = d.rotation_difference(want).to_matrix()
            rest = pb.bone.matrix_local.to_3x3()
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = (rest.inverted() @ R @ rest).to_quaternion()
            bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')
    for m in list(ob.modifiers):
        if m.type == 'ARMATURE':
            bpy.context.view_layer.objects.active = ob
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.armature_apply()
    bpy.ops.object.mode_set(mode='OBJECT')
    people.bind_to(ob, arm)


def bind_joints(arm):
    """Joint positions after straightening (game units), in the people.bin rig format."""
    out = {'root': [0, 0, 0], 'body': [0, 0, 0]}
    for b in arm.data.bones:
        p = O(b.head_local)
        out[b.name] = [round(p.x, 5), round(p.y, 5), round(p.z, 5)]
    return out


# ----------------------------------------------------------------- main
def main():
    ob = load()
    if arg('--look'):
        grid_render(arg('--look'), ob)
        return
    decimate(ob, CONF.get('triangles', 8000))
    if not CONF.get('paint_eyes'):
        fill_eyes(ob)
    face = face_points(ob)
    band = CONF.get('band') or band_range(projector(ob))
    if band:
        cut_band(ob, band)
    arm = make_armature()
    weights(ob, arm)
    classify(ob)
    straighten(arm, ob)
    rig = bind_joints(arm)
    rig.update(face)
    if arg('--render'):
        people.render(arg('--render'))
    D = {'build': f'hero-{NAME}'}
    blobs = []
    people.export_part(ob, D, blobs, f'hero:{NAME}', [])
    # export_part asks region_of only for the body part; heroes have no hidden skin
    out = os.path.join(ROOT, 'public', 'models', f'hero-{NAME}.bin.gz')
    people.write_bin(out, blobs, {D['build']: rig})
    print('triangles', len(blobs[0][8]) // 3, 'vertices', blobs[0][0]['vertices'])

main()
