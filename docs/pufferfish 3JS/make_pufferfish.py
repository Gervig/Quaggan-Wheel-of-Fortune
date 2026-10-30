#!/usr/bin/env python3
"""
Turn a pixel-art GIF into an animated voxel 3D model (GLB) for Three.js / Blender.

How it works
  1. Every GIF frame is "inflated" into 3D: the silhouette's distance-to-edge
     gives a sphere-like thickness, so the fish is a puffy ball, not a flat card.
  2. Spikes (thin parts of the silhouette) get a fixed small thickness so they
     stay spiky instead of becoming fat slabs.
  3. The pixel colours go on the front and back faces; the face details
     (eyes / mouth) are only kept on the FRONT, the back is plain body colour.
  4. Voxels are merged into a few big quads per colour (greedy meshing) with
     hidden faces removed, so each frame is only a few thousand triangles.
  5. All unique frames go in one GLB as separate nodes, plus a glTF animation
     that switches them on/off (scale 1/0, STEP interpolation) at the GIF's
     frame timing. In Three.js that is one AnimationMixer clip, no custom code.

Usage:  python make_pufferfish.py pufferfish.gif pufferfish.glb
Needs:  pip install numpy scipy pillow
"""
import json
import struct
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

# ----------------------------- tweakable settings -----------------------------
VOXEL_SIZE = 1 / 32      # world units per voxel (64px canvas -> 2 units wide)
DEPTH = 1.0              # 1.0 = round ball, <1 flatter, >1 deeper
SPIKE_HALF_DEPTH = 1     # spikes are (2*n+1) voxels thick (1 -> 3 voxels)
SPIKE_BASE_HALF_DEPTH = 2  # spike voxels touching the body are a bit thicker
OPEN_RADIUS = 2          # silhouette parts thinner than this are "spikes"
GREEDY = True            # True = fewer triangles, but tiny T-junction cracks can show as hairlines
NUB_HEIGHT = 2           # bright dots on the body (spike tips facing you) stick out this many voxels
FRAME_SECONDS = None     # None = use the GIF's own frame durations
# ------------------------------------------------------------------------------

BODY = (252, 208, 0)
# colours that are face details -> only drawn on the front, never on the back
DETAIL = {(50, 37, 0), (243, 246, 171)}
OUTLINE = (142, 66, 59)  # also used for the mouth when it is not on the rim
STEM = (119, 68, 2)
ORANGE = (222, 136, 0)   # shaded side of the body, kept on the flanks
HIGHLIGHT = (255, 255, 20)


def load_gif(path):
    im = Image.open(path)
    frames, durs = [], []
    for i in range(im.n_frames):
        im.seek(i)
        frames.append(np.array(im.convert("RGBA")))
        durs.append(im.info.get("duration", 100) / 1000.0)
    return frames, durs


def disk(r):
    n = int(np.ceil(r))
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    return (xx * xx + yy * yy) <= r * r + 0.25


def build_voxels(rgba):
    """Return (colour_grid[z,y,x,3] uint8, solid[z,y,x] bool), y pointing UP."""
    H, W = rgba.shape[:2]
    a = rgba[..., 3] > 0

    body = ndi.binary_opening(a, structure=disk(OPEN_RADIUS))
    # drop stray bits that are not connected to the main body
    lab, n = ndi.label(body)
    if n > 1:
        sizes = ndi.sum(body, lab, range(1, n + 1))
        body = lab == (1 + int(np.argmax(sizes)))

    d = ndi.distance_transform_edt(np.pad(body, 1))[1:-1, 1:-1] - 0.5  # centre->edge
    r = max(d.max(), 1.0)
    half = np.zeros((H, W), int)
    prof = np.sqrt(np.maximum(0.0, d * (2 * r - d))) * DEPTH
    half[body] = np.maximum(1, np.round(prof[body]).astype(int))

    spike = a & ~body
    near = ndi.distance_transform_edt(~body)
    half[spike] = np.where(near[spike] <= 1.5, SPIKE_BASE_HALF_DEPTH, SPIKE_HALF_DEPTH)

    # an "edge" pixel touches transparency; its colour is the outline, keep it everywhere
    edge = a & ~ndi.binary_erosion(a, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]),
                                   border_value=0)

    return a, body, half, edge


def make_grid(rgba):
    a, body, half, edge = build_voxels(rgba)
    H, W = a.shape
    zmax = int(half.max()) + NUB_HEIGHT
    Z = 2 * zmax + 1
    col = np.zeros((Z, H, W, 3), np.uint8)
    solid = np.zeros((Z, H, W), bool)
    for y in range(H):
        for x in range(W):
            if not a[y, x]:
                continue
            c = tuple(int(v) for v in rgba[y, x, :3])
            h = int(half[y, x])
            if body[y, x] and c == HIGHLIGHT:
                h += NUB_HEIGHT
            # Colour of the flanks (everything that is not the front voxel):
            # keep it calm so the 3/4 view is not full of random stripes.
            if body[y, x]:
                if c == ORANGE:
                    plain = ORANGE            # keep the shaded underside
                elif c in (BODY, STEM):
                    plain = c
                else:
                    plain = BODY              # eyes, mouth, rim outline, highlights
            else:                             # spikes keep their own colours
                plain = BODY if c in DETAIL else c
            for z in range(-h, h + 1):
                k = z + zmax
                solid[k, y, x] = True
                # front is +z. Only the very front voxel gets the face details.
                col[k, y, x] = c if z == h else plain
    # flip y so that +y is up (image rows go top->bottom)
    return col[:, ::-1], solid[:, ::-1], zmax


def greedy_mesh(col, solid, zmax):
    """Greedy-mesh the voxel grid. Array axes are (z, y, x)."""
    Z, H, W = solid.shape
    dims = (Z, H, W)
    # world-space origin offsets (voxel size 1 here, scaled later)
    offs = (zmax + 0.5, H / 2, W / 2)  # subtract from continuous index coords
    pos, clr, idx = [], [], []

    def to_world(c):  # c = (cz, cy, cx) continuous index-space coordinates
        return (c[2] - offs[2], c[1] - offs[1], c[0] - offs[0])  # -> (x, y, z)

    for ax in range(3):
        u_ax, v_ax = [a for a in range(3) if a != ax]  # same order np.take leaves them in
        for sign in (1, -1):
            normal = [0, 0, 0]
            normal[2 - ax] = sign  # array axis 0 is world z, 1 is y, 2 is x
            for n in range(dims[ax]):
                # voxels in this layer that are solid and whose neighbour is empty
                lay = np.take(solid, n, axis=ax)
                m = n + sign
                if 0 <= m < dims[ax]:
                    nb = np.take(solid, m, axis=ax)
                else:
                    nb = np.zeros_like(lay)
                face = lay & ~nb
                if not face.any():
                    continue
                lay_col = np.take(col, n, axis=ax)  # (u, v, 3) after axis removal
                # key colours into single ints so we can compare cheaply
                key = (lay_col[..., 0].astype(np.int32) << 16 |
                       lay_col[..., 1].astype(np.int32) << 8 |
                       lay_col[..., 2].astype(np.int32))
                key = np.where(face, key + 1, 0)  # +1 so black is non-zero
                used = np.zeros_like(face)
                nu, nv = key.shape
                for iu, iv in np.argwhere(face):
                    if used[iu, iv]:
                        continue
                    k = key[iu, iv]
                    w = 1
                    while GREEDY and iv + w < nv and key[iu, iv + w] == k and not used[iu, iv + w]:
                        w += 1
                    hgt = 1
                    while GREEDY and iu + hgt < nu:
                        row = key[iu + hgt, iv:iv + w]
                        if np.all(row == k) and not used[iu + hgt, iv:iv + w].any():
                            hgt += 1
                        else:
                            break
                    used[iu:iu + hgt, iv:iv + w] = True
                    plane = n + (1 if sign == 1 else 0)
                    corners = []
                    for du, dv in ((0, 0), (hgt, 0), (hgt, w), (0, w)):
                        c = [0.0, 0.0, 0.0]
                        c[ax] = plane
                        c[u_ax] = iu + du
                        c[v_ax] = iv + dv
                        corners.append(to_world(c))
                    p = np.array(corners, float)
                    # winding: make triangle normal point along `normal`
                    if np.dot(np.cross(p[1] - p[0], p[3] - p[0]), normal) < 0:
                        p = p[::-1]
                    base = len(pos)
                    rgb = [((k - 1) >> 16) & 255, ((k - 1) >> 8) & 255, (k - 1) & 255]
                    for q in p:
                        pos.append(q)
                        clr.append(rgb)
                    idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    pos = np.array(pos, np.float32) * VOXEL_SIZE
    clr = np.array(clr, np.float32) / 255.0
    # glTF vertex colours are linear; our palette is sRGB
    clr = np.where(clr <= 0.04045, clr / 12.92, ((clr + 0.055) / 1.055) ** 2.4)
    rgba = np.concatenate([np.round(clr * 255), np.full((len(clr), 1), 255)], axis=1).astype(np.uint8)
    itype = np.uint16 if len(pos) < 65535 else np.uint32
    return pos, rgba, np.array(idx, itype)


# ------------------------------- GLB writer -----------------------------------
class Buf:
    def __init__(self):
        self.data = bytearray()
        self.views, self.accs = [], []

    def add(self, arr, target=None, comp=None, typ=None, minmax=False, normalized=False):
        while len(self.data) % 4:
            self.data.append(0)
        raw = arr.tobytes()
        view = {"buffer": 0, "byteOffset": len(self.data), "byteLength": len(raw)}
        if target:
            view["target"] = target
        self.views.append(view)
        self.data += raw
        acc = {"bufferView": len(self.views) - 1, "componentType": comp,
               "count": int(arr.shape[0]), "type": typ}
        if normalized:
            acc["normalized"] = True
        if minmax:
            acc["min"] = [float(v) for v in np.atleast_1d(arr.min(axis=0))]
            acc["max"] = [float(v) for v in np.atleast_1d(arr.max(axis=0))]
        self.accs.append(acc)
        return len(self.accs) - 1


def write_glb(path, meshes, frame_to_mesh, times, loop_end):
    FLOAT, UINT, USHORT, UBYTE, ARR, ELEM = 5126, 5125, 5123, 5121, 34962, 34963
    b = Buf()
    gl_meshes, nodes = [], []
    for i, (pos, clr, idx) in enumerate(meshes):
        prim = {
            "attributes": {
                "POSITION": b.add(pos, ARR, FLOAT, "VEC3", minmax=True),
                # no NORMAL on purpose: glTF then means flat shading, which is what voxels want
                "COLOR_0": b.add(clr, ARR, UBYTE, "VEC4", normalized=True),
            },
            "indices": b.add(idx.reshape(-1, 1), ELEM, USHORT if idx.dtype == np.uint16 else UINT, "SCALAR"),
            "material": 0,
        }
        gl_meshes.append({"name": f"puffer_pose_{i:02d}", "primitives": [prim]})
        nodes.append({"name": f"pose_{i:02d}", "mesh": i})

    # keyframes: one per GIF frame start, plus the loop end (same state as frame 0)
    key_t = np.array(list(times) + [loop_end], np.float32).reshape(-1, 1)
    t_acc = b.add(key_t.reshape(-1), None, FLOAT, "SCALAR", minmax=True)
    samplers, channels = [], []
    state_for_key = list(frame_to_mesh) + [frame_to_mesh[0]]
    for m in range(len(meshes)):
        s = np.array([[1, 1, 1] if st == m else [0, 0, 0] for st in state_for_key], np.float32)
        o_acc = b.add(s, None, FLOAT, "VEC3")
        samplers.append({"input": t_acc, "output": o_acc, "interpolation": "STEP"})
        channels.append({"sampler": m, "target": {"node": 1 + m, "path": "scale"}})

    root = {"name": "Pufferfish", "children": list(range(1, 1 + len(meshes)))}
    gltf = {
        "asset": {"version": "2.0", "generator": "make_pufferfish.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [root] + nodes,
        "meshes": gl_meshes,
        "materials": [{"name": "voxel", "pbrMetallicRoughness": {
            "baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0.0, "roughnessFactor": 1.0}}],
        "animations": [{"name": "puff", "samplers": samplers, "channels": channels}],
        "buffers": [{"byteLength": len(b.data)}],
        "bufferViews": b.views,
        "accessors": b.accs,
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    binb = bytes(b.data) + b"\0" * ((4 - len(b.data) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binb)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(binb), 0x004E4942) + binb)


def main(src, dst):
    frames, durs = load_gif(src)
    if FRAME_SECONDS:
        durs = [FRAME_SECONDS] * len(frames)
    unique, frame_to_mesh, seen = [], [], {}
    for f in frames:
        key = f.tobytes()
        if key not in seen:
            col, solid, zmax = make_grid(f)
            seen[key] = len(unique)
            unique.append(greedy_mesh(col, solid, zmax))
        frame_to_mesh.append(seen[key])
    times = np.concatenate([[0], np.cumsum(durs)[:-1]])
    write_glb(dst, unique, frame_to_mesh, times, float(np.sum(durs)))
    tris = [len(m[2]) // 3 for m in unique]
    print(f"{len(frames)} frames -> {len(unique)} unique poses, "
          f"{min(tris)}-{max(tris)} triangles each, loop {np.sum(durs):.2f}s")
    print("frame -> pose:", frame_to_mesh)


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "pufferfish.gif"
    dst = sys.argv[2] if len(sys.argv) > 2 else "pufferfish.glb"
    main(src, dst)
