#!/usr/bin/env python3
"""
Optimize anime_stylized_room_free.glb -> assets/room/anime-room.glb
for GitHub Pages and mobile/desktop WebGL:
- Removes off-stage floating Chair geometry/nodes outside the tatami floor cutaway
- Keeps Room & Paints baseColor at crisp 2048px, all other baseColor at 1024px (4:4:4 JPEG)
- Keeps normals & metallicRoughness at 512px (4:4:4 normals)
- Folds constant/near-constant maps into scalar material factors
- Strips unused TEXCOORD_1 / TEXCOORD_2 vertex attributes
- Sanitizes non-ASCII node/mesh names and prunes empty Blender leaves
- Patches Glass-windows to alphaMode: BLEND while preserving CC-BY-4.0 attribution

Streams images one at a time directly from disk to keep peak RAM < 120 MiB.
"""

import collections
import hashlib
import io
import json
import os
import re
import struct
import sys
from PIL import Image

COMP_SIZES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
TYPE_COUNTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}

HERO_BASE_MATERIALS = {"Room", "Paints"}
DROP_MATERIALS = {"Chair"}


def pad4(data: bytearray, pad_byte: bytes = b"\x00") -> None:
    rem = len(data) % 4
    if rem:
        data.extend(pad_byte * (4 - rem))


def sanitize_name(name: str) -> str:
    if not name:
        return name
    fixed = re.sub(r"B[^\x00-\x7f]+zierCurve", "BezierCurve", name)
    return fixed.encode("ascii", "ignore").decode("ascii")


def open_glb_header(f):
    magic, version, _length = struct.unpack("<4sII", f.read(12))
    if magic != b"glTF" or version != 2:
        raise ValueError("Not a valid glTF 2.0 GLB")
    jlen, jtype = struct.unpack("<I4s", f.read(8))
    if jtype != b"JSON":
        raise ValueError("Missing JSON chunk")
    gltf = json.loads(f.read(jlen).decode("utf-8"))
    blen, btype = struct.unpack("<I4s", f.read(8))
    if btype != b"BIN\x00":
        raise ValueError("Missing BIN chunk")
    bin_start = f.tell()
    return gltf, bin_start, blen


def write_glb(path: str, gltf: dict, bin_buf: bytearray) -> int:
    pad4(bin_buf, b"\x00")
    gltf["buffers"] = [{"byteLength": len(bin_buf)}]
    json_bytes = bytearray(json.dumps(gltf, separators=(",", ":"), ensure_ascii=True).encode("utf-8"))
    pad4(json_bytes, b" ")
    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_buf)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total_len))
        f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
        f.write(json_bytes)
        f.write(struct.pack("<I4s", len(bin_buf), b"BIN\x00"))
        f.write(bin_buf)
    return total_len


def is_near_constant(im_rgb: Image.Image, threshold: int = 3):
    extrema = im_rgb.getextrema()
    if all((hi - lo) <= threshold for lo, hi in extrema):
        tiny = im_rgb.resize((16, 16), Image.Resampling.BILINEAR)
        px = list(tiny.getdata())
        n = len(px)
        mean = tuple(sum(p[c] for p in px) / n for c in range(3))
        return True, mean
    return False, None


def encode_jpeg(im_rgb: Image.Image, size: int, quality: int, subsampling: int) -> bytes:
    if im_rgb.size[0] > size or im_rgb.size[1] > size:
        im_out = im_rgb.resize((size, size), Image.Resampling.LANCZOS)
    else:
        im_out = im_rgb
    buf = io.BytesIO()
    im_out.save(buf, format="JPEG", quality=quality, optimize=True, subsampling=subsampling)
    return buf.getvalue()


def prune_nodes_and_meshes(gltf: dict, drop_mesh_indices: set) -> None:
    nodes = gltf.get("nodes", [])
    drop_roots = {"Area.001", "Hops_Cam_Empty"}
    to_drop = set()

    def mark_subtree(idx: int):
        to_drop.add(idx)
        for c in nodes[idx].get("children", []):
            mark_subtree(c)

    for i, n in enumerate(nodes):
        if n.get("name") in drop_roots:
            mark_subtree(i)
        if "mesh" in n and n["mesh"] in drop_mesh_indices:
            to_drop.add(i)

    changed = True
    while changed:
        changed = False
        for i, n in enumerate(nodes):
            if i in to_drop:
                continue
            rem_children = [c for c in n.get("children", []) if c not in to_drop]
            if not rem_children and "mesh" not in n and "camera" not in n and "skin" not in n:
                to_drop.add(i)
                changed = True

    # Remap surviving meshes
    old_meshes = gltf.get("meshes", [])
    mesh_remap = {}
    new_meshes = []
    for mi, m in enumerate(old_meshes):
        if mi in drop_mesh_indices:
            continue
        mesh_remap[mi] = len(new_meshes)
        new_meshes.append(m)
    gltf["meshes"] = new_meshes

    # Remap surviving nodes
    node_remap = {}
    new_nodes = []
    for i, n in enumerate(nodes):
        if i in to_drop:
            continue
        node_remap[i] = len(new_nodes)
        new_nodes.append(n)

    for n in new_nodes:
        if "name" in n:
            n["name"] = sanitize_name(n["name"])
        if "mesh" in n:
            n["mesh"] = mesh_remap[n["mesh"]]
        if "children" in n:
            rem = [node_remap[c] for c in n["children"] if c not in to_drop]
            if rem:
                n["children"] = rem
            else:
                del n["children"]

    for sc in gltf.get("scenes", []):
        if "nodes" in sc:
            sc["nodes"] = [node_remap[r] for r in sc["nodes"] if r not in to_drop]

    gltf["nodes"] = new_nodes


def optimize_glb(src_path: str, dst_path: str, max_bytes: int = 9_500_000) -> dict:
    with open(src_path, "rb") as f:
        src_gltf, bin_start, _blen = open_glb_header(f)
        bvs = src_gltf["bufferViews"]
        textures = src_gltf.get("textures", [])
        images = src_gltf.get("images", [])

        base_gltf = json.loads(json.dumps(src_gltf))
        materials = base_gltf.get("materials", [])
        meshes = base_gltf.get("meshes", [])
        accessors = base_gltf.get("accessors", [])

        # Identify off-stage Chair meshes to drop
        drop_mat_indices = {i for i, m in enumerate(materials) if m.get("name") in DROP_MATERIALS}
        drop_mesh_indices = set()
        for mi, m in enumerate(meshes):
            prims = m.get("primitives", [])
            if prims and all(p.get("material") in drop_mat_indices for p in prims):
                drop_mesh_indices.add(mi)

        prune_nodes_and_meshes(base_gltf, drop_mesh_indices)
        meshes = base_gltf["meshes"]

        # Remap surviving materials (drop Chair material)
        mat_remap = {}
        new_materials = []
        for mi, mat in enumerate(materials):
            if mi in drop_mat_indices:
                continue
            mat_remap[mi] = len(new_materials)
            new_materials.append(mat)
        base_gltf["materials"] = new_materials
        materials = new_materials

        for m in meshes:
            for p in m.get("primitives", []):
                if "material" in p:
                    p["material"] = mat_remap[p["material"]]

        # Collect only image indices referenced by surviving materials
        img_slot = {}
        img_mats = collections.defaultdict(set)
        active_img_indices = set()
        for mat in materials:
            mname = mat.get("name", "")
            if mname == "Glass-windows":
                continue
            pbr = mat.get("pbrMetallicRoughness", {})
            if "baseColorTexture" in pbr:
                ii = textures[pbr["baseColorTexture"]["index"]]["source"]
                active_img_indices.add(ii)
                img_slot[ii] = "base"
                img_mats[ii].add(mname)
            if "metallicRoughnessTexture" in pbr:
                ii = textures[pbr["metallicRoughnessTexture"]["index"]]["source"]
                active_img_indices.add(ii)
                img_slot.setdefault(ii, "mr")
                img_mats[ii].add(mname)
            if "normalTexture" in mat:
                ii = textures[mat["normalTexture"]["index"]]["source"]
                active_img_indices.add(ii)
                img_slot.setdefault(ii, "normal")
                img_mats[ii].add(mname)

        # Stream each needed 4K PNG once -> keep max 2048px for hero baseColor, 1024px for others
        const_info = {}
        resized_imgs = {}
        for ii in sorted(active_img_indices):
            bv = bvs[images[ii]["bufferView"]]
            f.seek(bin_start + bv.get("byteOffset", 0))
            raw = f.read(bv["byteLength"])
            with Image.open(io.BytesIO(raw)) as im_raw:
                im_rgb = im_raw.convert("RGB")
            del raw
            is_flat, mean_rgb = is_near_constant(im_rgb)
            const_info[ii] = (is_flat, mean_rgb)
            if not is_flat:
                cap = 2048 if (img_slot.get(ii) == "base" and (img_mats[ii] & HERO_BASE_MATERIALS)) else 1024
                if im_rgb.size[0] > cap or im_rgb.size[1] > cap:
                    resized_imgs[ii] = im_rgb.resize((cap, cap), Image.Resampling.LANCZOS)
                else:
                    resized_imgs[ii] = im_rgb.copy()
            im_rgb.close()

        # Fold constant maps & patch Glass-windows
        for mat in materials:
            mname = mat.get("name", "")
            pbr = mat.get("pbrMetallicRoughness", {})

            if mname == "Glass-windows":
                pbr.pop("metallicRoughnessTexture", None)
                pbr["baseColorFactor"] = [0.82, 0.91, 1.0, 0.16]
                pbr["roughnessFactor"] = 0.08
                pbr["metallicFactor"] = 0.05
                mat["alphaMode"] = "BLEND"
                mat["pbrMetallicRoughness"] = pbr
                continue

            if "metallicRoughnessTexture" in pbr:
                ii = textures[pbr["metallicRoughnessTexture"]["index"]]["source"]
                is_flat, mean_rgb = const_info.get(ii, (False, None))
                if is_flat:
                    r_fac = pbr.get("roughnessFactor", 1.0) * (mean_rgb[1] / 255.0)
                    m_fac = pbr.get("metallicFactor", 1.0) * (mean_rgb[2] / 255.0)
                    pbr["roughnessFactor"] = round(max(0.0, min(1.0, r_fac)), 4)
                    pbr["metallicFactor"] = round(max(0.0, min(1.0, m_fac)), 4)
                    del pbr["metallicRoughnessTexture"]

            if "normalTexture" in mat:
                ii = textures[mat["normalTexture"]["index"]]["source"]
                is_flat, _ = const_info.get(ii, (False, None))
                if is_flat:
                    del mat["normalTexture"]

        # Strip TEXCOORD_1 & TEXCOORD_2 and repack geometry tightly
        used_accessors = set()
        for m in meshes:
            if "name" in m:
                m["name"] = sanitize_name(m["name"])
            for p in m.get("primitives", []):
                attrs = p.get("attributes", {})
                attrs.pop("TEXCOORD_1", None)
                attrs.pop("TEXCOORD_2", None)
                for acc_i in attrs.values():
                    used_accessors.add(acc_i)
                if "indices" in p:
                    used_accessors.add(p["indices"])

        geom_bin = bytearray()
        geom_bvs = []
        new_accessors = []
        acc_remap = {}

        by_bv = collections.defaultdict(list)
        for old_ai in sorted(used_accessors):
            by_bv[accessors[old_ai]["bufferView"]].append(old_ai)

        for old_bvi, acc_indices in sorted(by_bv.items()):
            old_bv = bvs[old_bvi]
            old_bv_off = old_bv.get("byteOffset", 0)
            old_stride = old_bv.get("byteStride")
            target = old_bv.get("target")

            pad4(geom_bin)
            bv_start = len(geom_bin)
            for old_ai in acc_indices:
                a = dict(accessors[old_ai])
                comp_sz = COMP_SIZES[a["componentType"]]
                elem_sz = comp_sz * TYPE_COUNTS[a["type"]]
                stride = old_stride or elem_sz
                slice_len = a["count"] * stride
                old_a_off = a.get("byteOffset", 0)

                pad4(geom_bin)
                rel_off = len(geom_bin) - bv_start
                f.seek(bin_start + old_bv_off + old_a_off)
                geom_bin.extend(f.read(slice_len))

                a["bufferView"] = len(geom_bvs)
                if rel_off > 0:
                    a["byteOffset"] = rel_off
                else:
                    a.pop("byteOffset", None)
                acc_remap[old_ai] = len(new_accessors)
                new_accessors.append(a)

            nbv = {"buffer": 0, "byteOffset": bv_start, "byteLength": len(geom_bin) - bv_start}
            if old_stride is not None:
                nbv["byteStride"] = old_stride
            if target is not None:
                nbv["target"] = target
            geom_bvs.append(nbv)

        for m in meshes:
            for p in m.get("primitives", []):
                for k, old_ai in list(p["attributes"].items()):
                    p["attributes"][k] = acc_remap[old_ai]
                if "indices" in p:
                    p["indices"] = acc_remap[p["indices"]]

        base_gltf["accessors"] = new_accessors

    used_tex_indices = set()
    for mat in base_gltf.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        for slot in ("baseColorTexture", "metallicRoughnessTexture"):
            if slot in pbr:
                used_tex_indices.add(pbr[slot]["index"])
        for slot in ("normalTexture", "occlusionTexture", "emissiveTexture"):
            if slot in mat:
                used_tex_indices.add(mat[slot]["index"])

    # High-fidelity quality ladder: crisp 2K Room/Paints + 1K 4:4:4 furniture maps
    profiles = [
        (2048, 1024, 512, 86),
        (1536, 1024, 512, 85),
        (1024, 1024, 512, 84),
    ]
    chosen = None
    for hero_px, std_px, aux_px, base_q in profiles:
        gltf = json.loads(json.dumps(base_gltf))
        new_bin = bytearray(geom_bin)
        new_bvs = [dict(bv) for bv in geom_bvs]
        hash_to_new_img = {}
        new_images = []
        new_textures = []
        tex_remap = {}
        total_vram = 0

        for old_ti in sorted(used_tex_indices):
            old_tex = textures[old_ti]
            old_ii = old_tex["source"]
            slot = img_slot.get(old_ii, "base")
            mats = img_mats.get(old_ii, set())

            if slot == "base":
                px = hero_px if (mats & HERO_BASE_MATERIALS) else std_px
                jpg = encode_jpeg(resized_imgs[old_ii], px, quality=base_q, subsampling=0)
            elif slot == "normal":
                px = aux_px
                jpg = encode_jpeg(resized_imgs[old_ii], px, quality=84, subsampling=0)
            else:
                px = aux_px
                jpg = encode_jpeg(resized_imgs[old_ii], px, quality=80, subsampling=2)

            h = hashlib.sha256(jpg).hexdigest()
            if h not in hash_to_new_img:
                pad4(new_bin)
                bv_off = len(new_bin)
                new_bin.extend(jpg)
                bv_idx = len(new_bvs)
                new_bvs.append({"buffer": 0, "byteOffset": bv_off, "byteLength": len(jpg)})
                img_idx = len(new_images)
                new_images.append({"bufferView": bv_idx, "mimeType": "image/jpeg"})
                hash_to_new_img[h] = img_idx
                total_vram += int(px * px * 4 * (4 / 3))

            ntex = dict(old_tex)
            ntex["source"] = hash_to_new_img[h]
            tex_remap[old_ti] = len(new_textures)
            new_textures.append(ntex)

        for mat in gltf.get("materials", []):
            pbr = mat.get("pbrMetallicRoughness", {})
            for slot in ("baseColorTexture", "metallicRoughnessTexture"):
                if slot in pbr:
                    pbr[slot]["index"] = tex_remap[pbr[slot]["index"]]
            for slot in ("normalTexture", "occlusionTexture", "emissiveTexture"):
                if slot in mat:
                    mat[slot]["index"] = tex_remap[mat[slot]["index"]]

        gltf["bufferViews"] = new_bvs
        gltf["images"] = new_images
        gltf["textures"] = new_textures

        total_len = write_glb(dst_path, gltf, new_bin)
        chosen = {
            "profile": (hero_px, std_px, aux_px, base_q),
            "bytes": total_len,
            "images": len(new_images),
            "vram_bytes": total_vram,
        }
        if total_len <= max_bytes and total_vram <= 112 * 1024 * 1024:
            break

    return chosen


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else "anime_stylized_room_free.glb"
    dst = sys.argv[2] if len(sys.argv) > 2 else "assets/room/anime-room.glb"
    info = optimize_glb(src, dst)
    print(
        f"Optimized {src} -> {dst}: "
        f"{info['bytes']/(1024*1024):.2f} MiB ({info['bytes']:,} bytes), "
        f"{info['images']} JPEG images, "
        f"VRAM ~{info['vram_bytes']/(1024*1024):.2f} MiB, "
        f"profile={info['profile']}"
    )
