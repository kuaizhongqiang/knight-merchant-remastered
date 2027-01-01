#!/usr/bin/env python3
"""Issue #203 / M8-02-0-B: original Blender shader + texture style exploration.

Run with Blender 5.3.1:
  blender --factory-startup --background --python-exit-code 1 \
    --python assets/source/reference/style-exploration/generate-style-exploration.py
Textures are deterministic originals produced by generate-style-textures.mjs (called
automatically if missing). Use isolated BLENDER_USER_*/TMP when running concurrently.
"""
from __future__ import annotations
import json, os, subprocess, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402


def ensure_textures():
    missing = [
        name
        for name in ("paper", "wood", "plaster", "roof_tiles", "thatch", "stone", "grass", "soil", "water", "metal", "gold", "cloth", "ink_hatch")
        if not os.path.exists(os.path.join(HERE, "textures", f"{name}.png"))
    ]
    if missing:
        subprocess.run(["node", os.path.join(HERE, "generate-style-textures.mjs")], check=True)


def frame_scene_target(scene):
    bpy.context.view_layer.update()
    min_r = min_u = float("inf")
    max_r = max_u = float("-inf")
    for coll in scene.collections.values():
        for obj in coll.objects:
            if obj.type != "MESH":
                continue
            for corner in obj.bound_box:
                p = obj.matrix_world @ Vector(corner)
                r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
                min_r, max_r = min(min_r, r), max(max_r, r)
                min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    return target, (max_r - min_r), (max_u - min_u)


def render_swatches(scene, variant):
    coll = "Swatches"
    sw, sh = 1600, 900
    ppu = 125.0
    cam = scene.sheet_camera(coll, f"Cam_Swatches_{variant}", sw, sh, ppu)
    scene.sheet_text(coll, f"SwatchesTitle_{variant}", f"KMR M8-02-0-B STYLE {variant} - MATERIAL / TEXTURE / PALETTE SWATCHES (original procedural textures + shader nodes)", sw / 2, 38, sw, sh, ppu, 17)
    scene.sheet_text(coll, f"SwatchesLegend_{variant}", "ART_DIRECTION palette: #E8D5A8 parchment | #2B241B ink | #6F7A42 olive | #C9A24B wheat | #9A5B3A terracotta | #5B6B73 slate | #EDE4D0 linen", sw / 2, 66, sw, sh, ppu, 12.5)
    items = [
        ("grass", "grass"), ("soil", "soil"), ("water", "water"), ("stone", "stone"),
        ("plaster", "plaster"), ("timber", "timber"), ("roof", "roof"), ("thatch", "thatch"),
        ("linen", "linen"), ("cloth_yellow", "cloth"), ("metal", "metal"), ("gold", "gold"),
        ("gold_ore", "gold ore"), ("coal", "coal"), ("wheat", "wheat"), ("cloth_blue", "team cloth"),
    ]
    cols = 4
    x0, y0, step_x, step_y = 190, 190, 400, 190
    for i, (kind, label) in enumerate(items):
        col, row = i % cols, i // cols
        u = x0 + col * step_x
        v = y0 + row * step_y
        pos = rc.sheet_pixel_to_world(u, v, sw, sh, ppu) - rc.CAM_DIR * 0.4
        mat = scene.mat(kind, variant)
        scene.sphere(f"SwatchBall_{variant}_{i}", coll, pos, 0.52, mat, segments=20, rings=10)
        scene.sheet_text(coll, f"SwatchLabel_{variant}_{i}", label, u, v + 76, sw, sh, ppu, 15, "#F4F1E8")
    return cam


def build_and_render(variant):
    scene = rc.RefScene(HERE, style=variant)
    if variant == "B":
        # Softer watercolor / illuminated direction: no heavy outline, brighter warm ambient.
        amb = scene.world.node_tree.nodes["Ambient_Cool"]
        amb.inputs["Color"].default_value = (*rc.srgb_to_linear("#8A8E96"), 1.0)
        amb.inputs["Strength"].default_value = 0.88
        scene.sun.data.energy = 2.9
    else:
        scene.enable_ink_freestyle(thickness=1.4, color_hex="#241B12")
    rc.make_style_scene_objects(scene, "StyleScene", variant)
    scene.collection("StyleScene")
    bpy.context.view_layer.update()
    target, width_w, height_w = frame_scene_target(scene)
    # 1280 px wide at 1x => ppu 1x; choose ortho scale to fit scene with margins.
    ortho = max(14.2, width_w * 1.14, height_w * 1.14 * 16.0 / 9.0)
    # Target computed from screen bbox; push view slightly up for building height.
    cam = scene.iso_camera(f"Camera_Style_{variant}", target, ortho)
    scene.scene.camera = cam
    scene.render_scales(cam, f"style-{variant}", samples=20)
    sw_cam = render_swatches(scene, variant)
    scene.collections["StyleScene"].hide_render = True
    scene.render(sw_cam, 1600, 900, f"style-swatches-{variant}.png", samples=18)
    scene.collections["StyleScene"].hide_render = False
    scene.collections["Swatches"].hide_render = True
    scene.collection("Cameras_Lights")
    if variant == "A":
        # Grayscale/ink line-study render: swap visible meshes to paper-white diffuse.
        scene.collections["Swatches"].hide_render = True
        saved = []
        paper = scene.flat("#F1E8D4", emission=0.0, name="linepaper")
        # render with materials replaced only for the main style collection
        for obj in list(scene.collections["StyleScene"].objects):
            if obj.type != "MESH":
                continue
            for idx in range(len(obj.material_slots)):
                saved.append((obj, idx, obj.material_slots[idx].material))
                obj.material_slots[idx].material = paper
        backdrop = scene.world.node_tree.nodes["Backdrop_Dark"]
        backdrop.inputs["Color"].default_value = (*rc.srgb_to_linear("#E9DEC8"), 1.0)
        scene.render(cam, 1280, 720, "style-lineart-A.png", samples=16)
        for obj, idx, mat in saved:
            obj.material_slots[idx].material = mat
        backdrop.inputs["Color"].default_value = (*rc.srgb_to_linear("#1F2428"), 1.0)
    scene.scene.camera = cam
    scene.save_blend(
        os.path.join(HERE, "style-exploration.blend") if variant == "A" else os.path.join(HERE, "style-exploration-B.blend"),
        extra_text={
            "README_" + variant: "\n".join([
                f"M8-02-0-B (#203) style exploration variant {variant}",
                f"Blender {rc.BLENDER_VERSION_TESTED}; textures generated by generate-style-textures.mjs",
                "Original procedural textures (13 PNG) + edited shader node trees (Image Texture + Noise + ColorRamp + MixRGB + Bump + Principled).",
                "Rebuild: node assets/source/reference/style-exploration/generate-style-textures.mjs",
                "         blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/style-exploration/generate-style-exploration.py",
            ]),
        },
    )
    # Gather node evidence for measurements json
    mats = sorted(m.name for m in bpy.data.materials if m.use_nodes and m.name.startswith(("grass", "soil", "water", "plaster", "timber", "roof", "thatch", "stone", "linen", "metal")))
    return {
        "variant": variant,
        "materials_with_nodes": len(mats),
        "material_names": mats[:20],
        "textures": sorted(f for f in os.listdir(os.path.join(HERE, "textures")) if f.endswith(".png")),
        "images_loaded": len(bpy.data.images),
        "node_counts": {m.name: len(m.node_tree.nodes) for m in bpy.data.materials if m.use_nodes and m.name.startswith(("grass", "plaster", "roof", "water"))},
    }


def main():
    ensure_textures()
    results = [build_and_render("A"), build_and_render("B")]
    with open(os.path.join(HERE, "style-exploration-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump({"issue": 203, "blender": rc.BLENDER_VERSION_TESTED, "variants": results}, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[style] done:", json.dumps(results, ensure_ascii=False))


if __name__ == "__main__":
    main()
