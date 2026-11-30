#!/usr/bin/env python3
"""
Optimize anime_stylized_room_free.glb -> assets/room/anime-room.glb
for GitHub Pages (<= 8 MB) and mobile WebGL (<= 96 MiB decoded texture VRAM).

Streams images one at a time directly from disk to keep peak RAM < 80 MiB.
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

PRIMARY_BASE_MATERIALS = {"Room", "Paints", "Small-probs", "Closet-1", "Music-player"}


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


def prune_empty_nodes(gltf: dict) -> None:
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

    index_map = {}
    new_nodes = []
    for i, n in enumerate(nodes):
        if i in to_drop:
            continue
        index_map[i] = len(new_nodes)
        new_nodes.append(n)

    for n in new_nodes:
        if "name" in n:
            n["name"] = sanitize_name(n["name"])
        if "children" in n:
            rem = [index_map[c] for c in n["children"] if c not in to_drop]
            if rem:
                n["children"] = rem
            else:
                del n["children"]

    for sc in gltf.get("scenes", []):
        if "nodes" in sc:
            sc["nodes"] = [index_map[r] for r in sc["nodes"] if r not in to_drop]

    gltf["nodes"] = new_nodes


def optimize_glb(src_path: str, dst_path: str, max_bytes: int = 8_000_000) -> dict:
    with open(src_path, "rb") as f:
        src_gltf, bin_start, _blen = open_glb_header(f)
        bvs = src_gltf["bufferViews"]
        textures = src_gltf.get("textures", [])
        images = src_gltf.get("images", [])

        # Stream each 4K PNG once: detect flat maps and keep at most 1024px RGB in memory (~3 MB each)
        const_info = {}
        resized_1024 = {}
        for ii, img in enumerate(images):
            bv = bvs[img["bufferView"]]
            f.seek(bin_start + bv.get("byteOffset", 0))
            raw = f.read(bv["byteLength"])
            with Image.open(io.BytesIO(raw)) as im_raw:
                im_rgb = im_raw.convert("RGB")
            del raw
            is_flat, mean_rgb = is_near_constant(im_rgb)
            const_info[ii] = (is_flat, mean_rgb)
            if not is_flat:
                if im_rgb.size[0] > 1024 or im_rgb.size[1] > 1024:
                    resized_1024[ii] = im_rgb.resize((1024, 1024), Image.Resampling.LANCZOS)
                else:
                    resized_1024[ii] = im_rgb.copy()
            im_rgb.close()

        # Repack geometry once (reused across quality ladder)
        base_gltf = json.loads(json.dumps(src_gltf))
        materials = base_gltf.get("materials", [])
        meshes = base_gltf.get("meshes", [])
        accessors = base_gltf.get("accessors", [])

        img_slot = {}
        img_mats = collections.defaultdict(set)
        for mat in materials:
            mname = mat.get("name", "")
            pbr = mat.get("pbrMetallicRoughness", {})

            if mname == "Glass-windows":
                pbr.pop("metallicRoughnessTexture", None)
                pbr["baseColorFactor"] = [0.82, 0.91, 1.0, 0.22]
                pbr["roughnessFactor"] = 0.08
                pbr["metallicFactor"] = 0.05
                mat["alphaMode"] = "BLEND"
                mat["pbrMetallicRoughness"] = pbr
                continue

            if "metallicRoughnessTexture" in pbr:
                ti = pbr["metallicRoughnessTexture"]["index"]
                ii = textures[ti]["source"]
                is_flat, mean_rgb = const_info[ii]
                if is_flat:
                    r_fac = pbr.get("roughnessFactor", 1.0) * (mean_rgb[1] / 255.0)
                    m_fac = pbr.get("metallicFactor", 1.0) * (mean_rgb[2] / 255.0)
                    pbr["roughnessFactor"] = round(max(0.0, min(1.0, r_fac)), 4)
                    pbr["metallicFactor"] = round(max(0.0, min(1.0, m_fac)), 4)
                    del pbr["metallicRoughnessTexture"]
                else:
                    img_slot[ii] = "mr"
                    img_mats[ii].add(mname)

            if "normalTexture" in mat:
                ti = mat["normalTexture"]["index"]
                ii = textures[ti]["source"]
                is_flat, _ = const_info[ii]
                if is_flat:
                    del mat["normalTexture"]
                else:
                    img_slot[ii] = "normal"
                    img_mats[ii].add(mname)

            if "baseColorTexture" in pbr:
                ti = pbr["baseColorTexture"]["index"]
                ii = textures[ti]["source"]
                img_slot[ii] = "base"
                img_mats[ii].add(mname)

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

        prune_empty_nodes(base_gltf)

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

    # Collect active texture indices
    used_tex_indices = set()
    for mat in base_gltf.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        for slot in ("baseColorTexture", "metallicRoughnessTexture"):
            if slot in pbr:
                used_tex_indices.add(pbr[slot]["index"])
        for slot in ("normalTexture", "occlusionTexture", "emissiveTexture"):
            if slot in mat:
                used_tex_indices.add(mat[slot]["index"])

    profiles = [
        (1024, 1024, 512, 82),
        (1024, 768, 512, 80),
        (1024, 512, 512, 78),
        (768, 512, 512, 76),
    ]
    chosen = None
    for p_base, s_base, aux_px, base_q in profiles:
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
                px = p_base if (mats & PRIMARY_BASE_MATERIALS) else s_base
                jpg = encode_jpeg(resized_1024[old_ii], px, quality=base_q, subsampling=2)
            elif slot == "normal":
                px = aux_px
                jpg = encode_jpeg(resized_1024[old_ii], px, quality=84, subsampling=0)
            else:
                px = aux_px
                jpg = encode_jpeg(resized_1024[old_ii], px, quality=78, subsampling=2)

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
            "profile": (p_base, s_base, aux_px, base_q),
            "bytes": total_len,
            "images": len(new_images),
            "vram_bytes": total_vram,
        }
        if total_len <= max_bytes and total_vram <= 96 * 1024 * 1024:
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
