#!/usr/bin/env python3
"""Issue #202 / M8-02-0-A: 28-building massing/occupancy reference package.

Footprint masks correspond to KaM Remake `HOUSE_DAT_X[*].PlanYX` (4x4 occupancy
grid, values 1=occupied cell, 2=door/entrance cell), recorded here as KMR
facts for reference calibration (not an original-game legal verification).
Runtime `src/content/buildings.ts` still uses legacy 2x2 placement; see docs.
"""
from __future__ import annotations
import json, math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402

# 4x4 KMR PlanYX masks (rows top->bottom, columns left->right; 2 = entrance/door cell)
KMR_MASKS = {
    "base:warehouse": [[0,0,0,0],[1,1,1,0],[1,1,1,0],[1,2,1,0]],
    "base:sawmill": [[0,0,0,0],[0,0,0,0],[1,1,1,1],[1,2,1,1]],
    "base:mill": [[0,0,0,0],[0,0,0,0],[0,1,1,1],[0,1,2,1]],
    "base:bakery": [[0,0,0,0],[0,1,1,1],[0,1,1,1],[0,1,1,2]],
    "base:woodcutter_hut": [[0,0,0,0],[0,0,0,0],[1,1,1,0],[1,1,2,0]],
    "base:farm": [[0,0,0,0],[1,1,1,1],[1,1,1,1],[1,2,1,1]],
    "base:quarry": [[0,0,0,0],[0,0,0,0],[0,1,1,1],[0,1,2,1]],
    "base:gold_mine": [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,1,2,0]],
    "base:school": [[0,0,0,0],[1,1,1,0],[1,1,1,0],[1,2,1,0]],
    "base:barracks": [[1,1,1,1],[1,1,1,1],[1,1,1,1],[1,2,1,1]],
    "base:canteen": [[0,0,0,0],[0,1,1,1],[1,1,1,1],[1,2,1,1]],
    "base:iron_smithy": [[0,0,0,0],[0,0,0,0],[1,1,1,1],[1,1,2,1]],
    "base:weapon_smithy": [[0,0,0,0],[0,0,0,0],[1,1,1,1],[1,2,1,1]],
    "base:coal_mine": [[0,0,0,0],[0,0,0,0],[1,1,1,0],[1,2,1,0]],
    "base:iron_mine": [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,1,2,1]],
    "base:fisherman_hut": [[0,0,0,0],[0,0,0,0],[0,1,1,0],[0,2,1,1]],
    "base:armor_smithy": [[0,0,0,0],[0,1,1,0],[1,1,1,1],[1,2,1,1]],
    "base:stables": [[0,0,0,0],[1,1,1,1],[1,1,1,1],[1,1,2,1]],
    "base:metallurgist_shop": [[0,0,0,0],[1,1,1,0],[1,1,1,0],[1,2,1,0]],
    "base:swine_farm": [[0,0,0,0],[0,1,1,1],[1,1,1,1],[1,1,1,2]],
    "base:watchtower": [[0,0,0,0],[0,0,0,0],[0,1,1,0],[0,1,2,0]],
    "base:weapons_workshop": [[0,0,0,0],[0,0,0,0],[1,1,1,1],[1,2,1,1]],
    "base:armory_workshop": [[0,0,0,0],[0,1,1,0],[0,1,1,1],[0,2,1,1]],
    "base:butchery": [[0,0,0,0],[0,1,1,0],[0,1,1,1],[0,1,1,2]],
    "base:tannery": [[0,0,0,0],[0,0,0,0],[0,1,1,1],[0,1,2,1]],
    "base:vineyard": [[0,0,0,0],[0,0,0,0],[0,1,1,1],[0,1,1,2]],
    # 我方原创建筑（无原版 PlanYX）：原创近似占格，待后续核验/调整
    "base:mint": [[0,0,0,0],[1,1,1,0],[1,1,1,0],[1,2,1,0]],
    "base:smelter": [[0,0,0,0],[0,0,0,0],[1,1,1,1],[1,2,1,1]],
}
LABELS = {
    "base:warehouse":"WAREHOUSE","base:sawmill":"SAWMILL","base:mill":"MILL","base:bakery":"BAKERY",
    "base:mint":"MINT (custom)","base:woodcutter_hut":"WOODCUTTER HUT","base:farm":"FARM","base:quarry":"QUARRY",
    "base:gold_mine":"GOLD MINE","base:school":"SCHOOL","base:smelter":"SMELTER (custom)","base:barracks":"BARRACKS",
    "base:canteen":"CANTEEN (INN)","base:iron_smithy":"IRON SMITHY","base:weapon_smithy":"WEAPON SMITHY",
    "base:coal_mine":"COAL MINE","base:iron_mine":"IRON MINE","base:fisherman_hut":"FISHERMAN HUT",
    "base:armor_smithy":"ARMOR SMITHY","base:stables":"STABLES","base:metallurgist_shop":"METALLURGIST",
    "base:swine_farm":"SWINE FARM","base:watchtower":"WATCHTOWER","base:weapons_workshop":"WEAPONS WORKSHOP",
    "base:armory_workshop":"ARMORY WORKSHOP","base:butchery":"BUTCHERY","base:tannery":"TANNERY","base:vineyard":"VINEYARD",
}
# normalized bbox footprint + door local coords, derived from KMR mask
def norm_footprint(mask):
    rows = [r for r in mask if any(v != 0 for v in r)]
    cols = [c for c in range(4) if any(row[c] != 0 for row in mask)]
    r0, r1 = min(i for i, r in enumerate(mask) if any(r)), max(i for i, r in enumerate(mask) if any(r))
    c0, c1 = min(cols), max(cols)
    cells = [[1 if mask[r][c] else 0 for c in range(c0, c1 + 1)] for r in range(r0, r1 + 1)]
    door = None
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            if mask[r][c] == 2:
                door = [c - c0, r - r0]
    return {"width": c1 - c0 + 1, "height": r1 - r0 + 1, "occupiedCells": sum(sum(r) for r in cells), "cells": cells, "doorCell": door, "kmrMask4x4": mask}

def footprint_table():
    out = {}
    for bid, mask in KMR_MASKS.items():
        fp = norm_footprint(mask)
        fp["label"] = LABELS[bid]
        fp["source"] = "KMR HOUSE_DAT_X.PlanYX (KMR fact, original legal verification pending)" if bid not in ("base:mint","base:smelter") else "custom original-design footprint (pending review)"
        out[bid] = fp
    return out

FOOT = footprint_table()

def add_building_props(scene, coll, bid, gx, gy, w, d, variant, door_col):
    # role-specific silhouette props
    porch_y = gy + d
    stone = scene.mat("stone", variant); wood = scene.mat("wood_light", variant)
    if bid in ("base:gold_mine","base:iron_mine","base:coal_mine","base:quarry"):
        kind = {"base:gold_mine":"gold_ore","base:iron_mine":"iron_ore","base:coal_mine":"coal","base:quarry":"stone"}[bid]
        rc.build_rock_pile(scene, coll, f"{bid}_RockA", rc.grid_to_world(gx + w * 0.68, gy + d * 0.55, 0.03), 0.62, variant, ore=True, kind=kind)
        rc.build_rock_pile(scene, coll, f"{bid}_RockB", rc.grid_to_world(gx + w * 0.35, gy + d * 0.78, 0.03), 0.40, variant, ore=True, kind=kind)
        # mine entrance timber frame
        ex = gx + 0.42; ey = gy + d * 0.55
        scene.box_grid(f"{bid}_MinePostA", coll, ex - 0.06, ex, ey - 0.06, ey, 0.0, 1.15, wood)
        scene.box_grid(f"{bid}_MinePostB", coll, ex + 0.66, ex + 0.72, ey - 0.06, ey, 0.0, 1.15, wood)
        scene.box_grid(f"{bid}_MineLintel", coll, ex - 0.12, ex + 0.84, ey - 0.08, ey + 0.04, 1.08, 1.25, wood)
    elif bid == "base:mill":
        # windmill sails mounted on roof ridge
        for i in range(4):
            ang = i * math.pi / 4
            scene.box(f"{bid}_Sail_{i}", coll, rc.grid_to_world(gx + w * 0.5, gy + d * 0.5, 2.35), (0.12, 0.9, 0.05), wood, rotation=(0, math.radians(45) + ang, 0))
    elif bid == "base:bakery":
        scene.sphere(f"{bid}_Oven", coll, rc.grid_to_world(gx + 0.6, gy + d + 0.25, 0.42), 0.42, stone, scale=(1, 1, 0.8), segments=10, rings=5)
        scene.box_grid(f"{bid}_OvenMouth", coll, gx + 0.46, gx + 0.74, gy + d + 0.48, gy + d + 0.60, 0.18, 0.46, scene.mat("ink", variant))
    elif bid == "base:mint" or bid == "base:metallurgist_shop":
        for i in range(3):
            scene.cylinder(f"{bid}_CoinStack_{i}", coll, rc.grid_to_world(gx + 0.5 + i * 0.22, gy + d + 0.3, 0.08), 0.11, 0.16, scene.mat("gold" if bid == "base:mint" else "iron_ore", variant), vertices=10)
    elif bid == "base:fisherman_hut":
        scene.box(f"{bid}_Boat", coll, rc.grid_to_world(gx + 1.6, gy + d + 0.5, 0.14), (0.42, 0.95, 0.18), wood, rotation=(0, 0, 0.3))
        scene.cylinder(f"{bid}_BoatMast", coll, rc.grid_to_world(gx + 1.6, gy + d + 0.5, 0.55), 0.025, 0.75, wood, vertices=5)
        for i in range(4):
            scene.box(f"{bid}_NetPost_{i}", coll, rc.grid_to_world(gx + 0.25 + i * 0.4, gy + d + 0.18, 0.28), (0.05, 0.05, 0.56), wood)
    elif bid == "base:stables":
        for i in range(4):
            scene.box(f"{bid}_FencePost_{i}", coll, rc.grid_to_world(gx + 0.25 + i * 0.5, gy + d + 0.16, 0.28), (0.06, 0.06, 0.56), wood)
        scene.box(f"{bid}_FenceRail", coll, rc.grid_to_world(gx + 1.0, gy + d + 0.16, 0.36), (1.6, 0.05, 0.08), wood)
        scene.cylinder(f"{bid}_HayA", coll, rc.grid_to_world(gx + w - 0.45, gy + d + 0.35, 0.26), 0.28, 0.52, scene.mat("thatch", variant), vertices=10, radius_top=0.26)
    elif bid == "base:swine_farm":
        mud = scene.mat("soil", variant)
        scene.box_grid(f"{bid}_Mud", coll, gx + 0.2, gx + w - 0.2, gy + d + 0.05, gy + d + 0.85, 0.0, 0.04, mud)
        for i, (dx, dy) in enumerate([(0.6,0.35),(1.3,0.5),(2.0,0.3)]):
            scene.sphere(f"{bid}_Pig_{i}", coll, rc.grid_to_world(gx + dx, gy + d + dy, 0.18), 0.16, scene.mat("cloth_red", variant), scale=(1.3,0.85,0.65), segments=9, rings=5)
    elif bid == "base:vineyard":
        for i in range(4):
            for j in range(2):
                px = gx + 0.35 + i * 0.6; py = gy + d + 0.25 + j * 0.4
                scene.cylinder(f"{bid}_VinePost_{i}_{j}", coll, rc.grid_to_world(px, py, 0.3), 0.025, 0.6, wood, vertices=5)
                scene.sphere(f"{bid}_Vine_{i}_{j}", coll, rc.grid_to_world(px, py, 0.52), 0.16, scene.mat("leaf_dark", variant), scale=(1, 1, 0.8), segments=8, rings=4)
    elif bid == "base:watchtower":
        # replace squat look with a tall stone tower: hide house roof feel by adding tower block and battlements
        scene.box_grid(f"{bid}_TowerBody", coll, gx + 0.3, gx + w - 0.3, gy + 0.3, gy + d - 0.3, 0.0, 3.0, stone)
        scene.box_grid(f"{bid}_TowerTop", coll, gx + 0.16, gx + w - 0.16, gy + 0.16, gy + d - 0.16, 2.85, 3.08, scene.mat("stone_warm", variant))
        for i in range(4):
            scene.box_grid(f"{bid}_Battlement_{i}", coll, gx + 0.18 + i * 0.43, gx + 0.38 + i * 0.43, gy + 0.16, gy + 0.34, 3.08, 3.3, stone)
        scene.box_grid(f"{bid}_Slit", coll, gx + 0.82, gx + 1.08, gy + 0.26, gy + 0.32, 1.6, 2.1, scene.mat("ink", variant))
    elif bid in ("base:barracks","base:school","base:canteen"):
        # banner / weapon rack / tables
        scene.cylinder(f"{bid}_BannerPole", coll, rc.grid_to_world(gx + w - 0.35, gy + d + 0.2, 0.7), 0.03, 1.4, wood, vertices=6)
        scene.box(f"{bid}_Banner", coll, rc.grid_to_world(gx + w - 0.05, gy + d + 0.2, 1.15), (0.5, 0.04, 0.45), scene.mat("cloth_red" if bid == "base:barracks" else "cloth_blue", variant))
        if bid == "base:barracks":
            for i in range(4):
                scene.cylinder(f"{bid}_SpearRack_{i}", coll, rc.grid_to_world(gx + 0.35 + i * 0.18, gy + d + 0.28, 0.55), 0.018, 1.1, wood, vertices=5)
        elif bid == "base:canteen":
            for i in range(3):
                scene.cylinder(f"{bid}_Barrel_{i}", coll, rc.grid_to_world(gx + 0.4 + i * 0.32, gy + d + 0.3, 0.22), 0.14, 0.44, scene.mat("leather", variant), vertices=10)
    elif bid == "base:woodcutter_hut":
        for i in range(4):
            scene.cylinder(f"{bid}_Log_{i}", coll, rc.grid_to_world(gx + 0.4 + (i % 2) * 0.22, gy + d + 0.28, 0.14 + (i // 2) * 0.22), 0.11, 0.75, scene.mat("trunk", variant), vertices=8, rotation=(math.radians(90), 0, 0))
    elif bid == "base:quarry":
        pass
    elif bid in ("base:iron_smithy","base:weapon_smithy","base:armor_smithy","base:weapons_workshop","base:armory_workshop","base:smelter"):
        for i in range(3):
            scene.cylinder(f"{bid}_Chimney_{i}", coll, rc.grid_to_world(gx + 0.55 + i * 0.65, gy + 0.5 + (i % 2) * 0.35, 2.35), 0.11, 0.9, stone, vertices=8)
        scene.box(f"{bid}_Anvil", coll, rc.grid_to_world(gx + w * 0.55, gy + d + 0.32, 0.26), (0.4, 0.24, 0.22), scene.mat("iron", variant))
        if "armor" in bid or "armory" in bid:
            for i in range(2):
                scene.box(f"{bid}_ArmorStand_{i}", coll, rc.grid_to_world(gx + 0.45 + i * 0.28, gy + d + 0.36, 0.55), (0.22, 0.06, 0.45), scene.mat("metal", variant))
        elif "weapon" in bid or "weapons" in bid:
            for i in range(3):
                scene.cylinder(f"{bid}_Sword_{i}", coll, rc.grid_to_world(gx + 0.45 + i * 0.18, gy + d + 0.34, 0.6), 0.018, 0.8, scene.mat("metal", variant), vertices=5)
    elif bid in ("base:butchery","base:tannery"):
        scene.box(f"{bid}_Table", coll, rc.grid_to_world(gx + 0.6, gy + d + 0.3, 0.28), (0.8, 0.35, 0.1), wood)
        for i in range(2):
            scene.box(f"{bid}_Hide_{i}", coll, rc.grid_to_world(gx + 0.45 + i * 0.4, gy + d + 0.3, 0.36), (0.26, 0.32, 0.04), scene.mat("leather", variant))

def build_one(scene, coll, bid, gx, gy, variant):
    fp = FOOT[bid]
    w, d = fp["width"], fp["height"]
    door = fp["doorCell"] or [max(0, w // 2), d - 1]
    # Roof/height profile by role
    if bid in ("base:warehouse",):
        eaves, ridge, style = 1.75, 2.35, "warehouse"
    elif bid == "base:barracks":
        eaves, ridge, style = 1.6, 2.05, "workshop"
    elif bid in ("base:school", "base:canteen", "base:stables", "base:farm"):
        eaves, ridge, style = 1.35, 1.85, "farm" if bid == "base:farm" else "house"
    elif bid in ("base:gold_mine", "base:iron_mine", "base:coal_mine", "base:quarry"):
        eaves, ridge, style = 0.95, 1.35, "workshop"
    elif bid in ("base:watchtower", "base:mill"):
        eaves, ridge, style = 1.5, 1.95, "workshop"
    else:
        eaves, ridge, style = 1.25, 1.7, "workshop"
    if bid in ("base:gold_mine","base:iron_mine"):
        eaves, ridge = 0.85, 1.2
    if bid == "base:watchtower":
        # custom tower only; use tiny low base to host door? build minimal base with no big roof
        pass
    if bid != "base:watchtower":
        rc.build_house(scene, coll, f"B_{bid.split(':')[1]}", gx, gy, w, d, eaves, ridge, variant, style=style)
    else:
        stone_w = scene.mat("stone_warm", variant); wood_w = scene.mat("wood_light", variant)
        scene.box_grid(f"{bid}_TowerBase", coll, gx + 0.15, gx + w - 0.15, gy + 0.15, gy + d - 0.15, 0.0, 0.5, stone_w)
        scene.box_grid(f"{bid}_TowerDoor", coll, gx + 0.78, gx + 1.22, gy + d - 0.18, gy + d - 0.1, 0.08, 0.95, wood_w)
    if bid == "base:mill":
        # replace roof? keep house + sails (sails are at z=2.35)
        pass
    add_building_props(scene, coll, bid, gx, gy, w, d, variant, door[0])
    # occupancy ground markers relative to actual mask (visual foot tiles)
    occ_mat = scene.flat("#4FD1FF", emission=1.4, name="occ")
    door_mat = scene.flat("#FFE066", emission=1.8, name="doorcell")
    for r in range(d):
        for c in range(w):
            if not fp["cells"][r][c]:
                continue
            mat = door_mat if [c, r] == door else occ_mat
            scene.box_grid(f"{bid}_Foot_{c}_{r}", coll, gx + c + 0.06, gx + c + 0.94, gy + r + 0.06, gy + r + 0.94, 0.0, 0.022, mat)
    return fp

def build_catalog_sheet(scene, variant, sheet_w=1640, sheet_h=2120, cols=4, rows=7, cell_w=395, cell_h=290, ppu=44.0):
    coll = "Catalog3D"
    scene.collection(coll)
    header = 86
    cam = scene.sheet_camera(coll, "Cam_Catalog", sheet_w, sheet_h, ppu)
    scene.sheet_text(coll, "CatalogTitle", "M8-02-0-A  ALL 28 BUILDINGS - FOOTPRINT / MASSING CATALOG (2:1 iso, original shaders; cyan=occupied, yellow=entrance/door cell)", sheet_w / 2, 32, sheet_w, sheet_h, ppu, 15, "#F4F1E8")
    scene.sheet_text(coll, "CatalogLegend", "Footprint masks: KMR HOUSE_DAT_X.PlanYX (KMR fact, original legal verification pending); custom mint/smelter = own-design pending review", sheet_w / 2, 62, sheet_w, sheet_h, ppu, 12, "#F4F1E8")
    order = list(FOOT.keys())
    for idx, bid in enumerate(order):
        row, col = idx // cols, idx % cols
        fp = FOOT[bid]
        w, d = fp["width"], fp["height"]
        cell_x = 20 + col * cell_w
        cell_top = header + row * cell_h
        # Build in local origin collection first via temp collection then move objects
        temp = f"Tmp_{idx}"
        scene.collection(temp)
        build_one(scene, temp, bid, 0.0, 0.0, variant)
        # target footprint centre pixel
        tx = cell_x + cell_w * 0.5
        ty = cell_top + cell_h * 0.47
        p_center = rc.grid_to_world(w / 2.0, d / 2.0, 0.0)
        cr, cu = p_center.dot(rc.RIGHT), p_center.dot(rc.UP)
        target = rc.sheet_pixel_to_world(tx, ty, sheet_w, sheet_h, ppu)
        delta = rc.RIGHT * (target.dot(rc.RIGHT) - cr) + rc.UP * (target.dot(rc.UP) - cu)
        for obj in list(scene.collections[temp].objects):
            obj.location = obj.location + delta
            for c in list(obj.users_collection):
                c.objects.unlink(obj)
            scene.collection(coll).objects.link(obj)
        bpy.data.collections.remove(scene.collections[temp])
        scene.sheet_text(coll, f"CatalogLabel_{idx}", f"{idx+1:02d} {fp['label']} | {w}x{d} bbox / {fp['occupiedCells']} cells | door {fp['doorCell']}\n{bid}", tx, cell_top + cell_h - 20, sheet_w, sheet_h, ppu, 10.5, "#F4F1E8")
    return cam

def build_topdown(scene, variant, cols=7, cell_w=6, cell_h=5, gap_x=1, gap_y=1):
    coll = "TopdownChart"
    scene.collection(coll)
    order = list(FOOT.keys())
    max_cols = cols
    grid_w = max_cols * cell_w + (max_cols - 1) * gap_x
    rows = math.ceil(len(order) / max_cols)
    grid_h = rows * cell_h + (rows - 1) * gap_y
    paper = scene.flat("#232A30", emission=0.0, name="tdpaper")
    scene.box_grid("TD_Base", coll, -1, grid_w + 1, -1.5, grid_h + 1, -0.2, -0.08, paper)
    occ = scene.flat("#4FD1FF", emission=1.3, name="tdocc")
    door = scene.flat("#FFE066", emission=1.8, name="tddoor")
    cell_dark = scene.flat("#2E4A55", emission=0.7, name="tdcell")
    label_mat = scene.flat("#F4F1E8", emission=2.2, name="tdtext")
    for idx, bid in enumerate(order):
        row, col = idx // cols, idx % cols
        fp = FOOT[bid]
        w, d = fp["width"], fp["height"]
        ox = col * (cell_w + gap_x) + 0.5
        oy = row * (cell_h + gap_y) + 1.25
        # draw a pale local grid box for all bbox cells and colored occupied cells
        for r in range(d):
            for c in range(w):
                is_occ = bool(fp["cells"][r][c])
                mat = occ if is_occ else cell_dark
                if fp["doorCell"] == [c, r]:
                    mat = door
                scene.mesh_object(f"TD_{bid}_{c}_{r}", coll, [
                    rc.grid_to_world(ox + c + 0.05, oy + r + 0.05, 0.02),
                    rc.grid_to_world(ox + c + 0.95, oy + r + 0.05, 0.02),
                    rc.grid_to_world(ox + c + 0.95, oy + r + 0.95, 0.02),
                    rc.grid_to_world(ox + c + 0.05, oy + r + 0.95, 0.02),
                ], [(0, 3, 2, 1)], [mat])
            # outline
        # label text lying flat on XY plane (north up)
        curve = bpy.data.curves.new(f"TDLabel_{idx}", type="FONT")
        curve.body = f"{idx+1:02d} {fp['label']}\n{w}x{d} bbox, {fp['occupiedCells']} cells"
        curve.align_x = "CENTER"; curve.align_y = "CENTER"; curve.size = 0.27
        obj = bpy.data.objects.new(f"TDLabel_{idx}", curve)
        scene.collection(coll).objects.link(obj)
        curve.materials.append(label_mat)
        obj.location = rc.grid_to_world(ox + w / 2.0, oy + d + 0.62, 0.1)
    # title text
    curve = bpy.data.curves.new("TDTitle", type="FONT")
    curve.body = "M8-02-0-A  TOP-DOWN OCCUPANCY / ENTRANCE CELL MAP  (1 cell = 1 tile; cyan = occupied, dark = bbox, yellow = KMR door cell)"
    curve.align_x = "LEFT"; curve.size = 0.36
    obj = bpy.data.objects.new("TDTitle", curve)
    scene.collection(coll).objects.link(obj)
    curve.materials.append(label_mat)
    obj.location = rc.grid_to_world(0.0, -0.65, 0.1)
    return grid_w, grid_h

def build_showcase(scene, variant):
    coll = "Showcase"
    scene.collection(coll)
    # 16 x 11 terrain + road grid
    w, h = 16, 11
    grass = scene.mat("grass", variant); grass_d = scene.mat("grass_dark", variant); road = scene.mat("road", variant); soil = scene.mat("soil", variant)
    paper = scene.flat("#1B2024", emission=0.0, name="showbase")
    scene.box_grid("Show_Base", coll, -0.2, w + 0.2, -0.2, h + 0.2, -0.16, -0.04, paper)
    for ty in range(h):
        for tx in range(w):
            mat = grass if (tx + ty) % 2 == 0 else grass_d
            if ty == 7:
                mat = road
            scene.box_grid(f"Show_Tile_{tx}_{ty}", coll, tx + 0.03, tx + 0.97, ty + 0.03, ty + 0.97, -0.04, 0.0, mat)
    for tx in range(6, 12):
        scene.box_grid(f"Show_Road_{tx}", coll, tx + 0.02, tx + 0.98, 7.02, 7.98, 0.0, 0.03, road)
    # place 8 representative buildings on real footprints
    layout = [
        ("base:warehouse", 1, 2), ("base:barracks", 5, 1), ("base:farm", 10, 1),
        ("base:school", 1, 8), ("base:sawmill", 5, 8), ("base:gold_mine", 10, 9),
        ("base:bakery", 11, 4), ("base:watchtower", 13, 8),
    ]
    for bid, gx, gy in layout:
        build_one(scene, coll, bid, gx, gy, variant)
    # road edge / goods crates maybe already in building props
    cfg = {"tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap", "pack": True}
    rc.build_character(scene, coll, "Show_Carrier", cfg, rc.grid_to_world(3.5, 7.5, 0.05), 30.0, variant)
    cfg2 = {"tunic": "cloth_blue", "trousers": "slate", "role": "soldier", "hat": "helmet", "tool": "spear", "shield": True}
    rc.build_character(scene, coll, "Show_Soldier", cfg2, rc.grid_to_world(8.0, 7.5, 0.05), -10.0, variant)
    rc.build_tree(scene, coll, "Show_Tree", rc.grid_to_world(15.2, 2.0, 0.0), 1.8, variant)
    rc.build_tree(scene, coll, "Show_Tree2", rc.grid_to_world(9.0, 10.2, 0.0), 1.6, variant)
    return w, h

def main():
    scene = rc.RefScene(HERE, style="A")
    # 1) topdown chart
    grid_w, grid_h = build_topdown(scene, "A")
    # hide 3D building collections temporarily not created yet; render topdown
    # use bright uniform flat ambient
    amb = scene.world.node_tree.nodes["Ambient_Cool"]
    old_col = tuple(amb.inputs["Color"].default_value); old_str = amb.inputs["Strength"].default_value
    amb.inputs["Color"].default_value = (1, 1, 1, 1); amb.inputs["Strength"].default_value = 0.9
    scene.sun.data.energy = 0.0
    # Compute exact XY bounds of TopdownChart for framing
    bpy.context.view_layer.update()
    minx = miny = float("inf"); maxx = maxy = float("-inf")
    for obj in scene.collections["TopdownChart"].objects:
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            minx, maxx = min(minx, p.x), max(maxx, p.x)
            miny, maxy = min(miny, p.y), max(maxy, p.y)
    cx = (minx + maxx) / 2.0; cy = (miny + maxy) / 2.0
    spanx = maxx - minx; spany = maxy - miny
    ortho_td = max(spanx * 1.06, spany * 1.06 * 2200.0 / 1500.0)
    cam_td = scene.topdown_camera("Cam_Topdown", (cx, cy), ortho_td)
    hpx = max(800, int(2200 * (ortho_td * 9.0 / 16.0) / ortho_td))
    hpx = int(2200 * spany * 1.06 / spanx) if spanx > 0 else 1500
    cam_td = scene.topdown_camera("Cam_Topdown", (cx, cy), spanx * 1.06)
    scene.join_meshes("TopdownChart")
    scene.render(cam_td, 2200, max(900, int(2200 * spany * 1.04 / spanx)), "reference-buildings-topdown.png", samples=10)
    # restore lighting
    amb.inputs["Color"].default_value = old_col; amb.inputs["Strength"].default_value = old_str
    scene.sun.data.energy = 3.8
    scene.collections["TopdownChart"].hide_render = True
    # 2) catalog sheet
    # Need separate sheet scene because topdown geometry at z0 would interfere; hide TopdownChart and build Catalog3D
    cam_cat = build_catalog_sheet(scene, "A")
    bpy.context.view_layer.update()
    scene.join_meshes("Catalog3D")
    scene.render(cam_cat, 1640, 2120, "reference-buildings-catalog.png", samples=10)
    scene.collections["Catalog3D"].hide_render = True
    # 3) showcase 50/100/200
    sw, sh = build_showcase(scene, "A")
    bpy.context.view_layer.update()
    # frame target: use scene bounds of Showcase collection
    min_r = min_u = float("inf"); max_r = max_u = float("-inf")
    for obj in scene.collections["Showcase"].objects:
        if obj.type != "MESH": continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    width_w = max_r - min_r; height_w = max_u - min_u
    ortho = max(14.2, width_w * 1.10, height_w * 1.10 * 16.0 / 9.0)
    cam_show = scene.iso_camera("Cam_Showcase", target, ortho)
    scene.join_meshes("Showcase")
    scene.save_blend("buildings-blockout.blend", extra_text={
        "README_buildings.txt": "\n".join([
            "M8-02-0-A (#202) 28-building massing/footprint reference",
            f"Blender {rc.BLENDER_VERSION_TESTED}; original geometry + style textures/nodes from reference_common / style-exploration",
            "Occupancy masks: KMR HOUSE_DAT_X.PlanYX (4x4, 1=cell, 2=door cell); KMR fact, original legal verification pending.",
            "Runtime src/content/buildings.ts still uses legacy 2x2 placement; see docs/plan/art-pipeline.md §4.2.",
        ]),
    })
    scene.render_scales(cam_show, "reference-buildings-scene", samples=14)
    with open(os.path.join(HERE, "buildings-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump({"issue": 202, "blender": rc.BLENDER_VERSION_TESTED, "footprints": FOOT}, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[buildings] done 28 footprints")

if __name__ == "__main__":
    main()
