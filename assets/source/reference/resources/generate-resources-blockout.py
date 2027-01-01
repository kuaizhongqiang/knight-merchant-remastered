#!/usr/bin/env python3
"""Issue #206 / M8-02-0-E: 8 resource nodes x 3 states (minerals emphasized)."""
from __future__ import annotations
import json, math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402

RESOURCES = [
    ("wood", "WOOD (tree)", "base:wood", "organic"),
    ("wheat", "WHEAT (field)", "base:wheat", "organic"),
    ("stone", "STONE (deposit)", "base:stone", "mineral"),
    ("gold_ore", "GOLD ORE (vein)", "base:gold_ore", "mineral"),
    ("iron_ore", "IRON ORE (vein)", "base:iron_ore", "mineral"),
    ("coal", "COAL (seam)", "base:coal", "mineral"),
    ("grapes", "GRAPES (vines)", "base:grapes", "organic"),
    ("fish", "FISH (fishery)", "base:fish", "organic"),
]
STATES = [("full", "FULL"), ("growing", "GROWING"), ("depleted", "DEPLETED")]


def mineral_cluster(scene, coll, prefix, base, kind, state, variant="A"):
    if state == "depleted":
        rc.build_rock_pile(scene, coll, prefix, base, 0.8, variant, ore=True, kind=kind, depleted=True)
        # dark pit/soil patch
        scene.cylinder(prefix + "_Pit", coll, base + Vector((0, 0, 0.012)), 0.32, 0.025, scene.mat("soil", variant), vertices=12)
        return 0.18
    if state == "growing":
        rc.build_rock_pile(scene, coll, prefix, base, 0.62, variant, ore=True, kind=kind)
        return 0.42
    rc.build_rock_pile(scene, coll, prefix, base, 1.0, variant, ore=True, kind=kind)
    # add extra distinct chunks per mineral
    mat = scene.mat({"stone": "stone", "gold_ore": "gold_ore", "iron_ore": "iron_ore", "coal": "coal"}[kind], variant)
    for i, (dx, dy, dz, r) in enumerate([(-0.25, 0.18, 0.18, 0.2), (0.27, 0.15, 0.15, 0.17), (0.08, -0.25, 0.14, 0.16)]):
        scene.sphere(f"{prefix}_Chunk_{i}", coll, base + Vector((dx, dy, dz)), r, mat, scale=(1.1, 0.9, 0.85), segments=9, rings=5)
    if kind == "gold_ore":
        for i in range(4):
            scene.sphere(f"{prefix}_Nugget_{i}", coll, base + Vector((math.cos(i*1.7)*0.25, math.sin(i*1.3)*0.22, 0.35 + (i % 2) * 0.12)), 0.065, scene.mat("gold", variant), segments=8, rings=4)
    elif kind == "iron_ore":
        for i in range(4):
            scene.box(f"{prefix}_Band_{i}", coll, base + Vector((math.cos(i*1.6)*0.22, math.sin(i*1.1)*0.18, 0.3 + (i % 2) * 0.1)), (0.2, 0.08, 0.06), scene.mat("iron", variant), rotation=(0.3 * i, 0.4, i))
    elif kind == "coal":
        for i in range(3):
            scene.box(f"{prefix}_Lump_{i}", coll, base + Vector((math.cos(i*2.1)*0.23, math.sin(i*1.9)*0.2, 0.22 + i * 0.05)), (0.17, 0.15, 0.14), scene.mat("coal", variant), rotation=(0.3 * i, 0.2, 0.5 * i))
        # subtle metallic highlight on coal
        scene.sphere(prefix + "_Glint", coll, base + Vector((0.02, 0.06, 0.45)), 0.06, scene.mat("metal", variant), scale=(1, 0.8, 0.5), segments=7, rings=4)
    return 0.7


def organic_node(scene, coll, prefix, base, kind, state, variant="A"):
    straw = scene.mat("straw", variant); leaf = scene.mat("leaf", variant); leaf_d = scene.mat("leaf_dark", variant)
    if kind == "wood":
        if state == "full":
            rc.build_tree(scene, coll, prefix, base, 1.45, variant)
        elif state == "growing":
            scene.cylinder(prefix + "_Trunk", coll, base + Vector((0, 0, 0.3)), 0.045, 0.6, scene.mat("trunk", variant), vertices=7)
            scene.sphere(prefix + "_Crown", coll, base + Vector((0, 0, 0.65)), 0.3, leaf, scale=(1, 1, 0.8), segments=9, rings=5)
        else:
            scene.cylinder(prefix + "_Stump", coll, base + Vector((0, 0, 0.12)), 0.14, 0.24, scene.mat("trunk", variant), vertices=9, radius_top=0.11)
            scene.cylinder(prefix + "_Cut", coll, base + Vector((0, 0, 0.245)), 0.09, 0.01, scene.mat("wood_light", variant), vertices=9)
            for i in range(3):
                scene.box(f"{prefix}_Branch_{i}", coll, base + Vector((0.18 + i * 0.12, 0.04 * (i - 1), 0.05)), (0.34, 0.05, 0.05), scene.mat("trunk", variant), rotation=(0.1*i, 0.2, i * 0.6))
    elif kind == "wheat":
        soil = scene.mat("soil", variant); wheat = scene.mat("wheat", variant)
        scene.mesh_object(prefix + "_Plot", coll, [base + Vector((-0.42, -0.42, 0.02)), base + Vector((0.42, -0.42, 0.02)), base + Vector((0.42, 0.42, 0.02)), base + Vector((-0.42, 0.42, 0.02))], [(0, 1, 2, 3)], [soil])
        if state == "depleted":
            for i in range(9):
                scene.cylinder(f"{prefix}_Stubble_{i}", coll, base + Vector((-0.28 + (i % 3) * 0.28, 0.25 - (i // 3) * 0.25, 0.06)), 0.022, 0.1, scene.mat("soil", variant), vertices=4)
        else:
            h = 0.48 if state == "full" else 0.24
            count = 16 if state == "full" else 9
            for i in range(count):
                px = -0.3 + (i % 4) * 0.2; py = 0.3 - (i // 4) * 0.2
                scene.cylinder(f"{prefix}_Stalk_{i}", coll, base + Vector((px, py, h / 2 + 0.02)), 0.025, h, wheat if state == "full" else leaf, vertices=5, radius_top=0.004)
    elif kind == "grapes":
        wood = scene.mat("wood_light", variant); grape = scene.mat("grapes", variant)
        for i, (px, py) in enumerate([(-0.32, 0.18), (0.0, 0.25), (0.32, 0.18)]):
            if state != "depleted":
                scene.cylinder(f"{prefix}_Post_{i}", coll, base + Vector((px, py, 0.32)), 0.035, 0.64, wood, vertices=6)
                scene.box(f"{prefix}_Trellis_{i}", coll, base + Vector((px, py, 0.58)), (0.08, 0.56, 0.05), wood)
                leaves = 4 if state == "full" else 2
                for j in range(leaves):
                    scene.sphere(f"{prefix}_Leaf_{i}_{j}", coll, base + Vector((px + 0.05 * (j - 1), py - 0.16 + j * 0.1, 0.48 + (j % 2) * 0.12)), 0.16, leaf_d if j % 2 else leaf, scale=(1.0, 0.9, 0.8), segments=8, rings=4)
                if state == "full":
                    for j in range(2):
                        scene.sphere(f"{prefix}_Grape_{i}_{j}", coll, base + Vector((px + (j - 0.5) * 0.14, py - 0.06 + j * 0.14, 0.36)), 0.055, grape, segments=7, rings=4)
            else:
                scene.cylinder(f"{prefix}_BarePost_{i}", coll, base + Vector((px, py, 0.18)), 0.035, 0.36, wood, vertices=6)
    elif kind == "fish":
        water = scene.mat("water", variant); ink = scene.mat("water_ink", variant)
        # a one-tile water patch with visible fish cues / ripples
        scene.box(prefix + "_WaterBase", coll, base + Vector((0, 0, 0.02)), (0.9, 0.9, 0.04), water)
        n = 3 if state == "full" else 1 if state == "growing" else 0
        for i in range(n):
            px = -0.22 + i * 0.22; py = 0.15 - i * 0.16
            scene.sphere(f"{prefix}_Fish_{i}", coll, base + Vector((px, py, 0.07)), 0.11, scene.mat("fish", variant), scale=(1.6, 0.5, 0.45), rotation=(0, 0, 0.4 * i), segments=9, rings=4)
            scene.cylinder(f"{prefix}_Tail_{i}", coll, base + Vector((px + 0.15, py - 0.03, 0.07)), 0.06, 0.02, scene.mat("fish", variant), vertices=3, radius_top=0.0, rotation=(1.57, 0, 0.4))
        for i in range(2 if state != "depleted" else 1):
            scene.cylinder(f"{prefix}_Ripple_{i}", coll, base + Vector((-0.12 + i * 0.28, -0.2 + i * 0.12, 0.055)), 0.16 + i * 0.03, 0.012, ink, vertices=12)
    return 1.45 if kind == "wood" and state == "full" else 0.85


def build_node(scene, coll, prefix, kind, state, base, variant="A"):
    if kind in ("stone", "gold_ore", "iron_ore", "coal"):
        return mineral_cluster(scene, coll, prefix, base, kind, state, variant)
    return organic_node(scene, coll, prefix, base, kind, state, variant)


def sheet_diamond(scene, coll, name, foot_u, foot_v, cell_w, sheet_w, sheet_h, ppu, color_hex, depth=-1.0):
    # 1-tile diamond base in camera-facing sheet plane behind model
    tw = math.sqrt(2.0) * ppu
    th = math.sqrt(2.0) * ppu / 2.0
    pts = [(foot_u, foot_v - th / 2.0), (foot_u + tw / 2.0, foot_v), (foot_u, foot_v + th / 2.0), (foot_u - tw / 2.0, foot_v)]
    world = [rc.sheet_pixel_to_world(u, v, sheet_w, sheet_h, ppu) + rc.CAM_DIR * depth for u, v in pts]
    mat = scene.flat(color_hex, emission=0.9, name="diamond")
    return scene.mesh_object(name, coll, world, [(0, 1, 2, 3)], [mat])


def build_sheet(scene, filename, cell_w, cell_h, col_count, cols, margin_left, header_h, ppu, title, only_minerals=False, variant="A"):
    coll = "Sheet_" + filename.replace(".png", "").replace("-", "_")
    scene.collection(coll)
    rows = RESOURCES if not only_minerals else [r for r in RESOURCES if r[3] == "mineral"]
    sw = margin_left + col_count * cell_w + 30
    sh = header_h + len(rows) * cell_h + 20
    scene.sheet_camera(coll, "Cam_" + coll, sw, sh, ppu)
    scene.sheet_text(coll, "Title_" + coll, title, sw / 2, 24, sw, sh, ppu, 14, "#F4F1E8")
    for ci, (state, label) in enumerate(cols):
        u = margin_left + ci * cell_w + cell_w / 2.0
        scene.sheet_text(coll, f"Col_{coll}_{ci}", label, u, header_h - 14, sw, sh, ppu, 12, "#FFE066")
    for ri, (kind, label, cid, group) in enumerate(rows):
        top = header_h + ri * cell_h
        scene.sheet_text(coll, f"Row_{coll}_{ri}", f"{label}\n{cid}  ({group})\n1 tile / 256x256 @2x\nanchor (0.50,0.90) / harvest (0.50,0.72)", margin_left / 2.0, top + cell_h * 0.5, sw, sh, ppu, 8.5, "#F4F1E8")
        for ci, (state, _) in enumerate(cols):
            left = margin_left + ci * cell_w
            fu = left + cell_w / 2.0
            fv = top + cell_h - 34
            fw = rc.sheet_pixel_to_world(fu, fv, sw, sh, ppu)
            sheet_diamond(scene, coll, f"Dia_{coll}_{ri}_{ci}", fu, fv, cell_w, sw, sh, ppu, "#3B4D49")
            build_node(scene, coll, f"{coll}_{kind}_{state}", kind, state, fw, variant)
            scene.flat_rect(coll, f"Foot_{coll}_{ri}_{ci}", fu - 1.0, fv - 0.5, 2.0, 1.0, sw, sh, ppu, "#2DD4BF", emission=3.0, depth=6.0)
            # harvest marker: anchor y=0.9 and harvest y=0.72 of 256px canvas -> show approximate tick above foot
            scene.flat_rect(coll, f"Harvest_{coll}_{ri}_{ci}", fu - 3.0, fv - 22, 6.0, 1.2, sw, sh, ppu, "#FBBF24", emission=3.0, depth=6.0)
    cam = bpy.data.objects.get("Cam_" + coll)
    return cam, sw, sh, coll


def build_topdown(scene, variant="A"):
    coll = "Resources_Topdown"
    scene.collection(coll)
    occ = scene.flat("#4FD1FF", emission=1.3, name="resocc")
    door = scene.flat("#FBBF24", emission=1.6, name="resharvest")
    anchor_m = scene.flat("#FF5CC8", emission=1.6, name="resanchor")
    label_mat = scene.flat("#F4F1E8", emission=2.2, name="restext")
    cols = ["FULL", "GROWING", "DEPLETED"]
    for si, (state, _) in enumerate(STATES):
        oy = si * 2.4
        for ri, (kind, label, cid, group) in enumerate(RESOURCES):
            ox = ri * 2.2
            # tile square (grid) + anchor dot at (0.5,0.9) and harvest at (0.5,0.72)
            scene.mesh_object(f"TD_{kind}_{state}_tile", coll, [rc.grid_to_world(ox, oy, 0.02), rc.grid_to_world(ox + 1, oy, 0.02), rc.grid_to_world(ox + 1, oy + 1, 0.02), rc.grid_to_world(ox, oy + 1, 0.02)], [(0, 3, 2, 1)], [occ])
            scene.cylinder(f"TD_{kind}_{state}_anchor", coll, rc.grid_to_world(ox + 0.5, oy + 0.9, 0.05), 0.075, 0.02, anchor_m, vertices=10)
            scene.cylinder(f"TD_{kind}_{state}_harvest", coll, rc.grid_to_world(ox + 0.5, oy + 0.72, 0.06), 0.06, 0.02, door, vertices=10)
            curve = bpy.data.curves.new(f"TDL_{kind}_{state}", type="FONT")
            curve.body = kind
            curve.align_x = "CENTER"; curve.size = 0.22
            obj = bpy.data.objects.new(f"TDL_{kind}_{state}", curve)
            scene.collection(coll).objects.link(obj)
            curve.materials.append(label_mat)
            obj.location = rc.grid_to_world(ox + 0.5, oy + 1.35, 0.12)
        curve = bpy.data.curves.new(f"TDR_{si}", type="FONT")
        curve.body = cols[si]; curve.align_x = "LEFT"; curve.size = 0.28
        obj = bpy.data.objects.new(f"TDR_{si}", curve)
        scene.collection(coll).objects.link(obj)
        curve.materials.append(label_mat)
        obj.location = rc.grid_to_world(-1.15, oy + 0.5, 0.12)
    return coll


def build_showcase(scene, variant="A"):
    coll = "Resources_Showcase"
    scene.collection(coll)
    W, H = 13, 10
    base = scene.flat("#1B2024", emission=0.0, name="resbase")
    scene.box_grid("Res_Base", coll, -0.2, W + 0.2, -0.2, H + 0.2, -0.16, -0.04, base)
    for ty in range(H):
        for tx in range(W):
            mat = scene.mat("grass" if (tx + ty) % 2 == 0 else "grass_dark", variant)
            if tx >= 10 and ty <= 2:
                mat = scene.mat("water", variant)
            scene.box_grid(f"Res_Tile_{tx}_{ty}", coll, tx + 0.03, tx + 0.97, ty + 0.03, ty + 0.97, -0.04, 0.0, mat)
    road = scene.mat("road", variant)
    for tx in range(1, 11):
        scene.box_grid(f"Res_Road_{tx}", coll, tx + 0.03, tx + 0.97, 5.03, 5.97, 0.0, 0.028, road)
    # Place all 8 resource nodes (full states) + selected growing/depleted examples
    positions = [
        ("wood", "full", 1, 2), ("wheat", "full", 3, 2), ("grapes", "full", 5, 2), ("fish", "full", 11, 1),
        ("stone", "full", 7, 2), ("gold_ore", "full", 9, 2), ("iron_ore", "full", 2, 8), ("coal", "full", 4, 8),
        ("stone", "depleted", 6, 8), ("gold_ore", "growing", 8, 8), ("wood", "depleted", 10, 8), ("wheat", "growing", 12, 8),
    ]
    for kind, state, tx, ty in positions:
        build_node(scene, coll, f"Res_{kind}_{state}_{tx}_{ty}", kind, state, rc.tile_center(tx, ty, 0.02), variant)
    cfg = {"tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap", "pack": True}
    rc.build_character(scene, coll, "Res_Carrier", cfg, rc.grid_to_world(5.5, 5.5, 0.04), 20.0, variant)
    cfg2 = {"tunic": "slate", "trousers": "slate", "role": "miner", "hat": "helmet", "tool": "pick", "apron": "leather"}
    rc.build_character(scene, coll, "Res_Miner", cfg2, rc.grid_to_world(7.5, 5.5, 0.04), -25.0, variant)
    return W, H


def main():
    scene = rc.RefScene(HERE, style="A")
    build_showcase(scene)
    bpy.context.view_layer.update()
    min_r = min_u = float("inf"); max_r = max_u = float("-inf")
    for obj in scene.collections["Resources_Showcase"].objects:
        if obj.type != "MESH": continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    width_w, height_w = max_r - min_r, max_u - min_u
    ortho = max(14.2, width_w * 1.10, height_w * 1.10 * 16.0 / 9.0)
    cam = scene.iso_camera("Cam_Resources_Showcase", target, ortho)
    scene.save_blend("resources-blockout.blend", extra_text={"README_resources.txt": "\n".join([
        "M8-02-0-E (#206) resource nodes & minerals reference",
        f"Blender {rc.BLENDER_VERSION_TESTED}; 8 resource types x full/growing/depleted; minerals stone/gold_ore/iron_ore/coal emphasized.",
        "Resource node contract: 1 map tile, 256x256 canvas @2x, anchor bottom-center (0.5,0.9), harvest hang point (0.5,0.72).",
    ])})
    scene.join_meshes("Resources_Showcase")
    scene.render_scales(cam, "reference-resources-scene", samples=16)
    scene.collections["Resources_Showcase"].hide_render = True
    # 8 x 3 sheet
    cam2, sw2, sh2, coll2 = build_sheet(scene, "reference-resources-sheet.png", cell_w=230, cell_h=190, col_count=3, cols=STATES, margin_left=260, header_h=66, ppu=86.0,
        title="M8-02-0-E  RESOURCE NODES: 8 TYPES x 3 STATES (full / growing / depleted; 1 tile footprint, 256x256 @2x)")
    scene.join_meshes(coll2)
    scene.render(cam2, sw2, sh2, "reference-resources-sheet.png", samples=10)
    scene.collections[coll2].hide_render = True
    # minerals close-up 4 x 3
    cam3, sw3, sh3, coll3 = build_sheet(scene, "reference-resources-minerals.png", cell_w=270, cell_h=230, col_count=3, cols=STATES, margin_left=270, header_h=70, ppu=100.0,
        title="M8-02-0-E  MINERAL STYLE CLOSE-UP: stone / gold ore / iron ore / coal x 3 states (shape + material + colour, not colour-only)", only_minerals=True)
    scene.join_meshes(coll3)
    scene.render(cam3, sw3, sh3, "reference-resources-minerals.png", samples=12)
    scene.collections[coll3].hide_render = True
    # topdown 1-tile footprint + anchor/harvest markers
    coll4 = build_topdown(scene)
    amb = scene.world.node_tree.nodes["Ambient_Cool"]
    oldc = tuple(amb.inputs["Color"].default_value); olds = amb.inputs["Strength"].default_value
    amb.inputs["Color"].default_value = (1, 1, 1, 1); amb.inputs["Strength"].default_value = 0.9
    scene.sun.data.energy = 0.0
    bpy.context.view_layer.update()
    minx = miny = float("inf"); maxx = maxy = float("-inf")
    for obj in scene.collections[coll4].objects:
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            minx, maxx = min(minx, p.x), max(maxx, p.x)
            miny, maxy = min(miny, p.y), max(maxy, p.y)
    cx, cy = (minx + maxx) / 2.0, (miny + maxy) / 2.0
    cam4 = scene.topdown_camera("Cam_Resources_Topdown", (cx, cy), (maxx - minx) * 1.10)
    scene.join_meshes(coll4)
    scene.render(cam4, 1800, max(700, int(1800 * (maxy - miny) * 1.08 / ((maxx - minx) * 1.10))), "reference-resources-topdown.png", samples=8)
    amb.inputs["Color"].default_value = oldc; amb.inputs["Strength"].default_value = olds; scene.sun.data.energy = 3.8
    with open(os.path.join(HERE, "resources-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump({
            "issue": 206, "blender": rc.BLENDER_VERSION_TESTED,
            "states": ["full", "growing", "depleted"],
            "resources": [{"id": f"resource-{k.replace('_','-')}", "contentId": cid, "kind": k, "group": g, "canvas": [256, 256], "anchorNorm": [0.5, 0.9], "harvestHangNorm": [0.5, 0.72], "footprintTiles": [1, 1]} for k, _, cid, g in RESOURCES],
        }, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[resources] done")

if __name__ == "__main__":
    main()
