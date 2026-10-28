"""Builds the cast's bodies and clothes in Blender and exports them for the game.

    blender -b --factory-startup -P art/blender/people.py -- [--out public/models] [--render out.png] [--blend people.blend]

Every body and garment is modelled around the same joint graph in an A-pose
(skin modifier + subdivision, cut open at the hems), weighted to the armature
with Blender's automatic weights (garments copy the body's weights), then posed
back into the game's bind pose (arms and legs straight down, no bone has a rest
rotation) and applied. Shoes are rigid on the feet and built in the bind pose.

people.bin.gz keeps, per vertex: position and normal in character space (+Y up,
+Z face), the two strongest bones, a color slot and a body region (the game
drops skin hidden under clothes). Shape keys `heavy` and `female` (adults) are
exported as position deltas.

Coordinates below are the game's: x = character left, y = up, z = face.
"""
import bpy, bmesh, math, sys, os, json, struct
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

OUT = arg('--out', 'public/models')
RENDER = arg('--render')
BLEND = arg('--blend')
ONLY = arg('--only')

def B(x, y, z):
    return Vector((x, -z, y))

def O(v):
    return Vector((v.x, v.z, -v.y))

# ----------------------------------------------------------------- dimensions
def dims(build):
    """Mirror of humanoid.ts proportions() for a default spec of this build."""
    adult = build == 'adult'
    thigh, shin, ankle = (0.238, 0.228, 0.066) if adult else (0.212, 0.205, 0.062)
    H = 1.14 if adult else 1.0
    sh = 1.12 if adult else 1.0
    D = dict(build=build, adult=adult, H=H, sh=sh, ankle=ankle, shin=shin, thigh=thigh,
             hipX=0.068 if adult else 0.062, hipY=ankle + shin + thigh,
             waistUp=(0.085 if adult else 0.075) * H, shoulderY=0.196 * H,
             shoulderX=(0.112 + 0.016) * (0.55 + 0.45 * sh), neckY=0.252 * H,
             upperArm=0.168 if adult else 0.148, foreArm=0.15 if adult else 0.13,
             arm=1.12 if adult else 1.0, leg=1.1 if adult else 1.0, neck=1.2 if adult else 1.0,
             foot=1.12 if adult else 1.0, hand=1.12 if adult else 1.0)
    D['tb'] = D['hipY'] + D['waistUp']
    D['neckPivot'] = D['tb'] + D['neckY']
    return D

ARM_SPREAD = math.radians(22)
LEG_SPREAD = math.radians(7)

def joints(D):
    """Bind-pose joint positions (arms and legs straight down)."""
    tb, hy = D['tb'], D['hipY']
    J = {'root': (0, 0, 0), 'body': (0, 0, 0), 'hips': (0, hy, 0), 'torso': (0, tb, 0), 'head': (0, D['neckPivot'], 0)}
    for s, k in ((1, 'L'), (-1, 'R')):
        hx = s * D['hipX']
        J['thigh' + k] = (hx, hy, 0)
        J['shin' + k] = (hx, hy - D['thigh'], 0)
        J['foot' + k] = (hx, hy - D['thigh'] - D['shin'], 0)
        sx, sy = s * D['shoulderX'], tb + D['shoulderY']
        J['arm' + k] = (sx, sy, 0)
        J['fore' + k] = (sx, sy - D['upperArm'], 0)
        J['hand' + k] = (sx, sy - D['upperArm'] - D['foreArm'], 0)
    return J

def chain_pivot(D, chain):
    J = joints(D)
    k = chain[-1]
    s = 1 if k == 'L' else -1
    if chain.startswith('arm'):
        return J['arm' + k], ARM_SPREAD * s
    return J['thigh' + k], LEG_SPREAD * s

def apose(D, p, chain):
    """Move a bind-pose point of an arm/leg chain into the A-pose."""
    if chain is None:
        return Vector(p)
    (px, py, _), a = chain_pivot(D, chain)
    x, y, z = p
    dx, dy = x - px, y - py
    c, n = math.cos(a), math.sin(a)
    return Vector((px + dx * c - dy * n, py + dx * n + dy * c, z))

def limb_plane(D, chain, down):
    """Plane across a limb `down` below its root joint (bind units); normal points away from the body."""
    (px, py, pz), a = chain_pivot(D, chain)
    co = apose(D, (px, py - down, pz), chain)
    no = Vector((math.sin(a), -math.cos(a), 0))
    return co, no

# ----------------------------------------------------------------- slots and regions
SLOTS = ['skin', 'main', 'trim', 'second', 'accent', 'button', 'sole', 'stripe', 'petal', 'center', 'inner']
SLOT_COLORS = {'skin': (0.95, 0.78, 0.66), 'main': (0.92, 0.92, 0.88), 'trim': (0.3, 0.5, 0.85), 'second': (0.2, 0.25, 0.5),
               'accent': (0.85, 0.3, 0.25), 'button': (0.8, 0.8, 0.7), 'sole': (0.85, 0.82, 0.74), 'stripe': (0.15, 0.25, 0.5),
               'petal': (1, 0.95, 0.9), 'center': (0.95, 0.75, 0.25), 'inner': (0.6, 0.6, 0.6)}
REGIONS = ['keep', 'torsoHi', 'torsoLo', 'hips', 'neck', 'armA', 'armB', 'foreA', 'foreB', 'hand', 'thighA', 'thighB', 'shinA', 'shinB', 'foot']
BONES = ['root', 'body', 'hips', 'torso', 'head', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR',
         'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR']

def slot_materials(ob):
    for name in SLOTS:
        mat = bpy.data.materials.get('slot_' + name)
        if mat is None:
            mat = bpy.data.materials.new('slot_' + name)
            mat.diffuse_color = (*SLOT_COLORS[name], 1)
        ob.data.materials.append(mat)

# ----------------------------------------------------------------- graph
class Graph:
    """Skin-modifier graph in game coordinates (A-posed per node)."""
    def __init__(self, D):
        self.D = D
        self.nodes = []   # [name, A-posed Vector, (rx, rz), chain]
        self.edges = []   # (i, j, chain)
        self.ix = {}

    def node(self, name, p, r, chain=None, parent=None):
        self.nodes.append([name, apose(self.D, p, chain), r, chain])
        i = len(self.nodes) - 1
        self.ix[name] = i
        if parent is not None:
            self.edges.append((self.ix[parent], i, chain or 'torso'))
        return i

    def subset(self, names, ease=None):
        """A new graph with these nodes (in order), radii grown by ease(name, r)."""
        g = Graph(self.D)
        keep = set(names)
        for n in self.nodes:
            if n[0] not in keep:
                continue
            g.nodes.append([n[0], n[1].copy(), ease(n[0], n[2]) if ease else n[2], n[3]])
            g.ix[n[0]] = len(g.nodes) - 1
        for i, j, c in self.edges:
            a, b = self.nodes[i][0], self.nodes[j][0]
            if a in keep and b in keep:
                g.edges.append((g.ix[a], g.ix[b], c))
        return g

    def add(self, name, p, r, parent, chain=None):
        """Extra node given directly in A-posed coordinates."""
        self.nodes.append([name, Vector(p), r, chain])
        self.ix[name] = len(self.nodes) - 1
        self.edges.append((self.ix[parent], self.ix[name], chain or 'torso'))

    def label(self, p):
        """Chain of the nearest edge (by distance minus radius)."""
        best, chain = 1e9, 'torso'
        for i, j, c in self.edges:
            a, b = self.nodes[i][1], self.nodes[j][1]
            ab = b - a
            t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
            r = self.nodes[i][2][0] * (1 - t) + self.nodes[j][2][0] * t
            d = (p - (a + ab * t)).length - r
            if d < best:
                best, chain = d, c
        return chain

    def mesh(self, name, subsurf=1, smooth=0.6):
        me = bpy.data.meshes.new(name)
        me.from_pydata([B(*n[1]) for n in self.nodes], [(i, j) for i, j, _ in self.edges], [])
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        mod = ob.modifiers.new('skin', 'SKIN')
        mod.branch_smoothing = smooth
        mod.use_smooth_shade = True
        for i, n in enumerate(self.nodes):
            ob.data.skin_vertices[0].data[i].radius = n[2]
        ob.data.skin_vertices[0].data[0].use_root = True
        if subsurf:
            sub = ob.modifiers.new('sub', 'SUBSURF')
            sub.levels = sub.render_levels = subsurf
        apply_modifiers(ob)
        return ob

def apply_modifiers(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    bpy.data.meshes.remove(old)

def morph(base, key, p):
    """Where point p (game coords, A-pose) goes when the graph's radii change from base to key.
    The offset from each nearby bone axis is scaled by the radius ratio, softly blended."""
    acc, wsum = Vector((0, 0, 0)), 0.0
    cands = []
    for i, j, _ in base.edges:
        a, b = base.nodes[i][1], base.nodes[j][1]
        ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
        q = a + ab * t
        rb = [base.nodes[i][2][c] * (1 - t) + base.nodes[j][2][c] * t for c in (0, 1)]
        rk = [key.nodes[i][2][c] * (1 - t) + key.nodes[j][2][c] * t for c in (0, 1)]
        d = (p - q).length - rb[0]
        cands.append((d, q, ab, rb, rk))
    best = min(c[0] for c in cands)
    for d, q, ab, rb, rk in cands:
        w = math.exp(-(d - best) / 0.008)
        if w < 1e-3:
            continue
        off = p - q
        axis = ab.normalized() if ab.length > 1e-9 else Vector((0, 1, 0))
        along = axis * off.dot(axis)
        perp = off - along
        # x/z ellipse axes for a vertical segment; limbs are nearly round
        sx, sz = rk[0] / max(rb[0], 1e-6), rk[1] / max(rb[1], 1e-6)
        if abs(axis.y) > 0.7:
            perp = Vector((perp.x * sx, perp.y, perp.z * sz))
        else:
            perp = perp * ((sx + sz) * 0.5)
        acc += (q + along + perp) * w
        wsum += w
    return acc / wsum

def add_keys(ob, base, keys):
    """Shape keys on ob from graph radius changes (base -> each key graph)."""
    ob.shape_key_add(name='Basis')
    for name, g in keys.items():
        kb = ob.shape_key_add(name=name)
        for i, v in enumerate(ob.data.vertices):
            kb.data[i].co = B(*morph(base, g, O(v.co)))

def with_keys(base_graph, key_graphs, name, subsurf=1, morph_base=None, morph_keys=None):
    """Mesh of base_graph; shape keys morph it by the body graphs' radius changes."""
    ob = base_graph.mesh(name, subsurf)
    add_keys(ob, morph_base or base_graph, morph_keys or key_graphs)
    slot_materials(ob)
    return ob

# ----------------------------------------------------------------- bmesh editing
class Edit:
    """bmesh session on an object; shape keys follow every operation."""
    def __init__(self, ob, graph):
        self.ob, self.g = ob, graph
        self.bm = bmesh.new()
        self.bm.from_mesh(ob.data)

    def inside(self, c, chains):
        """Coarse body part test by position (A-pose keeps arms and legs apart)."""
        D = self.g.D
        sx = D['shoulderX'] * 0.78
        for ch in chains:
            if ch == 'torso' and not self.inside(c, ('armL', 'armR')):
                return True
            if ch.startswith('arm'):
                # near the arm's A-pose axis, or well outside the shoulder
                s = 1 if ch[-1] == 'L' else -1
                co, no = limb_plane(D, ch, 0.0)
                d = c - co
                along = d.dot(no)
                perp = (d - no * along).length
                if c.x * s > sx * 0.6 and along > -0.03 and self.g.label(c) == ch:
                    return True
            if ch.startswith('leg') and c.x * (1 if ch[-1] == 'L' else -1) > 0 and c.y < D['hipY'] + 0.01:
                return True
        return False

    def faces_in(self, chains):
        return [f for f in self.bm.faces if any(self.inside(O(v.co), chains) for v in f.verts)]

    def cut(self, co, no, chains, clear=True, where=None):
        """Bisect the chains' faces (or faces whose verts pass `where`) by a plane (game coords);
        clear the side `no` points to."""
        faces = self.faces_in(chains) if where is None else [f for f in self.bm.faces if all(where(O(v.co)) for v in f.verts)]
        geom = set(faces)
        for f in faces:
            geom.update(f.edges)
            geom.update(f.verts)
        bmesh.ops.bisect_plane(self.bm, geom=list(geom), plane_co=B(*co), plane_no=B(*no) - B(0, 0, 0), clear_outer=clear, dist=1e-5)
        loose = [v for v in self.bm.verts if not v.link_faces]
        bmesh.ops.delete(self.bm, geom=loose, context='VERTS')

    def paint(self, slot, test, chains=None):
        """Assign a slot to faces whose center (game coords) passes test."""
        k = SLOTS.index(slot)
        for f in self.bm.faces:
            c = O(f.calc_center_median())
            if (chains is None or self.inside(c, chains)) and test(c):
                f.material_index = k

    def done(self):
        self.bm.to_mesh(self.ob.data)
        self.bm.free()
        self.ob.data.update()

def solidify(ob, thickness=0.004):
    m = ob.modifiers.new('solid', 'SOLIDIFY')
    m.thickness = thickness
    m.offset = -1
    m.use_rim = True
    m.material_offset = 0
    m.material_offset_rim = 0
    m.use_flip_normals = False
    # shape keys survive the modifier only when applied through the key-aware path
    apply_keeping_keys(ob, m)

def apply_keeping_keys(ob, mod):
    keys = ob.data.shape_keys.key_blocks if ob.data.shape_keys else []
    if not keys:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=mod.name)
        return
    names = [k.name for k in keys]
    shapes = {}
    for name in names:
        for k in keys:
            k.value = 0.0
        if name != names[0]:
            keys[name].value = 1.0
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        shapes[name] = me
    base = shapes[names[0]]
    old = ob.data
    ob.modifiers.remove(mod)
    ob.data = base
    ob.shape_key_add(name='Basis')
    for name in names[1:]:
        kb = ob.shape_key_add(name=name)
        for i, v in enumerate(shapes[name].vertices):
            kb.data[i].co = v.co
        bpy.data.meshes.remove(shapes[name])
    bpy.data.meshes.remove(old)

# ----------------------------------------------------------------- body
# Subdivision rounds the skin modifier's boxes inward; radii are authored as the
# finished half-widths and grown by this factor.
ROUND = 1.14

def body_graph(D, heavy=0.0, female=0.0):
    """Nodes of the bare body. `heavy` / `female` change radii only (same topology)."""
    g = Graph(D)
    tb, H = D['tb'], D['H']
    W = 1 + 0.2 * heavy
    belly = 0.03 * heavy
    sh = D['sh'] * (1 - 0.1 * female)
    hipw = 1 + 0.12 * female
    def node(name, p, r, chain=None, parent=None):
        g.node(name, p, (r[0] * ROUND, r[1] * ROUND), chain, parent)
    node('pelvis', (0, tb - 0.085 * H, -0.004), ((0.098 * hipw + belly * 0.4) * W, (0.074 + belly * 0.5) * W))
    node('waist', (0, tb + 0.0 * H, 0), ((0.09 * (1 - 0.08 * female) + belly) * W, (0.07 + belly) * W), parent='pelvis')
    node('chest', (0, tb + 0.11 * H, 0.004), ((0.1 * (0.6 + 0.4 * sh) + belly * 0.5) * W, (0.077 + 0.014 * female + belly * 0.4) * W), parent='waist')
    node('upper', (0, tb + 0.178 * H, -0.004), (0.098 * sh * W, 0.066 * W), parent='chest')
    node('neckbase', (0, tb + 0.226 * H, -0.006), (0.048 * D['neck'] * W, 0.044 * D['neck'] * W), parent='upper')
    node('neck', (0, D['neckPivot'] + 0.03, -0.004), (0.029 * D['neck'], 0.029 * D['neck']), parent='neckbase')
    J = joints(D)
    L = D['leg'] * (1 + 0.16 * heavy)
    A = D['arm'] * (1 + 0.14 * heavy)
    for k in 'LR':
        s = 1 if k == 'L' else -1
        hx, hy, _ = J['thigh' + k]
        kn = hy - D['thigh']
        an = D['ankle']
        leg = 'leg' + k
        node('hip' + k, (hx, hy - 0.004, 0), (0.054 * L * hipw, 0.058 * L), leg, 'pelvis')
        node('thighm' + k, (hx, hy - D['thigh'] * 0.5, 0.004), (0.047 * L, 0.05 * L), leg, 'hip' + k)
        node('knee' + k, (hx, kn, 0.004), (0.035 * L, 0.038 * L), leg, 'thighm' + k)
        node('calf' + k, (hx, kn - D['shin'] * 0.3, -0.004), (0.036 * L, 0.041 * L), leg, 'knee' + k)
        node('ankle' + k, (hx, an + 0.012, -0.004), (0.023 * L, 0.025 * L), leg, 'calf' + k)
        f = D['foot']
        node('heel' + k, (hx, an * 0.45, -0.012), (0.025 * f, 0.022), leg, 'ankle' + k)
        node('ball' + k, (hx + s * 0.004, 0.02, 0.066 * f), (0.032 * f, 0.018), leg, 'heel' + k)
        node('toe' + k, (hx + s * 0.006, 0.015, 0.096 * f), (0.028 * f, 0.012), leg, 'ball' + k)
        sx, sy, _ = J['arm' + k]
        el = sy - D['upperArm']
        wr = el - D['foreArm']
        arm = 'arm' + k
        node('shoulder' + k, (sx - s * 0.008, sy + 0.002, -0.002), (0.034 * A, 0.038 * A), arm, 'upper')
        node('biceps' + k, (sx, sy - D['upperArm'] * 0.5, 0), (0.028 * A, 0.03 * A), arm, 'shoulder' + k)
        node('elbow' + k, (sx, el, -0.002), (0.023 * A, 0.025 * A), arm, 'biceps' + k)
        node('forem' + k, (sx, el - D['foreArm'] * 0.38, 0.002), (0.025 * A, 0.023 * A), arm, 'elbow' + k)
        node('wrist' + k, (sx, wr + 0.006, 0.002), (0.017 * A, 0.015 * A), arm, 'forem' + k)
        h = D['hand']
        node('palm' + k, (sx, wr - 0.028 * h, 0.004), (0.017 * h, 0.028 * h), arm, 'wrist' + k)
        node('fingers' + k, (sx, wr - 0.06 * h, 0.01), (0.014 * h, 0.024 * h), arm, 'palm' + k)
        node('thumb' + k, (sx - s * 0.003, wr - 0.026 * h, 0.03 * h), (0.01 * h, 0.01 * h), arm, 'palm' + k)
    return g

def shapes_for(D):
    # (body_graph also knows a `female` shape; the game does not use it yet)
    return {'heavy': dict(heavy=1.0)}

def build_body(D):
    base = body_graph(D)
    keys = {k: body_graph(D, **v) for k, v in shapes_for(D).items()}
    ob = with_keys(base, keys, 'body_' + D['build'])
    ob['part'] = 'body'
    return ob, base

# ----------------------------------------------------------------- garments
TORSO = {'torso'}
def ARMS():
    return {'armL', 'armR'}
def LEGS():
    return {'legL', 'legR'}

ARM_NODES = ('shoulder', 'biceps', 'elbow', 'forem', 'wrist', 'palm', 'fingers', 'thumb')
LEG_NODES = ('hip', 'thighm', 'knee', 'calf', 'ankle', 'heel', 'ball', 'toe')

def sleeve_len(D, sleeve):
    return {'none': 0, 'short': D['upperArm'] * 0.42, 'elbow': D['upperArm'] - 0.006,
            'long': D['upperArm'] + D['foreArm'] - 0.012, 'rolled': D['upperArm'] + D['foreArm'] * 0.4}[sleeve]

def leg_hem(D, kind):
    legLen = D['thigh'] + D['shin']
    return {'shorts': D['thigh'] * 0.42, 'knee': D['thigh'] + 0.012, 'rolled': D['thigh'] + D['shin'] * 0.62, 'trousers': legLen - 0.004}[kind]

class Part:
    """One exported part: objects to weight (copied from the body, or rigid on a bone)."""
    def __init__(self, name, covers):
        self.name, self.covers = name, covers
        self.copy = []     # objects that take the body's weights
        self.rigid = []    # (object, bone)

def morph_graphs(D):
    return body_graph(D), {k: body_graph(D, **v) for k, v in shapes_for(D).items()}

def garment_object(name, D, ease):
    """A shell over the whole body graph (radii grown by ease(name, r)), with shape keys.
    Using every node keeps the junctions shaped like the body's; cuts remove the rest."""
    body, keys = morph_graphs(D)
    g = body.subset([n[0] for n in body.nodes], ease)
    ob = with_keys(g, None, name, morph_base=body, morph_keys=keys)
    return ob, g

def keep_islands(e, seeds):
    """Drop every piece not connected to the vertices nearest the seeds (game coords)."""
    bm = e.bm
    bm.verts.ensure_lookup_table()
    seen = set()
    for seed in seeds:
        start = min(bm.verts, key=lambda v: (O(v.co) - Vector(seed)).length)
        if start in seen:
            continue
        seen.add(start)
        stack = [start]
        while stack:
            v = stack.pop()
            for ed in v.link_edges:
                w = ed.other_vert(v)
                if w not in seen:
                    seen.add(w)
                    stack.append(w)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in seen], context='VERTS')

def limb_test(D, chain, lo, hi):
    """Center test: between lo and hi below the limb's root joint (bind units)."""
    c0, n0 = limb_plane(D, chain, 0.0)
    return lambda c: lo <= (c - c0).dot(n0) <= hi

# -------- details (game coords, A-pose), each with the garment's shape keys
def detail_object(name, bm, slot, D):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    slot_materials(ob)
    for p in ob.data.polygons:
        p.material_index = SLOTS.index(slot)
    for p in ob.data.polygons:
        p.use_smooth = True
    body, keys = morph_graphs(D)
    add_keys(ob, body, keys)
    return ob

def frame(normal, up=Vector((0, 1, 0))):
    """Matrix whose z axis is `normal` (game coords)."""
    z = normal.normalized()
    x = up.cross(z)
    if x.length < 1e-4:
        x = Vector((1, 0, 0))
    x.normalize()
    y = z.cross(x)
    return Matrix((x, y, z)).transposed()

def bm_blob(center, normal, r, scale=(1, 1, 0.5), subdiv=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    M = frame(normal)
    for v in bm.verts:
        q = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))
        v.co = B(*(center + M @ q))
    return bm

def bm_box(center, normal, size, up=Vector((0, 1, 0))):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    M = frame(normal, up)
    for v in bm.verts:
        q = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        v.co = B(*(center + M @ q))
    return bm

def bm_disc(center, normal, r, n=6):
    bm = bmesh.new()
    M = frame(normal)
    c = bm.verts.new(B(*center))
    ring = [bm.verts.new(B(*(center + M @ Vector((math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r, 0))))) for i in range(n)]
    for i in range(n):
        bm.faces.new((c, ring[i], ring[(i + 1) % n]))
    return bm

def bm_strip(rings):
    """Open quad strip through rings (lists of game points), smooth."""
    bm = bmesh.new()
    loops = [[bm.verts.new(B(*p)) for p in r] for r in rings]
    for a, b in zip(loops, loops[1:]):
        for i in range(len(a) - 1):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return bm

def bm_ribbon(points, width, thick=0.004):
    """A flat strap along points (game coords), its width across x."""
    bm = bmesh.new()
    prev = None
    for p in points:
        p = Vector(p)
        quad = [bm.verts.new(B(*(p + Vector((dx, 0, 0)) + n))) for dx in (-width / 2, width / 2) for n in (Vector((0, 0, 0)),)]
        if prev:
            bm.faces.new((prev[0], prev[1], quad[1], quad[0]))
        prev = quad
    return bm

class Surface:
    """Ray queries against a shell (game coords)."""
    def __init__(self, ob):
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        self.tree = BVHTree.FromBMesh(bm)
        bm.free()

    def hit(self, origin, direction):
        loc, nor, _, _ = self.tree.ray_cast(B(*origin), B(*direction) - B(0, 0, 0))
        if loc is None:
            return None, None
        return O(loc), O(nor + Vector((0, 0, 0)))

    def front(self, x, y, side=1):
        """Point on the front (side=1) or back surface at x, y, and its normal."""
        return self.hit(Vector((x, y, side * 0.6)), Vector((0, 0, -side)))

    def around(self, y, angle, center_z=0.0):
        """Point on the surface at height y seen from `angle` (0 = front)."""
        d = Vector((math.sin(angle), 0, math.cos(angle)))
        return self.hit(Vector((0, y, center_z)) + d * 0.6, -d)

def hole_ellipse(ob, y, tol=0.02):
    """Half-widths and z center of the open boundary near height y."""
    me = ob.data
    count = {}
    for poly in me.polygons:
        for k in poly.edge_keys:
            count[k] = count.get(k, 0) + 1
    pts = []
    for (i, j), c in count.items():
        if c == 1:
            for v in (i, j):
                p = O(me.vertices[v].co)
                if abs(p.y - y) < tol:
                    pts.append(p)
    xs = [p.x for p in pts]
    zs = [p.z for p in pts]
    return (max(xs) - min(xs)) / 2, (max(zs) - min(zs)) / 2, (max(zs) + min(zs)) / 2

def collar(D, ob, y, kind, slot):
    """Neck finish around the neckline hole at height y."""
    rx, rz, zc = hole_ellipse(ob, y)
    H = D['H']
    n = 18
    if kind == 'round':
        rings = []
        for dy, grow in ((0.006, -0.002), (0.0, 0.006), (-0.008, 0.008)):
            rings.append([(math.sin(2 * math.pi * i / n) * (rx + grow), y + dy, zc + math.cos(2 * math.pi * i / n) * (rz + grow)) for i in range(n + 1)])
        return bm_strip(rings)
    gap = 0.5 if kind == 'shirt' else 0.22
    angles = [gap + (2 * math.pi - 2 * gap) * i / n for i in range(n + 1)]
    if kind == 'shirt':
        # turned down: from the neckline out and down over the shoulders, points at the front
        rings = []
        for t, dy, grow in ((0, 0.012, 0.0), (0.5, 0.004, 0.018), (1, -0.022 * H, 0.032)):
            row = []
            for a in angles:
                front = max(0.0, math.cos(a)) ** 3
                row.append((math.sin(a) * (rx + grow), y + dy - front * 0.022 * t, zc + math.cos(a) * (rz + grow) + front * 0.008 * t))
            rings.append(row)
        return bm_strip(rings)
    # mandarin: a short upright band
    rings = [[(math.sin(a) * (rx + g), y + dy, zc + math.cos(a) * (rz + g)) for a in angles] for dy, g in ((-0.004, 0.004), (0.024, 0.0))]
    return bm_strip(rings)

def finish(ob, thickness=0.004):
    """Cloth thickness: an inner shell (darker 'inner' slot) and a rim at every hem."""
    m = ob.modifiers.new('solid', 'SOLIDIFY')
    m.thickness = thickness
    m.offset = -1
    m.use_rim = True
    m.material_offset = len(SLOTS)
    m.material_offset_rim = 0
    apply_keeping_keys(ob, m)

def attach(shell, details):
    if not details:
        return shell
    name = shell.name
    ob = join([shell] + details, name)
    return ob

def flowers(D, surf, points, details):
    for p, nrm in points:
        if p is None:
            continue
        details.append(detail_object('petal', bm_disc(p + nrm * 0.0035, nrm, 0.011, 6), 'petal', D))
        details.append(detail_object('center', bm_disc(p + nrm * 0.0045, nrm, 0.0045, 5), 'center', D))

def make_top(D, kind, sleeve, pattern=None):
    """Torso garment with sleeves, cut at the neckline, hem and sleeve hems, plus its details."""
    H, tb = D['H'], D['tb']
    loose = {'singlet': 0.009, 'tee': 0.012, 'shirt': 0.011, 'polo': 0.011, 'longsleeve': 0.009, 'jacket': 0.016, 'dress': 0.009}[kind]
    flare = {'short': 0.012, 'elbow': 0.007, 'rolled': 0.008}.get(sleeve, 0.003)
    slen = sleeve_len(D, sleeve)
    def ease(name, r):
        base = name.rstrip('LR')
        e = loose
        if base in ARM_NODES:
            e = loose * 0.8
            pos = {'shoulder': 0.0, 'biceps': D['upperArm'] * 0.5, 'elbow': D['upperArm'], 'forem': D['upperArm'] + D['foreArm'] * 0.38, 'wrist': D['upperArm'] + D['foreArm']}.get(base, 1)
            if slen and pos > 0:
                e += flare * min(1.0, pos / slen)
        elif base == 'pelvis':
            e = max(loose * 1.5, 0.016)
        elif base in ('neckbase', 'neck'):
            e = loose * 0.6
        return (r[0] + e, r[1] + e)
    name = f'top:{kind}:{sleeve}' + (f':{pattern}' if pattern else '')
    ob, g = garment_object(name, D, ease)
    e = Edit(ob, g)
    hem = (-0.05 if kind != 'dress' else -0.02) * H + tb
    neck = {'singlet': 0.15, 'shirt': 0.236, 'polo': 0.236, 'jacket': 0.238}.get(kind, 0.231) * H + tb
    e.cut((0, neck, 0), (0, 1, 0), TORSO)
    e.cut((0, hem, 0), (0, -1, 0), TORSO)
    for k in 'LR':
        s = 1 if k == 'L' else -1
        if sleeve == 'none':
            # arm holes: cut the arm off right at the shoulder joint
            co, no = limb_plane(D, 'arm' + k, 0.004)
            e.cut(tuple(co), tuple(no), {'arm' + k})
        else:
            co, no = limb_plane(D, 'arm' + k, slen)
            e.cut(tuple(co), tuple(no), {'arm' + k})
    keep_islands(e, [(0, tb + 0.08 * H, 0)])
    e.paint('main', lambda c: True)
    # hems and cuffs: a trim band (same as main unless the outfit gives a trim)
    trim_w = 0.012
    if kind not in ('dress', 'singlet'):
        e.cut((0, hem + trim_w, 0), (0, 1, 0), TORSO, clear=False)
        e.paint('trim', lambda c: c.y < hem + trim_w, TORSO)
    if sleeve in ('short', 'long'):
        for k in 'LR':
            co, no = limb_plane(D, 'arm' + k, slen - trim_w)
            e.cut(tuple(co), tuple(no), {'arm' + k}, clear=False)
            e.paint('trim', limb_test(D, 'arm' + k, slen - trim_w, 9), {'arm' + k})
    if sleeve == 'rolled':
        for k in 'LR':
            co, no = limb_plane(D, 'arm' + k, slen - 0.026)
            e.cut(tuple(co), tuple(no), {'arm' + k}, clear=False)
            e.paint('trim', limb_test(D, 'arm' + k, slen - 0.026, 9), {'arm' + k})
    if pattern == 'stripes':
        every, width = 0.034, 0.014
        y = neck - every * 0.5
        while y > hem + 0.006:
            e.cut((0, y, 0), (0, 1, 0), TORSO, clear=False)
            e.cut((0, y - width, 0), (0, 1, 0), TORSO, clear=False)
            e.paint('stripe', lambda c, yy=y: yy - width < c.y < yy, TORSO)
            y -= every
        for k in 'LR':
            d = every * 0.5
            while d < slen - 0.004:
                for dd in (d, d + width):
                    co, no = limb_plane(D, 'arm' + k, dd)
                    e.cut(tuple(co), tuple(no), {'arm' + k}, clear=False)
                e.paint('stripe', limb_test(D, 'arm' + k, d, d + width), {'arm' + k})
                d += every
    if pattern == 'bands':
        # the band tee: a wide band (stripe slot) over a thin one (accent slot), torso-local heights
        for (cy, h), slot in (((0.115, 0.04), 'stripe'), ((0.082, 0.014), 'accent')):
            y0, y1 = tb + (cy - h / 2) * H, tb + (cy + h / 2) * H
            e.cut((0, y0, 0), (0, 1, 0), TORSO, clear=False)
            e.cut((0, y1, 0), (0, 1, 0), TORSO, clear=False)
            e.paint(slot, lambda c, y0=y0, y1=y1: y0 < c.y < y1, TORSO)
    if kind == 'jacket':
        # an open front shows the shirt underneath (second slot)
        front = [f for f in e.bm.faces if O(f.calc_center_median()).z > 0.02 and e.inside(O(f.calc_center_median()), TORSO)]
        for x in (-0.022, 0.022):
            geom = set(front)
            for f in front:
                geom.update(f.edges); geom.update(f.verts)
            bmesh.ops.bisect_plane(e.bm, geom=list(geom), plane_co=B(x, 0, 0), plane_no=B(1, 0, 0) - B(0, 0, 0), clear_outer=False, dist=1e-5)
            front = [f for f in e.bm.faces if O(f.calc_center_median()).z > 0.02 and e.inside(O(f.calc_center_median()), TORSO)]
        e.paint('second', lambda c: abs(c.x) < 0.022 and c.z > 0.02 and c.y < neck - 0.004, TORSO)
    e.done()
    surf = Surface(ob)
    details = []
    collar_kind = {'shirt': 'shirt', 'polo': 'shirt', 'jacket': 'mandarin'}.get(kind, 'round' if kind in ('tee', 'longsleeve') else None)
    if collar_kind:
        details.append(detail_object('collar', collar(D, ob, neck, collar_kind, None), 'trim' if kind in ('polo', 'tee', 'longsleeve', 'jacket') else 'main', D))
    W = 1.0
    if kind in ('shirt', 'polo'):
        for k in range(2 if kind == 'polo' else 4):
            y = neck - (0.022 + k * 0.055) * H
            if y < hem + 0.02:
                break
            p, nrm = surf.front(0, y)
            if p is not None:
                details.append(detail_object('button', bm_blob(p + nrm * 0.003, nrm, 0.0065, (1, 1, 0.5)), 'button', D))
    if kind in ('shirt', 'jacket'):
        p, nrm = surf.front(0.05 * W, tb + 0.15 * H)
        if p is not None:
            details.append(detail_object('pocket', bm_box(p + nrm * 0.002, nrm, (0.04, 0.042, 0.004)), 'trim' if kind == 'jacket' else 'main', D))
    if kind == 'singlet':
        for s in (1, -1):
            pf, nf = surf.front(s * 0.052, neck - 0.004)
            pb, nb = surf.front(s * 0.052, neck - 0.004, -1)
            if pf is None or pb is None:
                continue
            pts = []
            for y in (neck - 0.004, neck + 0.02 * H, neck + 0.04 * H):
                q, nq = BODY_SURFACE.front(s * 0.056, y)
                if q is not None:
                    pts.append(q + nq * 0.008)
            for z in (pf.z * 0.45, pf.z * 0.2, 0.0, pb.z * 0.2, pb.z * 0.45):
                q, _ = BODY_SURFACE.hit(Vector((s * 0.056, tb + 0.5, z)), Vector((0, -1, 0)))
                if q is not None:
                    pts.append(q + Vector((0, 0.007, 0)))
            for y in (neck + 0.04 * H, neck + 0.02 * H, neck - 0.004):
                q, nq = BODY_SURFACE.front(s * 0.056, y, -1)
                if q is not None:
                    pts.append(q + nq * 0.008)
            details.append(detail_object('strap', bm_ribbon(pts, 0.024), 'main', D))
    if kind == 'dress':
        pts = []
        for i, (x, y) in enumerate(((-0.05, 0.17), (0.045, 0.13), (-0.015, 0.075), (0.06, 0.04), (-0.06, 0.01), (0.02, 0.2))):
            pts.append(surf.front(x, tb + y * H))
            pts.append(surf.front(-x, tb + y * H, -1))
        flowers(D, surf, pts, details)
    finish(ob)
    ob = attach(ob, details)
    part = Part(name, covers_top(kind, sleeve))
    part.copy.append(ob)
    if kind == 'dress':
        sk = make_skirt(D, 'dress', tb - 0.02 * H, 0.2 * H, 0.07, 'sole')
        part.rigid.append((sk, 'hips'))
        part.covers = part.covers + ['hips']
    return part

def covers_top(kind, sleeve):
    c = ['torsoLo'] if kind == 'singlet' else ['torsoHi', 'torsoLo']
    c += {'none': [], 'short': ['armA'], 'elbow': ['armA', 'armB'], 'long': ['armA', 'armB', 'foreA', 'foreB'], 'rolled': ['armA', 'armB', 'foreA']}[sleeve]
    return c

def make_bottom(D, kind):
    H, tb = D['H'], D['tb']
    if kind == 'skirt':
        part = Part('bottom:skirt', ['hips'])
        part.rigid.append((make_skirt(D, 'skirt', tb + 0.012 * H, 0.17 * H, 0.06, 'main', pleats=True), 'hips'))
        return part
    hem = leg_hem(D, kind)
    loose = {'shorts': 0.013, 'knee': 0.012, 'rolled': 0.011, 'trousers': 0.01}[kind]
    flare = {'shorts': 0.013, 'knee': 0.01, 'rolled': 0.007, 'trousers': 0.005}[kind]
    def ease(name, r):
        base = name.rstrip('LR')
        e = loose if base in LEG_NODES else 0.005
        if base in LEG_NODES:
            pos = {'hip': 0.0, 'thighm': D['thigh'] * 0.5, 'knee': D['thigh'], 'calf': D['thigh'] + D['shin'] * 0.3, 'ankle': D['thigh'] + D['shin']}.get(base, 1)
            e += flare * min(1.0, pos / hem)
        return (r[0] + e, r[1] + e)
    name = f'bottom:{kind}'
    ob, g = garment_object(name, D, ease)
    e = Edit(ob, g)
    waist = tb + 0.014 * H
    e.cut((0, waist, 0), (0, 1, 0), TORSO)
    for k in 'LR':
        co, no = limb_plane(D, 'leg' + k, hem)
        e.cut(tuple(co), tuple(no), {'leg' + k})
    keep_islands(e, [(0, D['hipY'], 0)])
    e.paint('main', lambda c: True)
    # waistband / belt
    e.cut((0, waist - 0.016, 0), (0, 1, 0), TORSO, clear=False)
    e.paint('trim', lambda c: c.y > waist - 0.016, TORSO)
    if kind == 'rolled':
        for k in 'LR':
            co, no = limb_plane(D, 'leg' + k, hem - 0.032)
            e.cut(tuple(co), tuple(no), {'leg' + k}, clear=False)
            e.paint('second', limb_test(D, 'leg' + k, hem - 0.032, 9), {'leg' + k})
    e.done()
    finish(ob)
    covers = {'shorts': ['hips', 'thighA'], 'knee': ['hips', 'thighA', 'thighB'], 'rolled': ['hips', 'thighA', 'thighB', 'shinA'], 'trousers': ['hips', 'thighA', 'thighB', 'shinA', 'shinB']}[kind]
    part = Part(name, covers)
    part.copy.append(ob)
    return part

def make_skirt(D, name, top_y, length, flare, slot, pleats=False):
    """A bell from top_y down `length`, rigid on the hips (a skin chain cut open at both ends)."""
    H = D['H']
    body, keys = morph_graphs(D)
    def chain(gr):
        g = Graph(D)
        wr = gr.nodes[gr.ix['waist']][2]
        pr = gr.nodes[gr.ix['pelvis']][2]
        hr = gr.nodes[gr.ix['hipL']][2]
        hipw = abs(gr.nodes[gr.ix['hipL']][1].x) + hr[0]
        g.node('top', (0, top_y + 0.03, 0), (wr[0] + 0.014, wr[1] + 0.012))
        g.node('band', (0, top_y, 0), (wr[0] + 0.014, wr[1] + 0.012), parent='top')
        g.node('hip', (0, top_y - length * 0.4, 0), (max(pr[0], hipw) + 0.022 + flare * 0.3, pr[1] + 0.03 + flare * 0.25), parent='band')
        g.node('hem', (0, top_y - length, 0), (max(pr[0], hipw) + 0.03 + flare, pr[1] + 0.036 + flare * 0.8), parent='hip')
        g.node('end', (0, top_y - length - 0.03, 0), (max(pr[0], hipw) + 0.03 + flare, pr[1] + 0.036 + flare * 0.8), parent='hem')
        return g
    base = chain(body)
    ob = base.mesh('skirt_' + name, subsurf=1, smooth=0.0)
    ob.shape_key_add(name='Basis')
    for k, kg in keys.items():
        other = chain(kg).mesh('tmp', subsurf=1, smooth=0.0)
        kb = ob.shape_key_add(name=k)
        for i, v in enumerate(other.data.vertices):
            kb.data[i].co = v.co
        bpy.data.objects.remove(other)
    slot_materials(ob)
    e = Edit(ob, base)
    allf = lambda: [f for f in e.bm.faces]
    for y, no in ((top_y, (0, 1, 0)), (top_y - length, (0, -1, 0))):
        faces = allf()
        geom = set(faces)
        for f in faces:
            geom.update(f.edges); geom.update(f.verts)
        bmesh.ops.bisect_plane(e.bm, geom=list(geom), plane_co=B(0, y, 0), plane_no=B(*no) - B(0, 0, 0), clear_outer=True, dist=1e-5)
    e.paint(slot, lambda c: True)
    faces = allf()
    geom = set(faces)
    for f in faces:
        geom.update(f.edges); geom.update(f.verts)
    bmesh.ops.bisect_plane(e.bm, geom=list(geom), plane_co=B(0, top_y - length + 0.012, 0), plane_no=B(0, 1, 0) - B(0, 0, 0), clear_outer=False, dist=1e-5)
    e.paint('trim', lambda c: c.y < top_y - length + 0.012)
    if pleats:
        e.paint('stripe', lambda c: c.y < top_y - 0.03 and int((math.atan2(c.x, c.z) + math.pi) / (2 * math.pi) * 16) % 2 == 0 and c.y > top_y - length + 0.012)
    e.done()
    finish(ob)
    return ob

def make_apron(D, bib):
    H, tb = D['H'], D['tb']
    part = Part('apron:' + ('bib' if bib else 'plain'), [])
    sk = make_skirt(D, 'apron', tb + 0.008 * H, 0.22 * H, 0.03, 'main')
    # keep the front half only
    bm = bmesh.new(); bm.from_mesh(sk.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(0, 0, -0.005), plane_no=B(0, 0, -1) - B(0, 0, 0), clear_outer=True, dist=1e-5)
    bm.to_mesh(sk.data); bm.free()
    part.rigid.append((sk, 'hips'))
    if bib:
        def ease(name, r):
            return (r[0] + 0.02, r[1] + 0.02)
        ob, g = garment_object(part.name, D, ease)
        e = Edit(ob, g)
        e.cut((0, tb + 0.19 * H, 0), (0, 1, 0), TORSO)
        e.cut((0, tb + 0.008 * H, 0), (0, -1, 0), TORSO)
        e.cut((0, 0, 0.005), (0, 0, -1), TORSO)
        for s in (1, -1):
            e.cut((s * 0.068, 0, 0), (s, 0, 0), TORSO)
        keep_islands(e, [(0, tb + 0.1 * H, 0.1)])
        e.paint('main', lambda c: True)
        e.done()
        finish(ob)
        surf = Surface(ob)
        details = []
        for s in (1, -1):
            pf, nf = surf.front(s * 0.05, tb + 0.185 * H)
            if pf is None:
                continue
            pts = [pf]
            for z in (0.03, 0.0, -0.03):
                q, _ = BODY_SURFACE.hit(Vector((s * 0.05, tb + 0.5, z)), Vector((0, -1, 0)))
                if q is not None:
                    pts.append(q + Vector((0, 0.012, 0)))
            q, nq = BODY_SURFACE.front(s * 0.035, tb + 0.12 * H, -1)
            if q is not None:
                pts.append(q + nq * 0.024)
            details.append(detail_object('strap', bm_ribbon(pts, 0.014), 'trim', D))
        ob = attach(ob, details)
        part.copy.append(ob)
    return part

def limb_shell(D, name, chains, ease_e, lo, hi):
    """A tube over limbs between lo and hi below their root joints."""
    def ease(n, r):
        return (r[0] + ease_e, r[1] + ease_e)
    ob, g = garment_object(name, D, ease)
    e = Edit(ob, g)
    seeds = []
    for ch in chains:
        co, no = limb_plane(D, ch, lo)
        e.cut(tuple(co), tuple(-no), {ch} | TORSO)
        co, no = limb_plane(D, ch, hi)
        e.cut(tuple(co), tuple(no), {ch})
        c0, n0 = limb_plane(D, ch, (lo + hi) / 2)
        seeds.append(tuple(c0))
    keep_islands(e, seeds)
    e.paint('main', lambda c: True)
    return ob, e

def make_oversleeves(D):
    lo, hi = D['upperArm'] - 0.01, D['upperArm'] + D['foreArm'] - 0.014
    ob, e = limb_shell(D, 'oversleeves', ['armL', 'armR'], 0.02, lo, hi)
    for k in 'LR':
        co, no = limb_plane(D, 'arm' + k, hi - 0.012)
        e.cut(tuple(co), tuple(no), {'arm' + k}, clear=False)
        e.paint('trim', limb_test(D, 'arm' + k, hi - 0.012, 9), {'arm' + k})
    e.done()
    finish(ob)
    part = Part('oversleeves', ['foreA'])
    part.copy.append(ob)
    return part

def make_socks(D, height):
    legLen = D['thigh'] + D['shin']
    h = 0.12 if height == 'high' else 0.035
    ob, e = limb_shell(D, 'socks:' + height, ['legL', 'legR'], 0.004, legLen - h, 9)
    e.done()
    finish(ob, 0.002)
    part = Part('socks:' + height, ['foot'] + (['shinB'] if height == 'high' else []))
    part.copy.append(ob)
    return part

# ----------------------------------------------------------------- shoes (bind pose, rigid on the feet)
def loft(name, rings, cap=True):
    """Closed tube through rings of points (game coords)."""
    bm = bmesh.new()
    loops = [[bm.verts.new(B(*p)) for p in ring] for ring in rings]
    n = len(rings[0])
    for a, b in zip(loops, loops[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap:
        bm.faces.new(list(reversed(loops[0])))
        bm.faces.new(loops[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

def ring(cx, cy, cz, rx, ry, n=10, flat=0.0, sq=2.0):
    """Ring in the x/y plane at z (a foot cross-section): superellipse, optional flat bottom."""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        x = math.copysign(abs(c) ** (2 / sq), c) * rx
        y = math.copysign(abs(s) ** (2 / sq), s) * ry
        if y < -ry * (1 - flat):
            y = -ry * (1 - flat)
        pts.append((cx + x, cy + y, cz))
    return pts

SHOE_UPPERS = {
    # z along the foot, half-width, height of the upper, (z, w, h)
    'sneaker': [(-0.05, 0.024, 0.05), (-0.042, 0.034, 0.064), (0.0, 0.038, 0.07), (0.05, 0.041, 0.052), (0.092, 0.036, 0.038), (0.12, 0.018, 0.024)],
    'canvas': [(-0.048, 0.022, 0.046), (-0.04, 0.032, 0.06), (0.0, 0.036, 0.064), (0.05, 0.039, 0.048), (0.092, 0.034, 0.034), (0.118, 0.016, 0.022)],
    'cloth': [(-0.044, 0.02, 0.03), (-0.036, 0.03, 0.04), (0.0, 0.033, 0.042), (0.05, 0.036, 0.036), (0.09, 0.031, 0.028), (0.113, 0.014, 0.02)],
    'leather': [(-0.046, 0.021, 0.04), (-0.038, 0.031, 0.05), (0.0, 0.034, 0.052), (0.05, 0.037, 0.04), (0.094, 0.032, 0.03), (0.12, 0.012, 0.02)],
    'boot': [(-0.046, 0.026, 0.13), (-0.038, 0.036, 0.135), (0.0, 0.04, 0.13), (0.05, 0.04, 0.05), (0.092, 0.035, 0.036), (0.118, 0.016, 0.024)],
}

def make_shoes(D, kind):
    J = joints(D)
    f = D['foot']
    part = Part(f'shoes:{kind}', ['foot'] if kind in SHOE_UPPERS else [])
    if kind == 'boot':
        part.covers = ['foot', 'shinB']
    sole_h = {'sneaker': 0.012, 'canvas': 0.009, 'leather': 0.009, 'cloth': 0.008, 'boot': 0.012, 'sandal': 0.009, 'flipflop': 0.008}[kind]
    for k in 'LR':
        x = J['foot' + k][0]
        s = 1 if k == 'L' else -1
        obs = []
        if kind in SHOE_UPPERS:
            rings = []
            for z, w, h in SHOE_UPPERS[kind]:
                rings.append(ring(x + s * 0.003 * (z > 0.03), sole_h + h * 0.5 - 0.002, z * f, w * f, h * 0.5, 12, flat=0.15, sq=2.6))
            up = loft(f'upper{k}', rings)
            sub = up.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
            apply_modifiers(up)
            slot_materials(up)
            for p in up.data.polygons:
                c = O(p.center)
                p.material_index = SLOTS.index('main')
                if kind == 'sneaker' and abs(c.x - x) > 0.03 * f and 0.03 < c.y < 0.05 and -0.03 < c.z < 0.06:
                    p.material_index = SLOTS.index('accent')
                if kind in ('sneaker', 'canvas') and c.z > 0.085 * f and c.y < sole_h + 0.02:
                    p.material_index = SLOTS.index('sole')  # rubber toe cap
            obs.append(up)
            if kind in ('sneaker', 'canvas'):
                # tongue / laces
                bm = bm_box(Vector((x, sole_h + 0.058, 0.038 * f)), Vector((0, 0.8, 0.6)), (0.03 * f, 0.05, 0.008))
                ob = bpy.data.objects.new('laces', bpy.data.meshes.new('laces'))
                bm.to_mesh(ob.data); bm.free()
                bpy.context.scene.collection.objects.link(ob)
                slot_materials(ob)
                for p in ob.data.polygons:
                    p.material_index = SLOTS.index('button')
                obs.append(ob)
        L = [(-0.05, 0.03), (-0.035, 0.036), (0.02, 0.036), (0.07, 0.041), (0.105, 0.035), (0.125, 0.018)]
        sole = loft(f'sole{k}', [ring(x, sole_h / 2, z * f, w * f, sole_h / 2, 12, sq=3.0) for z, w in L])
        slot_materials(sole)
        for p in sole.data.polygons:
            p.material_index = SLOTS.index('sole' if kind not in ('sandal', 'flipflop') else 'main')
        obs.append(sole)
        if kind in ('sandal', 'flipflop'):
            straps = [(0.076, 0.03), (0.04, 0.036), (-0.024, 0.034)] if kind == 'sandal' else [(0.052, 0.033)]
            for z, w in straps:
                # an arch over the foot: half ring from sole to sole
                pts0, pts1 = [], []
                for i in range(9):
                    a = math.pi * i / 8
                    hx, hy = math.cos(a) * w * f, math.sin(a) * (0.024 if z > 0.06 else 0.034)
                    pts0.append((x + hx, sole_h + hy, (z - 0.007) * f))
                    pts1.append((x + hx, sole_h + hy, (z + 0.007) * f))
                st = bpy.data.objects.new('strap', bpy.data.meshes.new('strap'))
                bm = bm_strip([pts0, pts1]); bm.to_mesh(st.data); bm.free()
                bpy.context.scene.collection.objects.link(st)
                m = st.modifiers.new('solid', 'SOLIDIFY'); m.thickness = 0.005; m.offset = 0
                apply_modifiers(st)
                slot_materials(st)
                for p in st.data.polygons:
                    p.material_index = SLOTS.index('accent' if kind == 'flipflop' else 'main')
                obs.append(st)
        if kind == 'cloth':
            bm = bm_box(Vector((x, sole_h + 0.034, 0.03 * f)), Vector((0, 1, 0)), (0.05 * f, 0.008, 0.006), up=Vector((0, 0, 1)))
            ob = bpy.data.objects.new('band', bpy.data.meshes.new('band'))
            bm.to_mesh(ob.data); bm.free()
            bpy.context.scene.collection.objects.link(ob)
            slot_materials(ob)
            for p in ob.data.polygons:
                p.material_index = SLOTS.index('main')
            obs.append(ob)
        joined = join(obs, f'shoe{k}')
        part.rigid.append((joined, 'foot' + k))
    return part

def join(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = name
    return ob

# ----------------------------------------------------------------- rig and weights
def make_armature(D, name):
    J = joints(D)
    arm = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, arm)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.edit_bones
    def bone(n, head, tail, parent=None, chain=None):
        b = eb.new(n)
        b.head = B(*apose(D, head, chain))
        b.tail = B(*apose(D, tail, chain))
        if parent:
            b.parent = eb[parent]
        return b
    bone('hips', J['hips'], (0, D['tb'], 0))
    bone('torso', J['torso'], J['head'])
    bone('head', J['head'], (0, J['head'][1] + 0.12, 0), 'torso')
    for k in 'LR':
        bone('thigh' + k, J['thigh' + k], J['shin' + k], 'hips', 'leg' + k)
        bone('shin' + k, J['shin' + k], J['foot' + k], 'thigh' + k, 'leg' + k)
        fx = J['foot' + k][0]
        bone('foot' + k, J['foot' + k], (fx, 0.02, 0.09 * D['foot']), 'shin' + k, 'leg' + k)
        bone('arm' + k, J['arm' + k], J['fore' + k], 'torso', 'arm' + k)
        bone('fore' + k, J['fore' + k], J['hand' + k], 'arm' + k, 'arm' + k)
        hx, hy, _ = J['hand' + k]
        bone('hand' + k, J['hand' + k], (hx, hy - 0.06 * D['hand'], 0), 'fore' + k, 'arm' + k)
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob

def auto_weights(mesh_ob, arm_ob, graph=None):
    bpy.ops.object.select_all(action='DESELECT')
    mesh_ob.select_set(True)
    arm_ob.select_set(True)
    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    if graph is not None:
        clean_weights(mesh_ob, graph)

ALLOWED = {
    'torso': {'hips', 'torso', 'head', 'armL', 'armR', 'thighL', 'thighR'},
    'armL': {'torso', 'armL', 'foreL', 'handL'}, 'armR': {'torso', 'armR', 'foreR', 'handR'},
    'legL': {'hips', 'thighL', 'shinL', 'footL'}, 'legR': {'hips', 'thighR', 'shinR', 'footR'},
}

def clean_weights(ob, graph):
    """Heat weights bleed between hands and hips in the A-pose: keep only the bones of
    the chain each vertex belongs to (nearest graph segment), then renormalize."""
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    groups = {vg.name: vg for vg in ob.vertex_groups}
    for v in ob.data.vertices:
        allowed = ALLOWED[graph.label(O(v.co))]
        total = 0.0
        for g in v.groups:
            if names[g.group] in BONES and names[g.group] not in allowed:
                g.weight = 0.0
            total += g.weight
        if total <= 1e-6:
            continue
        for g in v.groups:
            g.weight /= total

def copy_weights(src, dst, arm_ob):
    for vg in src.vertex_groups:
        if dst.vertex_groups.get(vg.name) is None:
            dst.vertex_groups.new(name=vg.name)
    m = dst.modifiers.new('dt', 'DATA_TRANSFER')
    m.object = src
    m.use_vert_data = True
    m.data_types_verts = {'VGROUP_WEIGHTS'}
    m.vert_mapping = 'POLYINTERP_NEAREST'
    m.layers_vgroup_select_src = 'ALL'
    m.layers_vgroup_select_dst = 'NAME'
    apply_keeping_keys(dst, m)
    bind_to(dst, arm_ob)

def bind_to(ob, arm_ob):
    ob.parent = arm_ob
    am = ob.modifiers.new('armature', 'ARMATURE')
    am.object = arm_ob

def repose(arm_ob, meshes):
    """Rotate arms and legs straight down, bake into the meshes, make it the rest pose."""
    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode='POSE')
    for k in 'LR':
        s = 1 if k == 'L' else -1
        for n, a in (('arm' + k, ARM_SPREAD), ('thigh' + k, LEG_SPREAD)):
            pb = arm_ob.pose.bones[n]
            rest = pb.bone.matrix_local.to_3x3()
            R = Matrix.Rotation(-a * s, 3, Vector((0, -1, 0)))
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = (rest.inverted() @ R @ rest).to_quaternion()
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')
    for ob in meshes:
        for m in list(ob.modifiers):
            if m.type == 'ARMATURE':
                apply_keeping_keys(ob, m)
    bpy.context.view_layer.objects.active = arm_ob
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.armature_apply()
    bpy.ops.object.mode_set(mode='OBJECT')

# ----------------------------------------------------------------- export
def hidden_body_vertices(body, garment, reach=0.05, poke=0.025):
    """Body vertices under this garment: a ray along the skin normal meets the garment
    within `reach`, or the skin pokes out through it by less than `poke`."""
    bm = bmesh.new()
    bm.from_mesh(garment.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    out = []
    for v in body.data.vertices:
        n = v.normal
        hit = tree.ray_cast(v.co + n * 0.0005, n, reach)[0]
        if hit is None:
            hit = tree.ray_cast(v.co, -n, poke)[0]
        if hit is not None:
            out.append(v.index)
    return out

def rle(indices):
    """Sorted indices as [start, count, start, count, ...]."""
    runs = []
    for i in sorted(indices):
        if runs and runs[-2] + runs[-1] == i:
            runs[-1] += 1
        else:
            runs += [i, 1]
    return runs

def region_of(D, p, bone):
    J = joints(D)
    tb, H = D['tb'], D['H']
    y = p.y
    if bone == 'head' or (bone == 'torso' and y > tb + 0.215 * H and abs(p.x) < 0.07):
        return 'neck'
    if bone == 'torso':
        return 'torsoHi' if y > tb + 0.1 * H else 'torsoLo'
    if bone == 'hips':
        return 'hips'
    base = bone[:-1]
    k = bone[-1]
    if base == 'arm':
        return 'armA' if J['arm' + k][1] - y < D['upperArm'] * 0.36 else 'armB'
    if base == 'fore':
        return 'foreA' if J['fore' + k][1] - y < D['foreArm'] * 0.36 else 'foreB'
    if base == 'hand':
        return 'hand'
    if base == 'thigh':
        return 'thighA' if J['thigh' + k][1] - y < D['thigh'] * 0.38 else 'thighB'
    if base == 'shin':
        return 'shinA' if J['shin' + k][1] - y < D['shin'] * 0.58 else 'shinB'
    return 'foot'

def export_part(ob, D, blobs, name, covers, hidden=()):
    """Triangulate, split at slot borders, collect arrays."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    seams = [e for e in bm.edges if len(e.link_faces) == 2 and e.link_faces[0].material_index != e.link_faces[1].material_index]
    bmesh.ops.split_edges(bm, edges=seams)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    me.update()
    keys = me.shape_keys.key_blocks if me.shape_keys else []
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    n = len(me.vertices)
    slot = [0] * n
    for p in me.polygons:
        for v in p.vertices:
            slot[v] = min(p.material_index, len(SLOTS) - 1)
    pos, nor, b0, b1, w0, reg, sl = [], [], [], [], [], [], []
    for v in me.vertices:
        groups = sorted(((g.weight, names[g.group]) for g in v.groups if names.get(g.group) in BONES and g.weight > 0), reverse=True)
        if not groups:
            groups = [(1.0, 'torso')]
        (wa, a), (wb, b) = groups[0], (groups[1] if len(groups) > 1 else (0.0, groups[0][1]))
        t = wa + wb
        p = O(v.co)
        nn = O(v.normal)
        pos += [p.x, p.y, p.z]
        nor += [nn.x, nn.y, nn.z]
        b0.append(BONES.index(a)); b1.append(BONES.index(b)); w0.append(int(round(wa / t * 255)))
        reg.append(REGIONS.index(region_of(D, p, a)) if name == 'body' else 0)
        sl.append(slot[v.index])
    idx = []
    for p in me.polygons:
        idx += list(p.vertices)
    deltas = {}
    for kb in keys[1:]:
        d = []
        for i, v in enumerate(me.vertices):
            q = O(kb.data[i].co) - O(v.co)
            d += [q.x, q.y, q.z]
        deltas[kb.name] = d
    entry = {'name': name, 'build': D['build'], 'vertices': n, 'indices': len(idx),
             'covers': list(covers), 'shapes': list(deltas.keys()), 'hidden': rle(hidden)}
    blobs.append((entry, pos, nor, b0, b1, w0, reg, sl, idx, deltas))

QUANT = 1 / 16384  # positions and deltas are int16 steps of this size (range +-2 units)

def q16(x):
    return max(-32767, min(32767, int(round(x / QUANT))))

def write_bin(path, blobs, rigs):
    header = {'version': 2, 'quant': QUANT, 'bones': BONES, 'slots': SLOTS, 'regions': REGIONS, 'rigs': rigs, 'parts': []}
    chunks = []
    offset = 0
    def push(data, fmt, size):
        nonlocal offset
        raw = struct.pack(f'<{len(data)}{fmt}', *data)
        pad = (-len(raw)) % 4
        chunks.append(raw + b'\0' * pad)
        start = offset
        offset += len(raw) + pad
        return start
    for entry, pos, nor, b0, b1, w0, reg, sl, idx, deltas in blobs:
        e = dict(entry)
        e['position'] = push([q16(x) for x in pos], 'h', 2)
        e['normal'] = push([max(-127, min(127, int(round(x * 127)))) for x in nor], 'b', 1)
        e['bone0'] = push(b0, 'B', 1)
        e['bone1'] = push(b1, 'B', 1)
        e['weight'] = push(w0, 'B', 1)
        e['region'] = push(reg, 'B', 1)
        e['slot'] = push(sl, 'B', 1)
        e['index'] = push(idx, 'H', 2)
        e['deltas'] = {k: push([q16(x) for x in v], 'h', 2) for k, v in deltas.items()}
        header['parts'].append(e)
    hj = json.dumps(header, separators=(',', ':')).encode()
    hj += b' ' * ((-len(hj)) % 4)
    import gzip
    # gzip ourselves: the CDN does not compress binary types (the game unpacks it with DecompressionStream)
    with gzip.open(path, 'wb', compresslevel=9) as f:
        f.write(b'PPL1')
        f.write(struct.pack('<I', len(hj)))
        f.write(hj)
        for c in chunks:
            f.write(c)
    print('wrote', path, 4 + 4 + len(hj) + offset, 'bytes', len(blobs), 'parts')

# ----------------------------------------------------------------- render
def render(path, x_offset=0.0):
    """Front and three-quarter workbench renders (path_front.png, path_side.png)."""
    sc = bpy.context.scene
    cam_data = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cam_data)
    sc.collection.objects.link(cam)
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 1.15
    sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_object_outline = True
    sc.render.resolution_x = 800
    sc.render.resolution_y = 800
    for name, yaw in (('front', 0), ('side', 50), ('back', 180)):
        a = math.radians(yaw)
        cam.location = (x_offset + 3 * math.sin(a), -3 * math.cos(a), 0.52)
        cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = path.replace('.png', f'_{name}.png')
        bpy.ops.render.render(write_still=True)


# ----------------------------------------------------------------- hair (head design units)
# The head is the ellipsoid of humanoid.ts: radii (0.245, 0.225, 0.235) around
# (0, 0.19, 0) in the head bone's design units (+Z face). Hair is chunky and
# faceted: a shell over the skull cut at a hairline, crumpled, plus clumps of
# squashed icospheres for volume and jagged fringe tips. Flat shaded.
HEAD_C = Vector((0, 0.19, 0))
HEAD_R = Vector((0.245, 0.225, 0.235))

class Rand:
    def __init__(self, seed):
        self.s = seed
    def __call__(self, a=0.0, b=1.0):
        self.s = (self.s * 1103515245 + 12345) % 2147483648
        return a + (b - a) * self.s / 2147483648

def on_head(theta, phi, grow):
    """Point on the grown head ellipsoid; theta around y (0 = face), phi up from the equator."""
    d = Vector((math.cos(phi) * math.sin(theta), math.sin(phi), math.cos(phi) * math.cos(theta)))
    p = HEAD_C + Vector((d.x * (HEAD_R.x + grow), d.y * (HEAD_R.y + grow), d.z * (HEAD_R.z + grow)))
    n = Vector((d.x / (HEAD_R.x + grow), d.y / (HEAD_R.y + grow), d.z / (HEAD_R.z + grow))).normalized()
    return p, n

def hair_shell(name, grow, hairline, flat_top=None, crumple=0.008, seed=1, segs=(22, 12)):
    """Skull shell above hairline(theta) (a height), crumpled, edge jagged."""
    rnd = Rand(seed)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs[0], v_segments=segs[1], radius=1.0)
    for v in bm.verts:
        d = v.co.copy()
        v.co = B(*(HEAD_C + Vector((d.x * (HEAD_R.x + grow), d.z * (HEAD_R.y + grow), -d.y * (HEAD_R.z + grow)))))
    # remove below the hairline
    dead = []
    for f in bm.faces:
        c = O(f.calc_center_median())
        th = math.atan2(c.x, c.z)
        if c.y < hairline(th):
            dead.append(f)
    bmesh.ops.delete(bm, geom=dead, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    edge = {v for e in bm.edges if len(e.link_faces) == 1 for v in e.verts}
    for i, v in enumerate(bm.verts):
        p = O(v.co)
        n = (p - HEAD_C)
        n = Vector((n.x / HEAD_R.x ** 2, n.y / HEAD_R.y ** 2, n.z / HEAD_R.z ** 2)).normalized()
        p += n * rnd(-crumple, crumple)
        if flat_top is not None and p.y > flat_top:
            p.y = flat_top + (p.y - flat_top) * 0.15
        if v in edge:
            # jagged ends: every other edge vertex becomes a tip
            if i % 2:
                p.y -= rnd(0.02, 0.045)
                p += n * 0.012
            else:
                p += n * 0.004
        v.co = B(*p)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('solid', 'SOLIDIFY')
    m.thickness = 0.022
    m.offset = -1
    apply_modifiers(ob)
    return ob

def clump(p, n, r, rnd, squash=0.6, stretch=None):
    """A squashed, jittered icosphere sitting on the surface at p (normal n)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    M = frame(n, Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((0, 0, 1)))
    st = stretch or Vector((1, 1, squash))
    for v in bm.verts:
        q = Vector((v.co.x * st.x * rnd(0.8, 1.15), v.co.y * st.y * rnd(0.8, 1.15), v.co.z * st.z * rnd(0.85, 1.1)))
        v.co = B(*(p + M @ q))
    return bm

def clumps_over(bm_list, grow, hairline, count, r0, r1, seed, ymin_margin=0.02, theta_range=(-math.pi, math.pi), phi_max=1.45, squash=0.6):
    rnd = Rand(seed)
    k = 0
    tries = 0
    while k < count and tries < count * 40:
        tries += 1
        th = rnd(*theta_range)
        ph = math.asin(rnd(-0.6, 1.0)) if phi_max > 1.4 else rnd(-0.6, phi_max)
        p, n = on_head(th, ph, grow)
        if p.y < hairline(th) + ymin_margin:
            continue
        r = rnd(r0, r1)
        bm_list.append(clump(p - n * r * 0.25, n, r, rnd, squash))
        k += 1

def tips(bm_list, grow, theta0, theta1, y, count, length, seed, out=0.012, width=0.03):
    """Downward fringe points along a hairline height y between two azimuths."""
    rnd = Rand(seed)
    for i in range(count):
        th = theta0 + (theta1 - theta0) * (i + 0.5) / count + rnd(-0.03, 0.03)
        # find phi on the ellipsoid for height y
        sy = max(-0.99, min(0.99, (y - HEAD_C.y) / (HEAD_R.y + grow)))
        p, n = on_head(th, math.asin(sy), grow + out)
        L = length * rnd(0.75, 1.2)
        bm = bmesh.new()
        side = Vector((math.cos(th), 0, -math.sin(th)))
        a = bm.verts.new(B(*(p + side * width * 0.5 + Vector((0, 0.03, 0)))))
        b = bm.verts.new(B(*(p - side * width * 0.5 + Vector((0, 0.03, 0)))))
        c = bm.verts.new(B(*(p + n * 0.008 + Vector((0, -L, 0)))))
        d = bm.verts.new(B(*(p - n * 0.014 + Vector((0, 0.02, 0)))))
        for f in ((a, b, c), (b, d, c), (d, a, c), (a, d, b)):
            bm.faces.new(f)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm_list.append(bm)

def bm_object(name, bms, slot):
    me = bpy.data.meshes.new(name)
    out = bmesh.new()
    for bm in bms:
        tmp = bpy.data.meshes.new('tmp')
        bm.to_mesh(tmp)
        out.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
        bm.free()
    out.to_mesh(me)
    out.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    slot_materials(ob)
    for p in ob.data.polygons:
        p.material_index = SLOTS.index(slot)
    return ob

def hairline_fn(front, side, back, ear_gap=False):
    """Height of the hairline by azimuth: front (face), side (ears), back."""
    def h(th):
        a = abs(th)
        if a < math.pi / 2:
            t = a / (math.pi / 2)
            y = front + (side - front) * (t * t * (3 - 2 * t))
        else:
            t = (a - math.pi / 2) / (math.pi / 2)
            y = side + (back - side) * (t * t * (3 - 2 * t))
        return y
    return h

def style_hair(style):
    """Returns [(part name, object)] for one style (appendages in their own bone space)."""
    cy = HEAD_C.y
    out = []
    if style == 'bowl':
        hl = hairline_fn(cy + 0.075, cy + 0.0, cy - 0.075)
        shell = hair_shell('bowl', 0.028, hl, seed=3)
        bms = []
        clumps_over(bms, 0.02, hl, 34, 0.06, 0.095, seed=5)
        tips(bms, 0.03, -1.2, 1.2, cy + 0.085, 11, 0.05, seed=7)
        tips(bms, 0.03, 1.5, 4.8, cy - 0.06, 14, 0.04, seed=8)
        out.append(('hair:bowl', join([shell, bm_object('c', bms, 'main')], 'hair_bowl')))
    elif style == 'buzz':
        hl = hairline_fn(cy + 0.11, cy + 0.02, cy - 0.06)
        shell = hair_shell('buzz', 0.012, hl, crumple=0.004, seed=11, segs=(20, 11))
        bms = []
        clumps_over(bms, 0.004, hl, 26, 0.035, 0.05, seed=12, squash=0.4)
        out.append(('hair:buzz', join([shell, bm_object('c', bms, 'main')], 'hair_buzz')))
    elif style == 'flat':
        hl = hairline_fn(cy + 0.1, cy + 0.02, cy - 0.06)
        top = cy + HEAD_R.y - 0.012
        shell = hair_shell('flat', 0.03, hl, flat_top=top, crumple=0.006, seed=21)
        bms = []
        # a flat bristly crown on the plateau
        rnd = Rand(22)
        for i in range(22):
            th = rnd(-math.pi, math.pi)
            rr = math.sqrt(rnd(0.0, 1.0)) * 0.62
            p = HEAD_C + Vector((math.sin(th) * rr * HEAD_R.x, 0, math.cos(th) * rr * HEAD_R.z))
            p.y = top + 0.01
            bms.append(clump(p, Vector((0, 1, 0)), rnd(0.045, 0.065), rnd, 0.3))
        tips(bms, 0.024, -1.0, 1.0, cy + 0.11, 9, 0.025, seed=23)
        out.append(('hair:flat', join([shell, bm_object('c', bms, 'main')], 'hair_flat')))
    elif style == 'part':
        hl = hairline_fn(cy + 0.1, cy + 0.01, cy - 0.07)
        shell = hair_shell('part', 0.026, hl, seed=31)
        bms = []
        clumps_over(bms, 0.022, hl, 26, 0.055, 0.085, seed=32)
        # the swoop: a row of bigger clumps sweeping from the parting across the forehead
        rnd = Rand(33)
        for i in range(6):
            th = -0.55 + i * 0.22
            p, n = on_head(th, 0.62 - i * 0.04, 0.03)
            bms.append(clump(p, n, 0.08 - i * 0.004, rnd, 0.55, Vector((1.4, 0.8, 0.55))))
        tips(bms, 0.032, -0.2, 1.1, cy + 0.1, 7, 0.045, seed=34)
        out.append(('hair:part', join([shell, bm_object('c', bms, 'main')], 'hair_part')))
    elif style in ('bob', 'braids', 'ponytail', 'tuft'):
        if style == 'bob':
            hl = hairline_fn(cy + 0.08, cy - 0.16, cy - 0.17)
            shell = hair_shell('bob', 0.034, hl, seed=41)
            bms = []
            clumps_over(bms, 0.03, hl, 40, 0.06, 0.1, seed=42)
            tips(bms, 0.036, -1.3, 1.3, cy + 0.09, 12, 0.05, seed=43)
            tips(bms, 0.04, 1.3, 2 * math.pi - 1.3, cy - 0.15, 20, 0.045, seed=44)
            out.append(('hair:bob', join([shell, bm_object('c', bms, 'main')], 'hair_bob')))
        else:
            hl = hairline_fn(cy + 0.12, cy - 0.01, cy - 0.07)
            shell = hair_shell(style, 0.022, hl, crumple=0.006, seed=51)
            bms = []
            clumps_over(bms, 0.016, hl, 22, 0.05, 0.075, seed=52, squash=0.5)
            tips(bms, 0.026, -0.9, -0.15, cy + 0.12, 4, 0.04, seed=53)
            tips(bms, 0.026, 0.15, 0.9, cy + 0.12, 4, 0.04, seed=54)
            out.append((f'hair:{style}', join([shell, bm_object('c', bms, 'main')], 'hair_' + style)))
            if style == 'braids':
                # one braid in its root bone's space (hangs down -y); the game mirrors it
                rnd = Rand(55)
                bms = [clump(Vector((0, 0, 0)), Vector((0, 0, 1)), 0.05, rnd, 0.9)]
                for i in range(4):
                    bms.append(clump(Vector((0, -0.09 - i * 0.05, 0)), Vector((0, 0, 1)), 0.036 - i * 0.004, rnd, 0.8, Vector((1, 0.85, 0.8))))
                for i in range(3):
                    bms.append(clump(Vector((0, -0.335 - i * 0.012, 0)), Vector((0, -1, 0)), 0.024 - i * 0.004, rnd, 1.0))
                braid = bm_object('braid', bms, 'main')
                tie = bm_object('tie', [clump(Vector((0, -0.05, 0)), Vector((0, 0, 1)), 0.03, rnd, 0.7, Vector((1, 0.7, 0.7))), clump(Vector((0, -0.3, 0)), Vector((0, 0, 1)), 0.024, rnd, 0.7, Vector((1, 0.7, 0.7)))], 'accent')
                out.append(('hair:braid', join([braid, tie], 'hair_braid')))
            elif style == 'ponytail':
                rnd = Rand(56)
                bms = []
                for i in range(7):
                    t = i / 6
                    bms.append(clump(Vector((rnd(-0.01, 0.01), -0.04 - t * 0.19, -0.03 - math.sin(t * 2.2) * 0.03)), Vector((0, 0, -1)), 0.05 - t * 0.025, rnd, 0.8))
                tail = bm_object('tail', bms, 'main')
                tie = bm_object('tie', [clump(Vector((0, 0, 0)), Vector((0, 0, -1)), 0.035, rnd, 0.8)], 'accent')
                out.append(('hair:tail', join([tail, tie], 'hair_tail')))
            else:
                rnd = Rand(57)
                bms = [clump(Vector((0, 0.06 + i * 0.045, 0)), Vector((0, 1, 0)), 0.055 - i * 0.012, rnd, 0.9) for i in range(4)]
                tuft = bm_object('tuft', bms, 'main')
                tie = bm_object('tie', [clump(Vector((0, 0.025, 0)), Vector((0, 1, 0)), 0.032, rnd, 0.8)], 'accent')
                out.append(('hair:sprout', join([tuft, tie], 'hair_sprout')))
    for _, ob in out:
        slot_fix(ob)
    return out

def slot_fix(ob):
    """Shell faces (joined from objects without slots) default to main."""
    if len(ob.data.materials) == 0:
        slot_materials(ob)
    for p in ob.data.polygons:
        if p.material_index == 0:
            p.material_index = SLOTS.index('main')

def export_flat(ob, name, blobs, bone='head'):
    """Flat-shaded rigid part: every triangle gets its own vertices and face normal."""
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    pos, nor, sl, idx = [], [], [], []
    for f in bm.faces:
        n = O(f.normal)
        for v in f.verts:
            p = O(v.co)
            idx.append(len(pos) // 3)
            pos += [p.x, p.y, p.z]
            nor += [n.x, n.y, n.z]
            sl.append(min(f.material_index, len(SLOTS) - 1))
    bm.free()
    n = len(pos) // 3
    b = BONES.index(bone)
    entry = {'name': name, 'build': 'hair', 'vertices': n, 'indices': len(idx), 'covers': [], 'shapes': [], 'hidden': []}
    blobs.append((entry, pos, nor, [b] * n, [b] * n, [255] * n, [0] * n, sl, idx, {}))

def build_hair(blobs, styles):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for style in styles:
        for name, ob in style_hair(style):
            export_flat(ob, name, blobs)
            print('built', name)

# ----------------------------------------------------------------- main
def hips_only_above(ob, y):
    """Waistbands follow the pelvis, not the swinging thighs (or they poke through tops):
    above y (ramping in over 4 cm) thigh weight moves to the hips."""
    names = {vg.index: vg.name for vg in ob.vertex_groups}
    hips = ob.vertex_groups.get('hips') or ob.vertex_groups.new(name='hips')
    for v in ob.data.vertices:
        t = min(1.0, (O(v.co).y - y) / 0.04)
        if t <= 0:
            continue
        moved = 0.0
        for g in v.groups:
            if names[g.group].startswith('thigh'):
                moved += g.weight * t
                g.weight *= 1 - t
        if moved > 0:
            hips.add([v.index], moved, 'ADD')

def rigid(ob, bone):
    ob.vertex_groups.new(name=bone).add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')

def build(D, wanted):
    """Body plus every wanted part; returns [(name, covers, object)] in the bind pose."""
    arm = make_armature(D, 'rig_' + D['build'])
    body, graph = build_body(D)
    auto_weights(body, arm, graph)
    global BODY_SURFACE
    BODY_SURFACE = Surface(body)
    parts = []
    for key in wanted:
        kind, *rest = key.split(':')
        if kind == 'top':
            part = make_top(D, rest[0], rest[1], rest[2] if len(rest) > 2 else None)
        elif kind == 'bottom':
            part = make_bottom(D, rest[0])
        elif kind == 'apron':
            part = make_apron(D, rest[0] == 'bib')
        elif kind == 'oversleeves':
            part = make_oversleeves(D)
        elif kind == 'socks':
            part = make_socks(D, rest[0])
        else:
            continue
        for ob in part.copy:
            copy_weights(body, ob, arm)
            if kind == 'bottom':
                hips_only_above(ob, D['hipY'] - 0.035)
            elif kind in ('top', 'apron'):
                hips_only_above(ob, -1.0)
        for ob, bone in part.rigid:
            rigid(ob, bone)
            bind_to(ob, arm)
        parts.append(part)
        print('built', key)
    repose(arm, [body] + [o for p in parts for o in p.copy] + [o for p in parts for o, _ in p.rigid])
    for key in wanted:
        kind, *rest = key.split(':')
        if kind == 'shoes':
            part = make_shoes(D, rest[0])
            for ob, bone in part.rigid:
                rigid(ob, bone)
            parts.append(part)
            print('built', key)
    out = [('body', [], body)]
    for p in parts:
        objs = p.copy + [o for o, _ in p.rigid]
        out.append((p.name, p.covers, join(objs, p.name) if len(objs) > 1 else objs[0]))
    return out

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    need = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts.json')))
    if ONLY:
        need = {k: ONLY.split(',') for k in need}
    builds = (arg('--builds') or 'child,adult').split(',')
    blobs, rigs = [], {}
    for i, build_name in enumerate(builds):
        if i:
            bpy.ops.wm.read_factory_settings(use_empty=True)
        D = dims(build_name)
        rigs[build_name] = {k: list(v) for k, v in joints(D).items()}
        out = build(D, need[build_name])
        if RENDER and i == 0:
            if arg('--heavy'):
                for _, _, ob in out:
                    if ob.data.shape_keys and 'heavy' in ob.data.shape_keys.key_blocks:
                        ob.data.shape_keys.key_blocks['heavy'].value = float(arg('--heavy'))
            render(RENDER)
        body_ob = out[0][2]
        for name, covers, ob in out:
            hidden = hidden_body_vertices(body_ob, ob) if name != 'body' else []
            export_part(ob, D, blobs, name, covers, hidden)
        if BLEND:
            bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(BLEND.replace('.blend', f'_{build_name}.blend')))
    if not ONLY or arg('--hair'):
        build_hair(blobs, (arg('--hair') or 'bowl,buzz,flat,part,bob,braids,ponytail,tuft').split(','))
        if RENDER and arg('--hair'):
            render(RENDER.replace('.png', '_hair.png'))
    os.makedirs(OUT, exist_ok=True)
    write_bin(os.path.join(OUT, 'people.bin.gz'), blobs, rigs)

# hero.py imports this file as a library
if not os.environ.get('PEOPLE_LIB'):
    main()
