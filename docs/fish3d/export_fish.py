"""
Export the Fish Kit meshes (CC0, by @nachat_dayo, shipped inside fish_library.blend)
as small web-ready GLB files for Three.js.

Run with Blender's Python (or `pip install bpy==5.2.3`):
    python export_fish.py fish_library.blend ./fish

Output:  fish/photo/<species>.glb   original photo texture (WebP, 1024x640)
         fish/pixel/<species>.glb   same fish, chunky pixel-art texture (PNG, nearest filtering)
         fish/species.json          swim parameters per species (also embedded in every GLB)

What each GLB contains
  - the LOW-poly mesh (~400 vertices), Y-up, nose toward +X, centred on the origin,
    1 unit = 1 metre of the real fish (length is in extras.fish.length)
  - custom vertex attributes read by the swim shader:
        _FIN    (part, finWeight, 0)   part: 0 body, 1/2 dorsal+anal+tail fins, 4 pectoral, 6 head detail
        _PIVOT  fin pivot, already converted to glTF axes
  - node extras:  extras.fish = { id, name, length, snout, wavelength, frequency, amplitude, env:[e0,e1,e2], cruiseSpeed }
  - material patched to alpha-cutout (MASK 0.5) + double sided, because the fins are cut out of the texture
"""
import io
import json
import os
import struct
import sys

import numpy as np

BPY_PATH = os.environ.get("BPY_PATH")
if BPY_PATH:
    sys.path.insert(0, BPY_PATH)
import bpy  # noqa: E402
from PIL import Image  # noqa: E402

PIXEL_SIZE = (128, 80)   # texture size of the pixel variant (atlas is 1024x640)
PIXEL_COLORS = 32        # palette size of the pixel variant


def attr(mesh, name):
    a = mesh.attributes[name]
    n = len(a.data)
    if a.data_type == "FLOAT_VECTOR":
        arr = np.zeros(n * 3, np.float32)
        a.data.foreach_get("vector", arr)
        return arr.reshape(-1, 3)
    arr = np.zeros(n, np.float32)
    a.data.foreach_get("value", arr)
    return arr


def species_params(obj):
    m = obj.data
    first = lambda n: float(attr(m, n)[0])  # noqa: E731  (constant over the whole mesh)
    return {
        "id": obj["species_id"],
        "name": bpy.data.materials[obj.material_slots[0].material.name].name.replace("Shoals · ", ""),
        "length": first("shoal_length"),
        "snout": first("shoal_snout"),
        "wavelength": first("shoal_wavelength"),
        "frequency": first("shoal_frequency"),
        "amplitude": first("shoal_amplitude"),
        "env": [first("shoal_env_x"), first("shoal_env_y"), first("shoal_env_z")],
        "cruiseSpeed": first("shoal_cruise_speed"),
        "fast": {  # kept for a possible "startled / fast" mode
            "frequency": first("shoal_burst_frequency"),
            "amplitude": first("shoal_burst_amplitude"),
            "exert": first("shoal_burst_exert"),
            "speed": first("shoal_burst_speed"),
        },
    }


def pixelate_atlas(image, tmp_dir, name):
    """Downscale + palette-quantise the atlas so the fish looks like it belongs next to pixel art."""
    w, h = image.size
    px = np.array(image.pixels[:], np.float32).reshape(h, w, 4)[::-1]  # Blender rows are bottom-up
    px = (np.clip(px, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)       # linear -> sRGB-ish for the PIL work
    img = Image.fromarray(px, "RGBA")
    alpha = img.getchannel("A").resize(PIXEL_SIZE, Image.BOX).point(lambda v: 255 if v > 127 else 0)
    rgb = img.convert("RGB").resize(PIXEL_SIZE, Image.BOX)
    rgb = rgb.quantize(colors=PIXEL_COLORS, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    path = os.path.join(tmp_dir, name + ".png")
    out.save(path)
    return path


def read_glb(path):
    data = open(path, "rb").read()
    jlen, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20:20 + jlen])
    off = 20 + jlen
    blen, _ = struct.unpack_from("<II", data, off)
    return gltf, data[off + 8:off + 8 + blen]


def write_glb(path, gltf, binary):
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    binary += b"\0" * ((4 - len(binary) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(binary), 0x004E4942) + binary)


def main(blend, out_dir):
    bpy.ops.wm.open_mainfile(filepath=blend)
    scene = bpy.context.scene
    tmp = os.path.join(out_dir, "_tmp")
    os.makedirs(tmp, exist_ok=True)
    ids = sorted(o["species_id"] for o in bpy.data.objects if o.name.endswith(".Low"))
    all_params = {}

    for sid in ids:
        src = next(o for o in bpy.data.objects if o.name == f"Shoals.Source.{sid}.Low")
        params = species_params(src)
        all_params[sid] = params

        for variant in ("photo", "pixel"):
            os.makedirs(os.path.join(out_dir, variant), exist_ok=True)
            obj = src.copy()
            obj.data = src.data.copy()
            obj.name = f"fish_{sid}"
            mat = src.material_slots[0].material.copy()
            obj.material_slots[0].material = mat
            scene.collection.objects.link(obj)
            mesh = obj.data

            # fin pivots converted to glTF axes (x, z, -y) so the shader needs no axis juggling
            piv = attr(mesh, "shoal_pivot")
            conv = np.stack([piv[:, 0], piv[:, 2], -piv[:, 1]], 1).astype(np.float32)
            a = mesh.attributes.new("_PIVOT", "FLOAT_VECTOR", "POINT")
            a.data.foreach_set("vector", conv.reshape(-1))
            for att in list(mesh.attributes):  # keep only what the web needs
                if att.name.startswith("shoal_") or att.name == "_PIV":
                    mesh.attributes.remove(att)
            for key in list(obj.keys()):
                del obj[key]

            tex_node = next(n for n in mat.node_tree.nodes if n.bl_idname == "ShaderNodeTexImage")
            if variant == "pixel":
                path = pixelate_atlas(tex_node.image, tmp, sid)
                img = bpy.data.images.load(path)
                img.pack()
                tex_node.image = img
                tex_node.interpolation = "Closest"
                fmt = "AUTO"
            else:
                fmt = "WEBP"

            for o in bpy.context.selected_objects:
                o.select_set(False)
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            dst = os.path.join(out_dir, variant, sid + ".glb")
            bpy.ops.export_scene.gltf(
                filepath=dst, export_format="GLB", use_selection=True, export_yup=True,
                export_attributes=True, export_image_format=fmt, export_animations=False,
                export_cameras=False, export_lights=False, export_extras=False,
                export_apply=False, export_normals=True)

            # patch: alpha cutout, double sided, node extras with the swim parameters
            gltf, binary = read_glb(dst)
            for m in gltf["materials"]:
                m["alphaMode"] = "MASK"
                m["alphaCutoff"] = 0.5
                m["doubleSided"] = True
                m["pbrMetallicRoughness"]["metallicFactor"] = 0.0
                m["pbrMetallicRoughness"].setdefault("roughnessFactor", 0.6)
            mesh_node = next(n for n in gltf["nodes"] if "mesh" in n)
            mesh_node["extras"] = {"fish": params}
            write_glb(dst, gltf, binary)

            bpy.data.objects.remove(obj, do_unlink=True)
            print(f"{variant:5s} {sid:12s} {os.path.getsize(dst) / 1024:7.1f} KB")

    with open(os.path.join(out_dir, "species.json"), "w") as f:
        json.dump(all_params, f, indent=2)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
