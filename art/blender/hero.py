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
# Hunyuan3D heroes live in art/heroes/<name>/, the Tripo player in art/tripo/player/
SRC = os.path.join(ROOT, 'art', 'heroes', NAME)
if not os.path.exists(os.path.join(SRC, 'hero.json')):
    SRC = os.path.join(ROOT, 'art', 'tripo', NAME)
CONF_PATH = os.path.join(SRC, 'hero.json')
CONF = json.load(open(CONF_PATH))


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
    if CONF.get('keep_largest'):
        # generated shapes can carry loose floaters: keep the big connected pieces
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
        bm.verts.ensure_lookup_table()
        seen, parts = set(), []
        for v in bm.verts:
            if v.index in seen:
                continue
            stack, part = [v], []
            seen.add(v.index)
            while stack:
                u = stack.pop()
                part.append(u)
                for e in u.link_edges:
                    w = e.other_vert(u)
                    if w.index not in seen:
                        seen.add(w.index)
                        stack.append(w)
            parts.append(part)
        big = max(len(p) for p in parts)
        drop = [v for p in parts if len(p) < big * CONF['keep_largest'] for v in p]
        bmesh.ops.delete(bm, geom=drop, context='VERTS')
        bm.to_mesh(me)
        bm.free()
    # Tripo faces +X with Z up; the game's face (+Z) is Blender -Y
    me.transform(Matrix.Rotation(math.radians(CONF.get('turn', -90)), 4, 'Z'))
    zs = [v.co.z for v in me.vertices]
    lo, hi = min(zs), max(zs)
    s = CONF['height'] / (hi - lo)
    cx = sum(v.co.x for v in me.vertices) / len(me.vertices)
    cy = sum(v.co.y for v in me.vertices) / len(me.vertices)
    me.transform(Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation(Vector((-cx, -cy, -lo))))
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


# ----------------------------------------------------------------- 1b. automatic joints
def auto_joints(ob, png):
    """Measure the A-posed mesh (game units, +Y up, +Z face) for the rig and face anchors and
    write them into hero.json: the crotch is where the gap between the legs opens, the neck the
    narrowest slice under the head, each arm a line fitted through the slices where it hangs
    free of the body; the eyes are the two dark blobs inside the face of the concept image.
    Renders the grid views with the joints marked (`png`) to check them."""
    # dense points on the surface (vertices alone leave big faces empty)
    me = ob.data
    me.calc_loop_triangles()
    V = np.array([tuple(O(v.co)) for v in me.vertices])
    T = np.array([tuple(t.vertices) for t in me.loop_triangles])
    a, b_, c_ = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    area = np.linalg.norm(np.cross(b_ - a, c_ - a), axis=1) / 2
    rng = np.random.default_rng(1)
    pick = rng.choice(len(T), size=400000, p=area / area.sum())
    r1, r2 = rng.random(400000), rng.random(400000)
    flip = r1 + r2 > 1
    r1[flip], r2[flip] = 1 - r1[flip], 1 - r2[flip]
    P = a[pick] + (b_[pick] - a[pick]) * r1[:, None] + (c_[pick] - a[pick]) * r2[:, None]
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    H = float(y.max())
    step = 0.004 * H
    def sl(yy, sel=None):
        m = np.abs(y - yy) < step
        return m if sel is None else m & sel
    # crotch: highest height below which nothing crosses the middle line for a good stretch
    gap = lambda yy: not np.any(sl(yy) & (np.abs(x) < 0.012 * H))
    crotch = None
    for yy in np.arange(0.62 * H, 0.15 * H, -step):
        if gap(yy) and all(gap(yy - k * 0.01 * H) for k in range(1, 6)):
            crotch = float(yy)
            break
    # head and neck: the half width of the central column; the neck is its narrowest point
    def clusters(vals, gapw):
        vals = np.sort(vals)
        out, start = [], 0
        for i in range(1, len(vals) + 1):
            if i == len(vals) or vals[i] - vals[i - 1] > gapw:
                out.append(vals[start:i])
                start = i
        return out
    widths = []
    for yy in np.arange(0.55 * H, 0.9 * H, step):
        m = sl(yy)
        if m.sum() < 4:
            continue
        cs = clusters(np.abs(x[m]), 0.012 * H)
        widths.append((float(cs[0].max()), float(yy)))
    neck_w, neck = min(widths)
    # loose shorts can touch between the legs down to the hem: never put the crotch below
    # the usual share of the height under the neck
    crotch = max(crotch or 0, CONF.get('crotch_share', 0.46) * neck)
    head_sel = y > neck
    hx, hy, hz = x[head_sel], y[head_sel], z[head_sel]
    head_center = [0.0, float((hy.min() + hy.max()) / 2), float((hz.min() + hz.max()) / 2)]
    head_half = float(np.abs(hx).max())
    # the skull ellipsoid hats, headbands and face paint sit on (hair included, ears not)
    up = hy > head_center[1]
    skull = {'center': head_center, 'r': [round(float(np.percentile(np.abs(hx[up]), 99)), 4),
                                           round(float(hy.max() - head_center[1]), 4),
                                           round(float((hz.max() - hz.min()) / 2), 4)]}
    # fingertips: the point farthest out and down of the A-posed body (above the shins)
    J2 = {}
    tip_sel = (x > 0) & (y > 0.18 * H) & (y < neck - 0.05 * H)
    far = np.argmax(np.where(tip_sel, x - 0.35 * y, -9))
    fingers = np.array([x[far], y[far], z[far]])
    # the shoulder joint sits just inside the waist's half width (sleeves widen the chest)
    # (arms hanging close can merge with the body in a slice: take the narrowest slice)
    waist_w = 9.0
    for yy in np.arange(crotch + 0.05 * H, neck - 0.08 * H, step):
        m = sl(yy) & (np.abs(x) < 0.3 * H)
        if m.sum() > 8:
            waist_w = min(waist_w, float(clusters(np.abs(x[m]), 0.006 * H)[0].max()))
    print('crotch', crotch, 'neck', neck, 'waist', waist_w, 'fingers', fingers)
    # line through the arm: columns (constant x) outside the waist, the topmost cluster above the crotch
    cols = []
    for xx in np.arange(waist_w + 0.01 * H, fingers[0] - 0.02 * H, step):
        m = (np.abs(x - xx) < step) & (y > crotch) & (y < neck)
        if m.sum() < 4:
            continue
        top = clusters(y[m], 0.012 * H)[-1]
        mm = m & (y >= top.min()) & (y <= top.max())
        cols.append((float(xx), float(top.mean()), float(z[mm].mean()), float(top.max())))
    C = np.array(cols)[:, :3]
    shoulder_top = cols[0][3]
    c0 = C.mean(axis=0)
    u = np.linalg.svd(C - c0)[2][0]
    if u[0] < 0:
        u = -u
    body_w = waist_w
    # arm thickness: distance of the arm vertices from the line
    arm_sel = (x > body_w + 0.01 * H) & (y < neck) & (y > fingers[1] + 0.05 * H)
    Q = P[arm_sel] - c0
    radial = np.linalg.norm(Q - np.outer(Q @ u, u), axis=1)
    core_r = float(np.percentile(radial, 90))
    arm_r = float(np.clip(core_r * 1.25, 0.05 * H, 0.12 * H))
    # the shoulder joint: inside the waist's half width, an arm radius under the shoulder's top
    shoulder = np.array([waist_w * CONF.get('shoulder_share', 0.8), shoulder_top - core_r * CONF.get('shoulder_drop', 0.9), cols[0][2]])
    # the fingers joint is the hand bone's tail, a little short of the fingertips
    t_f = float((fingers - c0) @ u) - 0.025 * H
    fingers = c0 + u * t_f
    seg = fingers - shoulder
    fore = shoulder + 0.39 * seg
    hand = shoulder + 0.745 * seg
    print('shoulder top', shoulder_top, 'core r', core_r)
    # legs
    def leg_x(yy):
        m = sl(yy) & (x > 0.003 * H)
        return float(x[m].mean()) if m.any() else 0.08 * H
    hips_y = crotch + 0.03 * H
    ankle = CONF.get('ankle', 0.075) * H
    knee = ankle + 0.475 * (hips_y - ankle)
    hips_z = float(z[sl(hips_y)].mean())
    toe_sel = (y < 0.03 * H) & (x > 0)
    J2['hips'] = [0.0, hips_y, hips_z]
    head_y = neck - 0.005 * H
    J2['head'] = [0.0, head_y, float(z[sl(neck)].mean())]
    J2['torso'] = [0.0, hips_y + 0.21 * (head_y - hips_y), hips_z + 0.01 * H]
    J2['thigh'] = [leg_x(crotch - 0.03 * H), hips_y, hips_z]
    J2['shin'] = [leg_x(knee), knee, float(z[sl(knee) & (x > 0)].mean())]
    J2['foot'] = [leg_x(ankle), ankle, float(z[sl(ankle) & (x > 0)].mean())]
    J2['toe'] = [J2['foot'][0], 0.015 * H, float(z[toe_sel].max()) - 0.015 * H]
    J2['arm'] = [float(shoulder[0]), float(shoulder[1]), float(shoulder[2])]
    J2['fore'] = [float(fore[0]), float(fore[1]), float(fore[2])]
    J2['hand'] = [float(hand[0]), float(hand[1]), float(hand[2])]
    J2['fingers'] = [float(fingers[0]), float(fingers[1]), float(fingers[2])]
    J2 = {k: [round(c, 4) for c in v] for k, v in J2.items()}
    # eyes from the concept: dark blobs enclosed by skin inside the head box
    px, (x0, x1, y0, y1) = concept_pixels()
    mx0, mx1, my0, my1 = float(x.min()), float(x.max()), 0.0, H
    to_mesh = lambda u_, v_: (mx0 + (u_ - x0) / (x1 - x0) * (mx1 - mx0), my0 + (v_ - y0) / (y1 - y0) * (my1 - my0))
    to_img = lambda X, Y: (x0 + (X - mx0) / (mx1 - mx0) * (x1 - x0), y0 + (Y - my0) / (my1 - my0) * (y1 - y0))
    def label(mask):
        lab = np.zeros(mask.shape, dtype=np.int32)
        n = 0
        for (r, c) in zip(*np.nonzero(mask)):
            if lab[r, c]:
                continue
            n += 1
            stack = [(r, c)]
            lab[r, c] = n
            while stack:
                a, b = stack.pop()
                for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    aa, bb_ = a + da, b + db
                    if 0 <= aa < mask.shape[0] and 0 <= bb_ < mask.shape[1] and mask[aa, bb_] and not lab[aa, bb_]:
                        lab[aa, bb_] = n
                        stack.append((aa, bb_))
        return lab, n
    u_lo, v_lo = to_img(-head_half * 0.75, neck)
    u_hi, v_hi = to_img(head_half * 0.75, head_center[1] + 0.02 * H)
    box = px[int(v_lo):int(v_hi), int(u_lo):int(u_hi)]
    dark = box.max(axis=2) < 0.3
    lab, n = label(dark)
    blobs = []
    for i in range(1, n + 1):
        vs, us = np.nonzero(lab == i)
        if len(vs) < 30 or len(vs) > box.shape[0] * box.shape[1] * 0.05:
            continue
        # enclosed: the ring around the blob is mostly skin-coloured (not hair, not background)
        v0_, v1_, u0_, u1_ = vs.min(), vs.max(), us.min(), us.max()
        sub = (slice(max(0, v0_ - 4), v1_ + 5), slice(max(0, u0_ - 4), u1_ + 5))
        ring = box[sub][lab[sub] != i].reshape(-1, 3)
        light = (ring.max(axis=1) > 0.55).mean() if len(ring) else 0
        w_, h_ = u1_ - u0_ + 1, v1_ - v0_ + 1
        # eyes are compact ovals (not hair wisps): mostly filled and not wider than tall
        if light < 0.45 or len(vs) / (w_ * h_) < 0.55 or w_ > h_ * 1.3:
            continue
        cu, cv = us.mean() + int(u_lo), vs.mean() + int(v_lo)
        X, Y = to_mesh(cu, cv)
        blobs.append((len(vs), X, Y, (u1_ - u0_ + 1), (v1_ - v0_ + 1)))
    blobs.sort(reverse=True)
    eyes = None
    for a in blobs:
        for b in blobs:
            if a is not b and a[1] > 0 > b[1] and abs(a[2] - b[2]) < 0.02 * H and abs(a[1] + b[1]) < 0.03 * H and a[1] < head_half * 0.6:
                eyes = (a, b)
                break
        if eyes:
            break
    sx = (mx1 - mx0) / (x1 - x0)
    if eyes:
        ex = (abs(eyes[0][1]) + abs(eyes[1][1])) / 2
        ey = (eyes[0][2] + eyes[1][2]) / 2
        erx = max(eyes[0][3], eyes[1][3]) * sx / 2
        ery = max(eyes[0][4], eyes[1][4]) * sx / 2
    else:
        print('eyes not found; guessing')
        ex, ey, erx, ery = head_half * 0.4, head_center[1] - 0.06 * H, 0.014 * H, 0.028 * H
    print('blobs', [(b[0], round(b[1], 3), round(b[2], 3)) for b in blobs[:6]])
    CONF.update({
        'joints': J2, 'crotch': round(crotch, 4), 'arm_axis_radius': round(arm_r, 4),
        'head_center': [round(c, 4) for c in head_center], 'nape_y': round(neck + 0.045 * H, 4), 'skull': skull,
        'ear_x': round(head_half * 0.8, 4),
        'eyes': {'x': round(ex, 4), 'y': round(ey, 4), 'rx': round(erx, 4), 'ry': round(ery, 4)},
        'mouth_y': round(ey - 0.033 * H, 4),
    })
    for key, val in (('hairline_y', head_center[1]), ('cheek_y', ey - 0.01 * H), ('cheek_x', head_half * 0.95)):
        CONF.setdefault(key, round(val, 4))
    json.dump(CONF, open(CONF_PATH, 'w'), indent=1)
    print('joints', json.dumps(J2))
    print('crotch', crotch, 'neck', neck, neck_w, 'head', head_center, head_half, 'eyes', CONF['eyes'], 'arm_r', arm_r)
    # mark the joints and render the check views
    mat = bpy.data.materials.new('joint')
    mat.diffuse_color = (0.1, 0.3, 1.0, 1)
    pts = [J2[k] for k in J2] + [[-J2[k][0], J2[k][1], J2[k][2]] for k in ('thigh', 'shin', 'foot', 'toe', 'arm', 'fore', 'hand', 'fingers')]
    pts += [[ex, ey, 0.3 * H], [-ex, ey, 0.3 * H]]
    for p in pts:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012 * H, location=B(*p))
        bpy.context.active_object.data.materials.append(mat)
        bpy.context.active_object.show_in_front = True
    ob.data.materials.clear()
    gray = bpy.data.materials.new('body')
    gray.diffuse_color = (0.8, 0.8, 0.8, 0.5)
    ob.data.materials.append(gray)
    bpy.context.scene.display.shading.show_xray = True
    bpy.context.scene.display.shading.xray_alpha = 0.55
    grid_render(png, ob)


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


def cut_rows(ob, ys):
    """Straight horizontal cuts across the body and legs (hems, waistlines, boot tops) so
    color borders there run straight instead of following the triangles."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for y in ys:
        faces = [f for f in bm.faces if abs(O(f.calc_center_median()).y - y) < 0.06 and not chain_of(O(f.calc_center_median())).startswith('arm')]
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=B(0, y, 0), plane_no=B(0, 1, 0))
    bm.to_mesh(ob.data)
    bm.free()


def stripe_tables(ob):
    """Striped tops ({"stripes": {"y0", "y1", "x", "arm_to"}}): read the stripes off the concept
    down the chest (by height, carried round the body) and down the right sleeve (by distance
    from the shoulder), as runs [(start, end, class)] of 'shirt' / 'band'."""
    st = CONF['stripes']
    sample = projector(ob)
    def runs(points):
        out = []
        for t, (px, py) in points:
            k = nearest(sample(px, py), ('shirt', 'band'))
            if out and out[-1][2] == k:
                out[-1][1] = t
            else:
                out.append([t, t, k])
        # drop slivers (antialiasing, folds): merge runs thinner than 4 mm into the previous one
        merged = []
        for r in out:
            if merged and r[1] - r[0] < 0.004:
                merged[-1][1] = r[1]
            elif merged and merged[-1][2] == r[2]:
                merged[-1][1] = r[1]
            else:
                merged.append(r)
        return merged
    ys = np.arange(st['y0'], st['y1'], 0.002)
    torso = runs([(float(t), (st.get('x', 0.04), float(t))) for t in ys])
    s0 = Vector(J['arm'][:2])
    d = (Vector(J['hand'][:2]) - s0).normalized()
    alongs = np.arange(st.get('arm_from', 0.02), st['arm_to'], 0.002)
    arm = runs([(float(a), (s0.x + d.x * a, s0.y + d.y * a)) for a in alongs])
    return torso, arm


STRIPES = []


def lookup(table, t):
    for a, b, k in table:
        if a <= t <= b:
            return k
    return None


def cut_stripes(ob, torso, arm):
    """Straight cuts at every stripe edge: across the body by height, across each sleeve
    perpendicular to the arm."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for a, _, _ in torso[1:]:
        faces = [f for f in bm.faces if abs(O(f.calc_center_median()).y - a) < 0.04 and chain_of(O(f.calc_center_median())) == 'torso']
        geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
        bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=B(0, a, 0), plane_no=B(0, 1, 0))
    s0 = Vector(J['arm'][:2])
    d = (Vector(J['hand'][:2]) - s0).normalized()
    for side, chain in ((1, 'armL'), (-1, 'armR')):
        for a, _, _ in arm[1:]:
            p = s0 + d * a
            faces = [f for f in bm.faces if chain_of(O(f.calc_center_median())) == chain]
            geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
            bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=B(side * p.x, p.y, 0), plane_no=B(side * d.x, d.y, 0))
    bm.to_mesh(ob.data)
    bm.free()


def classify(ob):
    """Each face takes the nearest of its body zone's colors in the concept image, then
    geometric rules: the chest band between straight cuts, hair behind the ears, the eyes."""
    sample = projector(ob)
    band = CONF.get('band') or (band_range(sample) if CONF.get('torso_mode', 'band') == 'band' else None)
    me = ob.data
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    def arm_weight(v):
        return sum(g.weight for g in me.vertices[v].groups if names.get(g.group, '')[:3] in ('arm', 'for', 'han'))
    hc, eyes = CONF['head_center'], CONF['eyes']
    hem = CONF['shorts_hem']
    shoulder = Vector(J['arm'][:2])
    zones = CONF.get('zones', ZONES)
    fallback = CONF.get('unknown', {})
    torso_mode, arm_mode = CONF.get('torso_mode', 'band'), CONF.get('arm_mode', 'sleeve')
    slots = {}
    for poly in me.polygons:
        c = O(poly.center)
        zone = zone_of(c)
        col = sample(c.x, c.y)
        # the concept's white background (side surfaces seen edge-on): decide by place
        unknown = col.min() > 0.88 and zone != 'arm'
        k = None if unknown else nearest(col, zones[zone])
        if zone == 'head':
            behind = c.z < hc[2]
            ear = abs(c.x) > CONF['ear_x'] and abs(c.z - hc[2]) < 0.05 and c.y < 0.84
            if (k in (None, 'skin')) and behind and not ear and c.y > CONF['nape_y']:
                k = 'hair'
            if k is None:
                k = 'hair' if c.y > CONF['hairline_y'] else 'skin'
            # the crown, seen only edge-on in the front view, is hair
            if c.y > CONF.get('hair_above', 9) or (c.y > CONF['hairline_y'] and O(poly.normal).y > CONF.get('crown_up', 0.55)):
                k = 'hair'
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
            along = (Vector((abs(c.x), c.y)) - s0).dot(d)
            if arm_mode == 'project':
                # colors as drawn (cuffs, oversleeves); where the drawing shows only the white
                # backdrop (surfaces seen edge-on) the sleeve length decides
                if col.min() > 0.88:
                    k = fallback.get('arm') or ('shirt' if along < CONF.get('sleeve_along', 0) else 'skin')
                elif along > CONF.get('hand_along', 9):
                    k = 'skin'
                # inside the sleeve no skin shows (light cloth reads as skin in the drawing)
                if k == 'skin' and along < CONF.get('sleeve_along', 0):
                    k = 'shirt'
                if STRIPES and along <= CONF.get('hand_along', 9):
                    k = lookup(STRIPES[1], along) or k
            elif (Vector((abs(c.x), c.y)) - s0).dot(d) < CONF['sleeve_along']:
                k = 'shirt'
            # rings along the arm (oversleeves, cuffs): [from, to, class] in units from the shoulder
            for a0, a1, cls in CONF.get('arm_bands', []):
                if a0 <= along < a1:
                    k = cls
        elif zone == 'torso':
            near_arm = max(arm_weight(v) for v in poly.vertices) > 0.4
            if c.y > CONF.get('neck_skin_above', J['head'][1] - 0.04):
                k = 'skin' if k == 'skin' else 'shirt'
            elif torso_mode == 'project':
                # stripes and blocks as drawn on the front, carried round the body by height
                k = k or fallback.get('torso', 'shirt')
                if STRIPES:
                    k = lookup(STRIPES[0], c.y) or k
                # bare skin on the torso only at the neck (shadows in the drawing read as skin)
                if k == 'skin' and c.y < CONF.get('torso_skin_above', J['head'][1] - 0.07):
                    k = 'shirt'
            elif torso_mode == 'project_front':
                # a front-only piece (an apron): drawn colors on the front, the shirt behind
                front = O(poly.normal).z > CONF.get('front_facing', 0.2) and c.z > CONF.get('front_z', -1)
                if front:
                    k = k or fallback.get('torso', 'band')
                else:
                    k = 'shorts' if c.y < CONF.get('waist_y', -1) else 'shirt'
            else:
                k = 'band' if band and band[0] < c.y < band[1] and not near_arm else 'shirt'
        elif zone == 'leg':
            if c.y > hem + 0.02:
                k = 'shorts'
            elif k is None:
                k = 'sandal' if c.y < 0.05 else fallback.get('leg', 'skin')
            if k == 'sandal' and c.y > CONF['sandal_top']:
                k = fallback.get('leg', 'skin')
            # shoes and boots are all shoe up to their top
            if c.y < CONF.get('shoe_top', 0):
                k = 'sandal'
        # height bands that override everything but the head (an apron's skirt over the thighs)
        for row in CONF.get('rows', []):
            if zone != 'head' and row['y0'] <= c.y < row['y1'] and (not row.get('front') or O(poly.normal).z > CONF.get('front_facing', 0.2)) \
                    and (not row.get('zones') or zone in row['zones']):
                k = row['cls']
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
J = CONF.get('joints', {})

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


def torso_sections(ob, n=9):
    """Cross-sections of the torso (arms left out) from the hips to the neck, so belts,
    sashes and stripes added in the game hug this body: sec<i> = [y, half width, half depth, z centre]."""
    pts = [O(v.co) for v in ob.data.vertices]
    pts = [p for p in pts if chain_of(p) == 'torso']
    y0, y1 = J['hips'][1] - 0.04, J['head'][1] - 0.02
    out = {}
    for i in range(n):
        y = y0 + (y1 - y0) * i / (n - 1)
        sl = [p for p in pts if abs(p.y - y) < 0.012]
        if len(sl) < 6:
            continue
        zs = [p.z for p in sl]
        out[f'sec{i}'] = [round(y, 4), round(max(abs(p.x) for p in sl), 4), round((max(zs) - min(zs)) / 2, 4), round((max(zs) + min(zs)) / 2, 4)]
    return out


def bind_joints(arm):
    """Joint positions after straightening (game units), in the people.bin rig format."""
    out = {'root': [0, 0, 0], 'body': [0, 0, 0]}
    for b in arm.data.bones:
        p = O(b.head_local)
        out[b.name] = [round(p.x, 5), round(p.y, 5), round(p.z, 5)]
    return out


def low_poly(ob, tris):
    """A copy of the finished hero (same weights, same color slots, same rig) collapsed to about
    `tris` triangles for characters that are small on screen. The face keeps more of its
    detail (vertex group `keep`), so the eye and mouth anchors still sit on the surface."""
    lo = ob.copy()
    lo.data = ob.data.copy()
    lo.name = ob.name + '_lo'
    bpy.context.collection.objects.link(lo)
    for m in list(lo.modifiers):
        lo.modifiers.remove(m)
    me = lo.data
    keep = lo.vertex_groups.new(name='keep')
    hc, eyes = CONF['head_center'], CONF['eyes']
    for v in me.vertices:
        p = O(v.co)
        near = math.hypot(p.x, p.y - eyes['y']) < 0.09 and p.z > hc[2] - 0.01
        if near:
            keep.add([v.index], 1.0, 'REPLACE')
    count = sum(len(p.vertices) - 2 for p in me.polygons)
    from mathutils.bvhtree import BVHTree
    # color borders are rebuilt below from the full mesh; striped tops need straight cuts again,
    # which add triangles, so collapse a little further first
    striped = bool(CONF.get('stripes'))
    pristine = lo.data.copy()
    ratio = min(1.0, tris / count)
    for attempt in range(4 if striped else 1):
        lo.data = pristine.copy()
        m = lo.modifiers.new('lo', 'DECIMATE')
        m.ratio = min(1.0, ratio)
        m.use_symmetry = True
        m.symmetry_axis = 'X'
        m.vertex_group = 'keep'
        m.invert_vertex_group = True
        m.vertex_group_factor = 0.5
        bpy.context.view_layer.objects.active = lo
        bpy.ops.object.modifier_apply(modifier=m.name)
        if not striped:
            break
        cut_stripes(lo, *STRIPES)
        now = sum(len(p.vertices) - 2 for p in lo.data.polygons)
        if abs(now - tris) < tris * 0.06:
            break
        ratio *= (tris - (now - ratio * count)) / max(1.0, ratio * count) / 1.0 if False else tris / now
    # every face takes the color slot of the nearest face of the full mesh
    full = bmesh.new(); full.from_mesh(ob.data); full.faces.ensure_lookup_table()
    tree = BVHTree.FromBMesh(full)
    for poly in lo.data.polygons:
        hit = tree.find_nearest(poly.center)
        if hit[2] is not None:
            poly.material_index = full.faces[hit[2]].material_index
    full.free()
    # the face anchors must still lie on this surface
    bm = bmesh.new(); bm.from_mesh(lo.data)
    tree = BVHTree.FromBMesh(bm)
    worst = 0.0
    for name in ('eyeL', 'eyeR', 'mouth'):
        x, y = (CONF['eyes']['x'] if name == 'eyeL' else -CONF['eyes']['x'] if name == 'eyeR' else 0.0), (CONF['eyes']['y'] if name != 'mouth' else CONF['mouth_y'])
        hit = tree.ray_cast(B(x, y, 0.5), B(0, 0, -1))[0]
        full = FACE_FULL.get(name)
        if hit is not None and full is not None:
            worst = max(worst, (O(hit) - Vector(full)).length)
    bm.free()
    print('lo face anchor drift (game units)', round(worst, 4))
    return lo


# ----------------------------------------------------------------- main
FACE_FULL = {}


def main():
    ob = load()
    if arg('--auto'):
        auto_joints(ob, arg('--auto'))
        return
    if arg('--look'):
        grid_render(arg('--look'), ob)
        return
    decimate(ob, CONF.get('triangles', 8000))
    if not CONF.get('paint_eyes'):
        fill_eyes(ob)
    face = face_points(ob)
    FACE_FULL.update({k: v for k, v in face.items() if not k.endswith('N')})
    band = CONF.get('band') or (band_range(projector(ob)) if CONF.get('torso_mode', 'band') == 'band' else None)
    if band:
        cut_band(ob, band)
    if CONF.get('cuts'):
        cut_rows(ob, CONF['cuts'])
    if CONF.get('stripes'):
        STRIPES[:] = stripe_tables(ob)
        print('stripes', [(round(a, 3), round(b, 3), k) for a, b, k in STRIPES[0]], [(round(a, 3), k) for a, _, k in STRIPES[1]])
        cut_stripes(ob, *STRIPES)
    arm = make_armature()
    weights(ob, arm)
    classify(ob)
    sections = torso_sections(ob)
    straighten(arm, ob)
    rig = bind_joints(arm)
    rig.update(face)
    rig.update(sections)
    if 'skull' in CONF:
        rig['skullC'] = [round(c, 5) for c in CONF['skull']['center']]
        rig['skullR'] = [round(c, 5) for c in CONF['skull']['r']]
    if arg('--render'):
        people.render(arg('--render'))
    D = {'build': f'hero-{NAME}'}
    lo = low_poly(ob, CONF.get('lo_triangles', 2100))
    blobs = []
    people.export_part(ob, D, blobs, f'hero:{NAME}', [])
    # export_part asks region_of only for the body part; heroes have no hidden skin
    out = os.path.join(ROOT, 'public', 'models', f'hero-{NAME}.bin.gz')
    people.write_bin(out, blobs, {D['build']: rig})
    print('triangles', len(blobs[0][8]) // 3, 'vertices', blobs[0][0]['vertices'])
    # the low level of detail: its own file, so phones only fetch it for the many bystanders
    lo_blobs = []
    people.export_part(lo, D, lo_blobs, f'hero:{NAME}:lo', [])
    people.write_bin(os.path.join(ROOT, 'public', 'models', f'hero-{NAME}-lo.bin.gz'), lo_blobs, {D['build']: rig})
    print('lo triangles', len(lo_blobs[0][8]) // 3, 'vertices', lo_blobs[0][0]['vertices'])

main()
