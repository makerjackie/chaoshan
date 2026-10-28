"""Turn a raw Hunyuan3D-2mini mesh into a game prop for 潮汕小星球.

  python art/hy3d/process.py <raw.glb> <concept.png> <out.glb> [--faces 4000] [--face 0] [--colors 9] [--preview out.png]

Steps: keep the main pieces, decimate (quadric collapse), find the view the concept
image was drawn from by matching silhouettes (yaw/pitch grid search, orthographic),
project the image colors onto the visible vertices, give hidden vertices the color of
the nearest visible one, snap every vertex to a small palette taken from the image (flat
toon colors), then normalize: feet on y = 0, centered, 1 unit tall, front toward +Z
(`--face` adds a turn in degrees when the concept's subject faces sideways). Colors are
written linear (glTF COLOR_0). Run with the Hunyuan venv python (trimesh, pymeshlab, scipy).
"""
import argparse, math, sys
import numpy as np
import trimesh
import pymeshlab
from PIL import Image
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree
from scipy import ndimage


def load_mesh(path):
    scene = trimesh.load(path, force='scene')
    meshes = [g for g in scene.dump() if isinstance(g, trimesh.Trimesh)]
    mesh = trimesh.util.concatenate(meshes)
    parts = mesh.split(only_watertight=False)
    if len(parts) > 1:
        big = max(len(p.faces) for p in parts)
        mesh = trimesh.util.concatenate([p for p in parts if len(p.faces) > 0.02 * big])
    return mesh


def decimate(mesh, faces):
    ms = pymeshlab.MeshSet()
    ms.add_mesh(pymeshlab.Mesh(mesh.vertices, mesh.faces))
    ms.meshing_remove_duplicate_vertices()
    ms.meshing_decimation_quadric_edge_collapse(targetfacenum=int(faces), preservenormal=True, planarquadric=True, qualitythr=0.4)
    m = ms.current_mesh()
    return trimesh.Trimesh(m.vertex_matrix(), m.face_matrix(), process=True)


def concept_mask(img):
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    if a[..., 3].min() < 250:
        mask = a[..., 3] > 128
    else:
        rgb = a[..., :3]
        # background is near-white: anything noticeably darker or saturated is the subject
        bright = rgb.min(axis=2)
        sat = rgb.max(axis=2) - rgb.min(axis=2)
        mask = (bright < 236) | (sat > 22)
        mask = ndimage.binary_opening(mask, iterations=2)
        mask = ndimage.binary_fill_holes(ndimage.binary_closing(mask, iterations=6))
        labels, n = ndimage.label(mask)
        if n > 1:
            sizes = ndimage.sum(mask, labels, range(1, n + 1))
            mask = labels == (1 + int(np.argmax(sizes)))
    return mask


def rot(yaw, pitch):
    cy, sy, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    return rx @ ry


def project(points, R, mask_box, size):
    """Orthographic camera looking down -Z; fit the projected box to the mask box."""
    p = points @ R.T
    x, y = p[:, 0], p[:, 1]
    x0, x1, y0, y1 = x.min(), x.max(), y.min(), y.max()
    (r0, c0), (r1, c1) = mask_box
    s = (r1 - r0) / max(1e-6, y1 - y0)
    # center horizontally on the mask box
    cx = (c0 + c1) / 2 - (x0 + x1) / 2 * s
    u = cx + x * s
    v = r1 - (y - y0) * s
    return u, v, p[:, 2]


def silhouette(u, v, shape):
    img = np.zeros(shape, bool)
    ui = np.clip(u.astype(int), 0, shape[1] - 1)
    vi = np.clip(v.astype(int), 0, shape[0] - 1)
    img[vi, ui] = True
    return ndimage.binary_closing(ndimage.binary_dilation(img, iterations=2), iterations=3)


def fit_view(mesh, mask):
    small = 192
    zoom = small / max(mask.shape)
    m = ndimage.zoom(mask.astype(np.float32), zoom, order=0) > 0.5
    rows, cols = np.nonzero(m)
    box = ((rows.min(), cols.min()), (rows.max(), cols.max()))
    pts, _ = trimesh.sample.sample_surface(mesh, 20000)
    best = (-1, 0, 0)

    def score(yaw, pitch):
        u, v, _ = project(pts, rot(yaw, pitch), box, m.shape)
        s = silhouette(u, v, m.shape)
        inter = np.logical_and(s, m).sum()
        return inter / max(1, np.logical_or(s, m).sum())

    for yaw in np.radians(np.arange(0, 360, 15)):
        for pitch in np.radians([0, 10, 20, 30]):
            iou = score(yaw, pitch)
            if iou > best[0]:
                best = (iou, yaw, pitch)
    _, by, bp = best
    for yaw in by + np.radians(np.arange(-12, 13, 3)):
        for pitch in bp + np.radians([-6, -3, 0, 3, 6]):
            iou = score(yaw, pitch)
            if iou > best[0]:
                best = (iou, yaw, pitch)
    return best


def srgb_to_linear(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('raw'); ap.add_argument('concept'); ap.add_argument('out')
    ap.add_argument('--faces', type=float, default=4000)
    ap.add_argument('--face', type=float, default=0, help='extra yaw (deg) so the subject faces +Z')
    ap.add_argument('--colors', type=int, default=9)
    ap.add_argument('--preview')
    a = ap.parse_args()

    mesh = load_mesh(a.raw)
    mesh = decimate(mesh, a.faces)
    img = Image.open(a.concept).convert('RGBA')
    mask = concept_mask(img)
    iou, yaw, pitch = fit_view(mesh, mask)
    print(f'view fit iou={iou:.3f} yaw={math.degrees(yaw):.0f} pitch={math.degrees(pitch):.0f} faces={len(mesh.faces)}')

    rgb = np.asarray(img.convert('RGB')).astype(np.float32)
    rows, cols = np.nonzero(mask)
    box = ((rows.min(), cols.min()), (rows.max(), cols.max()))
    R = rot(yaw, pitch)
    verts = mesh.vertices
    u, v, depth = project(verts, R, box, mask.shape)
    # visibility: a z-buffer from dense surface samples (larger z is nearer the camera)
    pts, _ = trimesh.sample.sample_surface(mesh, 120000)
    pu, pv, pz = project(pts, R, box, mask.shape)
    cell = 4
    H, W = mask.shape[0] // cell + 1, mask.shape[1] // cell + 1
    zbuf = np.full((H, W), -np.inf)
    np.maximum.at(zbuf, (np.clip(pv // cell, 0, H - 1).astype(int), np.clip(pu // cell, 0, W - 1).astype(int)), pz)
    zbuf = ndimage.maximum_filter(zbuf, size=3)
    vi = np.clip(v // cell, 0, H - 1).astype(int); ui = np.clip(u // cell, 0, W - 1).astype(int)
    extent = (verts.max(0) - verts.min(0)).max()
    visible = depth >= zbuf[vi, ui] - 0.02 * extent
    inside = mask[np.clip(v.astype(int), 0, mask.shape[0] - 1), np.clip(u.astype(int), 0, mask.shape[1] - 1)]
    visible &= inside
    # sample a small blurred neighbourhood of the concept
    blur = ndimage.uniform_filter(rgb, size=(5, 5, 1))
    colors = np.zeros((len(verts), 3), np.float32)
    colors[visible] = blur[np.clip(v[visible].astype(int), 0, rgb.shape[0] - 1), np.clip(u[visible].astype(int), 0, rgb.shape[1] - 1)]
    # hidden vertices: the concept pixel they project onto (the far side of a 3/4 view is
    # usually the same material as the near side in front of it); outside the drawing,
    # the nearest visible vertex
    hidden = ~visible
    proj = hidden & inside
    colors[proj] = blur[np.clip(v[proj].astype(int), 0, rgb.shape[0] - 1), np.clip(u[proj].astype(int), 0, rgb.shape[1] - 1)]
    rest = hidden & ~inside
    if rest.any() and visible.any():
        tree = cKDTree(verts[visible])
        _, idx = tree.query(verts[rest], k=4)
        colors[rest] = colors[visible][idx].mean(axis=1)
    # flat palette from the concept's subject pixels
    sample = rgb[mask][:: max(1, mask.sum() // 40000)]
    palette, _ = kmeans2(sample, a.colors, seed=3, minit='++')
    d = ((colors[:, None, :] - palette[None, :, :]) ** 2).sum(-1)
    label = d.argmin(1)
    # majority smoothing over the mesh graph (twice) to clean speckles
    nbrs = mesh.vertex_neighbors
    for _ in range(4):
        new = label.copy()
        for i, n in enumerate(nbrs):
            if len(n) < 2: continue
            vals = np.bincount(np.append(label[n], label[i]), minlength=a.colors)
            new[i] = vals.argmax()
        label = new
    linear = srgb_to_linear(palette[label])

    # normalize: subject faces +Z after undoing the camera yaw, plus the manual turn
    turn = math.radians(a.face)
    Rw = rot(yaw + turn, 0)
    out_v = verts @ Rw.T
    out_v[:, 0] -= (out_v[:, 0].max() + out_v[:, 0].min()) / 2
    out_v[:, 2] -= (out_v[:, 2].max() + out_v[:, 2].min()) / 2
    out_v[:, 1] -= out_v[:, 1].min()
    out_v /= out_v[:, 1].max()
    rgba = np.concatenate([np.clip(linear * 255, 0, 255), np.full((len(verts), 1), 255)], 1).astype(np.uint8)
    out = trimesh.Trimesh(out_v, mesh.faces, vertex_colors=rgba, process=False)
    out.export(a.out)
    print('wrote', a.out, len(out.faces), 'faces')

    if a.preview:
        views = []
        dense, fidx = trimesh.sample.sample_surface(out, 60000)
        fc = rgba[out.faces[fidx][:, 0], :3]
        for ang in (0, 90, 180, 270, 35):
            Rv = rot(math.radians(ang), math.radians(12))
            p = dense @ Rv.T
            s = 300 / max(1e-6, (p[:, :2].max(0) - p[:, :2].min(0)).max())
            px = ((p[:, 0] - p[:, 0].min()) * s + 10).astype(int)
            py = (330 - (p[:, 1] - p[:, 1].min()) * s - 10).astype(int)
            canvas = np.full((340, 340, 3), 245, np.uint8)
            zb = np.full((340, 340), -np.inf)
            order = np.argsort(p[:, 2])
            for i in order:
                x, y = px[i], py[i]
                if 0 <= x < 339 and 0 <= y < 339:
                    canvas[y:y + 2, x:x + 2] = (np.clip((fc[i] / 255) ** (1 / 2.2), 0, 1) * 255).astype(np.uint8)
            views.append(canvas)
        Image.fromarray(np.concatenate(views, 1)).save(a.preview)


if __name__ == '__main__':
    main()
