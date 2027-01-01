#!/usr/bin/env python3
"""Issue #205 / M8-02-0-D: all terrain types, transitions and 3-state x 16-mask roads."""
from __future__ import annotations
import json, math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402

# Terrain specimens: key, label, content status
SPECIMENS = [
    ("grass_a", "grass a", "content base:grass"),
    ("grass_b", "grass b", "content base:grass"),
    ("grass_c", "grass c", "content base:grass"),
    ("grass_d", "grass d", "content base:grass"),
    ("rock_a", "rock a", "content base:rock"),
    ("rock_b", "rock b", "content base:rock"),
    ("water_p1", "water phase 1", "content base:water 4f"),
    ("water_p2", "water phase 2", "content base:water 4f"),
    ("water_p3", "water phase 3", "content base:water 4f"),
    ("water_p4", "water phase 4", "content base:water 4f"),
    ("forest_a", "forest a", "content base:forest"),
    ("forest_b", "forest b", "content base:forest"),
    ("wheat_field", "wheat field", "extension (F-11)"),
    ("plowed_soil", "plowed soil", "extension (F-11)"),
    ("shore_bank", "shore / river bank", "extension (F-11)"),
    ("hedge", "hedge", "extension (F-11)"),
    ("orchard", "orchard / vines", "extension (F-11)"),
    ("veg_patch", "vegetable patch", "extension (F-11)"),
    ("road_dirt", "rammed dirt road", "extension surface"),
    ("road_stone", "gravel / stone road", "extension surface"),
]

ROAD_STATES = [("complete", "COMPLETE"), ("constructing", "CONSTRUCTING"), ("planned", "PLANNED")]


def tile_box(scene, coll, name, gx, gy, mat, z0=-0.04, z1=0.0, inset=0.02):
    return scene.box_grid(name, coll, gx + inset, gx + 1 - inset, gy + inset, gy + 1 - inset, z0, z1, mat)


def put_tile_specimen(scene, coll, key, gx, gy, variant="A"):
    grass = scene.mat("grass", variant); grass_d = scene.mat("grass_dark", variant)
    rock = scene.mat("rock", variant); water = scene.mat("water", variant); forest = scene.mat("forest", variant)
    soil = scene.mat("soil", variant); straw = scene.mat("straw", variant); leaf = scene.mat("leaf", variant); leaf_d = scene.mat("leaf_dark", variant)
    road = scene.mat("road", variant); road_s = scene.mat("road_stone", variant)
    if key.startswith("grass_"):
        tile_box(scene, coll, f"T_{key}", gx, gy, grass if key in ("grass_a", "grass_c") else grass_d)
        # small low-contrast tufts / flowers
        n = {"grass_a": 3, "grass_b": 5, "grass_c": 4, "grass_d": 6}[key]
        for i in range(n):
            a = i * 2.1 + gx
            px = gx + 0.5 + math.cos(a) * (0.22 + (i % 3) * 0.08)
            py = gy + 0.5 + math.sin(a) * (0.22 + (i % 2) * 0.08)
            scene.cylinder(f"T_{key}_Tuft_{i}", coll, rc.grid_to_world(px, py, 0.05), 0.018, 0.11, leaf_d if i % 2 else leaf, vertices=4, radius_top=0.002)
            if key == "grass_d" and i == 0:
                scene.sphere(f"T_{key}_Flower", coll, rc.grid_to_world(px, py, 0.12), 0.03, scene.mat("cloth_yellow", variant), segments=6, rings=3)
    elif key.startswith("rock_"):
        tile_box(scene, coll, f"T_{key}", gx, gy, rock)
        for i, (dx, dy, r) in enumerate([(0.35, 0.4, 0.16), (0.65, 0.62, 0.11)] if key == "rock_a" else [(0.42, 0.55, 0.12), (0.7, 0.38, 0.09), (0.55, 0.7, 0.07)]):
            scene.sphere(f"T_{key}_Rock_{i}", coll, rc.grid_to_world(gx + dx, gy + dy, 0.07), r, scene.mat("stone_warm" if i % 2 else "stone", variant), scale=(1.2, 0.9, 0.65), segments=8, rings=4)
    elif key.startswith("water_"):
        # water surface slightly recessed; phase ripples/foam strips
        tile_box(scene, coll, f"T_{key}", gx, gy, scene.mat("stone_dark", variant), z0=-0.04, z1=-0.01)
        scene.box_grid(f"T_{key}_Water", coll, gx + 0.02, gx + 0.98, gy + 0.02, gy + 0.98, -0.01, 0.015, water)
        phase = int(key[-1])
        for i in range(4):
            yy = gy + 0.2 + ((i + phase) % 4) * 0.17
            scene.box_grid(f"T_{key}_Ripple_{i}", coll, gx + 0.18 + ((i + phase) % 2) * 0.08, gx + 0.78 - ((i + phase) % 2) * 0.08, yy, yy + 0.035, 0.015, 0.022, scene.mat("water_ink", variant))
    elif key.startswith("forest_"):
        tile_box(scene, coll, f"T_{key}", gx, gy, forest if key == "forest_a" else grass_d)
        for i, (dx, dy, h) in enumerate([(0.35, 0.4, 0.85), (0.68, 0.62, 0.65)] if key == "forest_a" else [(0.42, 0.6, 0.7), (0.68, 0.35, 0.55)]):
            rc.build_tree(scene, coll, f"T_{key}_Tree_{i}", rc.grid_to_world(gx + dx, gy + dy, 0.0), h, variant)
            scene.sphere(f"T_{key}_Bush_{i}", coll, rc.grid_to_world(gx + dx + 0.12, gy + dy + 0.2, 0.12), 0.14, leaf_d, scale=(1.2, 1, 0.7), segments=7, rings=4)
    elif key == "wheat_field":
        tile_box(scene, coll, f"T_{key}", gx, gy, soil)
        for i in range(14):
            px = gx + 0.2 + (i % 4) * 0.17
            py = gy + 0.22 + (i // 4) * 0.17
            scene.cylinder(f"T_{key}_Wheat_{i}", coll, rc.grid_to_world(px, py, 0.13), 0.025, 0.26, scene.mat("wheat", variant), vertices=5, radius_top=0.005)
    elif key == "plowed_soil":
        tile_box(scene, coll, f"T_{key}", gx, gy, soil)
        for i in range(5):
            yy = gy + 0.18 + i * 0.16
            scene.box_grid(f"T_{key}_Furrow_{i}", coll, gx + 0.12, gx + 0.88, yy, yy + 0.055, 0.0, 0.045, scene.mat("soil", variant))
    elif key == "shore_bank":
        tile_box(scene, coll, f"T_{key}", gx, gy, scene.mat("stone_warm", variant))
        scene.box_grid(f"T_{key}_Sand", coll, gx + 0.05, gx + 0.95, gy + 0.05, gy + 0.55, 0.0, 0.02, scene.mat("paper", variant))
        scene.box_grid(f"T_{key}_WaterEdge", coll, gx + 0.05, gx + 0.95, gy + 0.58, gy + 0.95, -0.01, 0.018, water)
        for i in range(6):
            scene.cylinder(f"T_{key}_Reed_{i}", coll, rc.grid_to_world(gx + 0.18 + i * 0.1, gy + 0.56, 0.16), 0.012, 0.34, straw, vertices=4, radius_top=0.002)
    elif key == "hedge":
        tile_box(scene, coll, f"T_{key}", gx, gy, grass)
        for i in range(4):
            scene.sphere(f"T_{key}_Bush_{i}", coll, rc.grid_to_world(gx + 0.18 + i * 0.21, gy + 0.5, 0.18), 0.18, leaf_d if i % 2 else leaf, scale=(1.1, 2.1, 0.85), segments=8, rings=4)
    elif key == "orchard":
        tile_box(scene, coll, f"T_{key}", gx, gy, grass_d)
        for i in range(3):
            rc.build_tree(scene, coll, f"T_{key}_Fruit_{i}", rc.grid_to_world(gx + 0.25 + i * 0.25, gy + 0.3 + (i % 2) * 0.4, 0.0), 0.55, variant, bush=True)
            scene.sphere(f"T_{key}_FruitDot_{i}", coll, rc.grid_to_world(gx + 0.25 + i * 0.25, gy + 0.3 + (i % 2) * 0.4, 0.28), 0.035, scene.mat("cloth_red", variant), segments=5, rings=3)
    elif key == "veg_patch":
        tile_box(scene, coll, f"T_{key}", gx, gy, soil)
        for i in range(9):
            px = gx + 0.22 + (i % 3) * 0.28
            py = gy + 0.22 + (i // 3) * 0.28
            scene.sphere(f"T_{key}_Veg_{i}", coll, rc.grid_to_world(px, py, 0.1), 0.08, leaf if i % 3 else leaf_d, scale=(1.1, 1.1, 0.7), segments=6, rings=3)
    elif key in ("road_dirt", "road_stone"):
        tile_box(scene, coll, f"T_{key}", gx, gy, road if key == "road_dirt" else road_s)
        for i in range(3):
            yy = gy + 0.25 + i * 0.2
            scene.box_grid(f"T_{key}_Rut_{i}", coll, gx + 0.15, gx + 0.85, yy, yy + 0.035, 0.0, 0.012, scene.mat("soil", variant))
        if key == "road_stone":
            for i in range(5):
                scene.box_grid(f"T_{key}_Cobble_{i}", coll, gx + 0.2 + (i % 3) * 0.23, gx + 0.36 + (i % 3) * 0.23, gy + 0.25 + (i // 3) * 0.35, gy + 0.36 + (i // 3) * 0.35, 0.0, 0.03, scene.mat("stone_warm", variant))


def road_strip(scene, coll, name, gx, gy, direction, width, mat, length=0.5, z=0.035, offset=0.0):
    # direction N/E/S/W from tile centre; length 0.5 reaches edge
    cx, cy = gx + 0.5, gy + 0.5
    w = width / 2.0
    if direction == "N":
        x0, x1, y0, y1 = cx - w, cx + w, cy - length, cy if length == 0.5 else cy - 0.5 + length
    elif direction == "S":
        x0, x1, y0, y1 = cx - w, cx + w, cy, cy + length
    elif direction == "E":
        x0, x1, y0, y1 = cx, cx + length, cy - w, cy + w
    else:
        x0, x1, y0, y1 = cx - length, cx, cy - w, cy + w
    if offset:
        if direction in ("N", "S"):
            x0 += offset; x1 += offset
        else:
            y0 += offset; y1 += offset
    return scene.box_grid(name, coll, x0, x1, y0, y1, z, z + 0.012, mat)


def draw_road_tile(scene, coll, prefix, gx, gy, mask, state, variant="A"):
    road = scene.mat("road", variant); road_s = scene.mat("road_stone", variant); soil = scene.mat("soil", variant)
    stone = scene.mat("stone_warm", variant); wood = scene.mat("wood_light", variant)
    bits = [("N", 1), ("E", 2), ("S", 4), ("W", 8)]
    if state == "planned":
        marker = scene.flat("#F0D77A", emission=1.4, name="plan")
        for d, bit in bits:
            if mask & bit:
                for k in range(3):
                    # dashed thin centre guide
                    cx, cy = gx + 0.5, gy + 0.5
                    t0 = 0.04 + k * 0.15
                    t1 = t0 + 0.09
                    if d == "N":
                        scene.box_grid(f"{prefix}_Plan_{d}_{k}", coll, cx - 0.02, cx + 0.02, cy - t1, cy - t0, 0.04, 0.05, marker)
                    elif d == "S":
                        scene.box_grid(f"{prefix}_Plan_{d}_{k}", coll, cx - 0.02, cx + 0.02, cy + t0, cy + t1, 0.04, 0.05, marker)
                    elif d == "E":
                        scene.box_grid(f"{prefix}_Plan_{d}_{k}", coll, cx + t0, cx + t1, cy - 0.02, cy + 0.02, 0.04, 0.05, marker)
                    else:
                        scene.box_grid(f"{prefix}_Plan_{d}_{k}", coll, cx - t1, cx - t0, cy - 0.02, cy + 0.02, 0.04, 0.05, marker)
        scene.box_grid(f"{prefix}_PlanHub", coll, gx + 0.44, gx + 0.56, gy + 0.44, gy + 0.56, 0.04, 0.05, marker)
        # corner stakes
        for sx, sy in ((gx + 0.08, gy + 0.08), (gx + 0.88, gy + 0.85)):
            scene.cylinder(f"{prefix}_Stake", coll, rc.grid_to_world(sx, sy, 0.1), 0.025, 0.2, wood, vertices=5)
    elif state == "constructing":
        for d, bit in bits:
            if mask & bit:
                road_strip(scene, coll, f"{prefix}_Con_{d}", gx, gy, d, 0.40, soil, length=0.32, z=0.035)
        scene.box_grid(f"{prefix}_ConHub", coll, gx + 0.32, gx + 0.68, gy + 0.32, gy + 0.68, 0.03, 0.045, soil)
        # stone piles / half laid slabs
        for i in range(3):
            ox = gx + 0.28 + (i % 2) * 0.38; oy = gy + 0.72 + (i // 2) * 0.08
            scene.box(f"{prefix}_Mat_{i}", coll, rc.grid_to_world(ox, oy, 0.05), (0.1, 0.08, 0.05), stone, rotation=(0, 0, i * 0.4))
    else:
        main = road_s if mask in (3, 6, 12, 9) else road
        for d, bit in bits:
            if mask & bit:
                road_strip(scene, coll, f"{prefix}_Done_{d}", gx, gy, d, 0.54, main, z=0.035)
                if d in ("N", "E", "S", "W"):
                    road_strip(scene, coll, f"{prefix}_Rut_{d}", gx, gy, d, 0.05, soil, z=0.048)
        scene.box_grid(f"{prefix}_DoneHub", coll, gx + 0.27, gx + 0.73, gy + 0.27, gy + 0.73, 0.03, 0.047, main)


def world_px(p, sw, sh, ppu):
    return sw / 2.0 + p.dot(rc.RIGHT) * ppu, sh / 2.0 - p.dot(rc.UP) * ppu


def move_temp_tile(scene, temp_coll, target_coll, u, v, sw, sh, ppu):
    p0 = rc.grid_to_world(0.5, 0.5, 0.0)
    want = rc.sheet_pixel_to_world(u, v, sw, sh, ppu)
    delta = rc.RIGHT * (want.dot(rc.RIGHT) - p0.dot(rc.RIGHT)) + rc.UP * (want.dot(rc.UP) - p0.dot(rc.UP))
    for obj in list(scene.collections[temp_coll].objects):
        obj.location = obj.location + delta
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        scene.collection(target_coll).objects.link(obj)
    bpy.data.collections.remove(scene.collections[temp_coll])


def build_tile_sheet(scene, variant="A"):
    coll = "TileSpecimens"
    scene.collection(coll)
    cols, rows = 5, 4
    cell_w, cell_h = 270, 198
    sw, sh, ppu = 1380, 70 + rows * cell_h + 20, 78.0
    scene.flat_rect(coll, "TilesBg", 0, 0, sw, sh, sw, sh, ppu, "#232A30", emission=0.0, depth=-3.0)
    scene.sheet_text(coll, "TilesTitle", "M8-02-0-D  TERRAIN & GROUND VARIANTS (existing content keys + documented F-11 visual extensions; 2:1 tiles 256x128 @2x)", sw / 2, 26, sw, sh, ppu, 13, "#F4F1E8")
    for i, (key, label, status) in enumerate(SPECIMENS):
        row, col = i // cols, i % cols
        left = 20 + col * cell_w
        top = 64 + row * cell_h
        u = left + cell_w / 2.0
        v = top + cell_h * 0.58
        temp = f"TmpTile_{i}"
        scene.collection(temp)
        put_tile_specimen(scene, temp, key, 0.0, 0.0, variant)
        move_temp_tile(scene, temp, coll, u, v, sw, sh, ppu)
        scene.sheet_text(coll, f"TileLabel_{key}", f"{label}  |  {status}", u, top + cell_h - 16, sw, sh, ppu, 9.8, "#F4F1E8")
    cam = scene.sheet_camera(coll, "Cam_Tiles", sw, sh, ppu)
    return cam, sw, sh


def build_road_sheet(scene, variant="A"):
    coll = "RoadMasks"
    scene.collection(coll)
    cols = 16
    cell_w, cell_h = 100, 176
    sw, sh, ppu = 1050 + 60, 66 + 3 * cell_h + 14, 58.0
    sw = 110 + cols * cell_w + 20
    scene.flat_rect(coll, "RoadsBg", 0, 0, sw, sh, sw, sh, ppu, "#232A30", emission=0.0, depth=-3.0)
    scene.sheet_text(coll, "RoadsTitle", "M8-02-0-D  ROAD AUTOTILE: 3 STATES x 16 MASKS (N=1 E=2 S=4 W=8; tab-style 4-way, diagonal staircase)", sw / 2, 24, sw, sh, ppu, 12.5, "#F4F1E8")
    for r, (state, label) in enumerate(ROAD_STATES):
        top = 62 + r * cell_h
        scene.sheet_text(coll, f"StateLabel_{r}", label, 56, top + cell_h * 0.5, sw, sh, ppu, 10.5, "#FFE066")
        for mask in range(16):
            left = 110 + mask * cell_w
            u = left + cell_w / 2.0
            v = top + cell_h * 0.56
            temp = f"TmpRoad_{r}_{mask}"
            scene.collection(temp)
            put_tile_specimen(scene, temp, "grass_a", 0.0, 0.0, variant)
            draw_road_tile(scene, temp, f"R_{r}_{mask}", 0.0, 0.0, mask, state, variant)
            move_temp_tile(scene, temp, coll, u, v, sw, sh, ppu)
            scene.sheet_text(coll, f"MaskHead_{r}_{mask}", str(mask), u, top + 14, sw, sh, ppu, 10.5, "#F4F1E8")
    cam = scene.sheet_camera(coll, "Cam_Roads", sw, sh, ppu)
    return cam, sw, sh


def build_showcase(scene, variant="A"):
    coll = "Terrain_Showcase"
    scene.collection(coll)
    W, H = 14, 12
    base = scene.flat("#1B2024", emission=0.0, name="terbase")
    scene.box_grid("Ter_Base", coll, -0.2, W + 0.2, -0.2, H + 0.2, -0.18, -0.045, base)
    grass = scene.mat("grass", variant); grass_d = scene.mat("grass_dark", variant)
    for ty in range(H):
        for tx in range(W):
            key = "grass"
            mat = grass if (tx + ty) % 2 == 0 else grass_d
            # zones
            if tx <= 2 and ty <= 2:
                mat = scene.mat("forest", variant); key = "forest"
            elif 5 <= tx <= 7 and ty <= 2:
                mat = scene.mat("rock", variant); key = "rock"
            elif tx >= 10 and ty <= 2:
                mat = scene.mat("water", variant); key = "water"
            elif tx >= 10 and ty == 3:
                mat = scene.mat("stone_warm", variant); key = "shore"
            elif 1 <= tx <= 5 and ty in (4, 5):
                mat = scene.mat("soil", variant); key = "wheat"
            elif 9 <= tx <= 11 and ty in (4, 5):
                mat = scene.mat("soil", variant); key = "plowed"
            elif ty == 7 and 1 <= tx <= 12:
                key = "road_complete"
            elif tx in (4, 5, 6, 7) and ty == 9:
                key = "road_constructing"
            elif tx in (2, 3, 4, 5) and ty == 10:
                key = "road_planned"
            elif tx >= 11 and ty in (8, 9):
                key = "veg"
            elif tx <= 2 and ty in (9, 10):
                key = "orchard"
            elif ty == 3 and 0 <= tx <= 4:
                key = "hedge"
            else:
                # subtle grass variation
                mat = [grass, grass_d, grass, grass_d, scene.mat("grass", variant)][(tx + ty) % 5]
            if key in ("road_complete", "road_constructing", "road_planned"):
                mat = scene.mat("road", variant)
            scene.box_grid(f"Ter_Tile_{tx}_{ty}", coll, tx + 0.02, tx + 0.98, ty + 0.02, ty + 0.98, -0.045, 0.0, mat)
            if key == "water":
                scene.box_grid(f"Ter_Water_{tx}_{ty}", coll, tx + 0.02, tx + 0.98, ty + 0.02, ty + 0.98, 0.0, 0.018, scene.mat("water", variant))
            elif key == "shore":
                scene.box_grid(f"Ter_Sand_{tx}_{ty}", coll, tx + 0.05, tx + 0.95, ty + 0.02, ty + 0.55, 0.0, 0.02, scene.mat("paper", variant))
                for i in range(4):
                    scene.cylinder(f"Ter_Reed_{tx}_{ty}_{i}", coll, rc.grid_to_world(tx + 0.2 + i * 0.18, ty + 0.5, 0.15), 0.013, 0.32, scene.mat("straw", variant), vertices=4, radius_top=0.002)
            elif key == "wheat":
                for i in range(12):
                    px = tx + 0.18 + (i % 4) * 0.16; py = ty + 0.2 + (i // 4) * 0.18
                    scene.cylinder(f"Ter_Wheat_{tx}_{ty}_{i}", coll, rc.grid_to_world(px, py, 0.12), 0.024, 0.24, scene.mat("wheat", variant), vertices=5, radius_top=0.005)
            elif key == "plowed":
                for i in range(4):
                    yy = ty + 0.17 + i * 0.18
                    scene.box_grid(f"Ter_Furrow_{tx}_{ty}_{i}", coll, tx + 0.1, tx + 0.9, yy, yy + 0.06, 0.0, 0.04, scene.mat("soil", variant))
            elif key == "veg":
                for i in range(6):
                    px = tx + 0.22 + (i % 3) * 0.26; py = ty + 0.25 + (i // 3) * 0.32
                    scene.sphere(f"Ter_Veg_{tx}_{ty}_{i}", coll, rc.grid_to_world(px, py, 0.08), 0.07, scene.mat("leaf", variant), scale=(1.1, 1.1, 0.7), segments=6, rings=3)
            elif key == "hedge":
                for i in range(3):
                    scene.sphere(f"Ter_Hedge_{tx}_{ty}_{i}", coll, rc.grid_to_world(tx + 0.2 + i * 0.25, ty + 0.5, 0.17), 0.17, scene.mat("leaf_dark", variant), scale=(1.1, 2.0, 0.85), segments=8, rings=4)
            elif key == "forest":
                if (tx + ty) % 2 == 0:
                    rc.build_tree(scene, coll, f"Ter_Tree_{tx}_{ty}", rc.grid_to_world(tx + 0.5, ty + 0.5, 0.0), 1.1 + 0.2 * ((tx + ty) % 3), variant)
                else:
                    scene.sphere(f"Ter_Bush_{tx}_{ty}", coll, rc.grid_to_world(tx + 0.5, ty + 0.55, 0.14), 0.18, scene.mat("leaf", variant), scale=(1.2, 1.0, 0.75), segments=8, rings=4)
            elif key == "rock":
                if (tx + ty) % 2 == 0:
                    scene.sphere(f"Ter_Rock_{tx}_{ty}", coll, rc.grid_to_world(tx + 0.5, ty + 0.55, 0.1), 0.22, scene.mat("stone", variant), scale=(1.2, 0.9, 0.65), segments=8, rings=4)
            elif key == "orchard":
                rc.build_tree(scene, coll, f"Ter_Fruit_{tx}_{ty}", rc.grid_to_world(tx + 0.5, ty + 0.5, 0.0), 0.55, variant, bush=True)
                scene.sphere(f"Ter_FruitDot_{tx}_{ty}", coll, rc.grid_to_world(tx + 0.5, ty + 0.45, 0.25), 0.04, scene.mat("cloth_red", variant), segments=5, rings=3)
    # road overlays using masks
    for tx in range(1, 13):
        mask = 8 if tx < 12 else 0
        mask |= 1 if tx == 7 else 0
        draw_road_tile(scene, coll, f"ShowRoadC_{tx}", tx, 7, 2 | 8 if tx == 7 else (1 | 2 | 4 | 8 if tx == 7 else 8), "complete", variant)
    draw_road_tile(scene, coll, "ShowRoadC_Full", 7, 7, 15, "complete", variant)
    for tx in range(4, 8):
        mask = 0
        if tx > 4: mask |= 8
        if tx < 7: mask |= 2
        draw_road_tile(scene, coll, f"ShowRoadCon_{tx}", tx, 9, mask, "constructing", variant)
    for tx in range(2, 6):
        mask = 0
        if tx > 2: mask |= 8
        if tx < 5: mask |= 2
        draw_road_tile(scene, coll, f"ShowRoadPlan_{tx}", tx, 10, mask, "planned", variant)
    # scale references
    cfg = {"tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap", "pack": True}
    rc.build_character(scene, coll, "Ter_Carrier", cfg, rc.grid_to_world(3.2, 6.4, 0.04), 35.0, variant)
    cfg2 = {"tunic": "cloth_green", "trousers": "slate", "role": "builder", "hat": "hood", "tool": "mallet"}
    rc.build_character(scene, coll, "Ter_Builder", cfg2, rc.grid_to_world(8.4, 6.4, 0.04), 0.0, variant)
    # extra tree/rock clusters on outer grass for life
    rc.build_tree(scene, coll, "Ter_TreeA", rc.grid_to_world(13.0, 6.0, 0.0), 1.5, variant)
    rc.build_tree(scene, coll, "Ter_TreeB", rc.grid_to_world(0.4, 11.0, 0.0), 1.4, variant)
    return W, H


def main():
    scene = rc.RefScene(HERE, style="A")
    # showcase first (save clean .blend)
    W, H = build_showcase(scene)
    bpy.context.view_layer.update()
    min_r = min_u = float("inf"); max_r = max_u = float("-inf")
    for obj in scene.collections["Terrain_Showcase"].objects:
        if obj.type != "MESH": continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    width_w, height_w = max_r - min_r, max_u - min_u
    ortho = max(14.2, width_w * 1.10, height_w * 1.10 * 16.0 / 9.0)
    cam = scene.iso_camera("Cam_Terrain_Showcase", target, ortho)
    scene.save_blend("terrain-blockout.blend", extra_text={"README_terrain.txt": "\n".join([
        "M8-02-0-D (#205) terrain / ground / road reference board",
        f"Blender {rc.BLENDER_VERSION_TESTED}; 4 content terrain keys (grass/rock/water/forest) + documented F-11 visual extensions + 3-state x 16-mask roads.",
        "Reference only (planned/sample); extension types have no src/content keys yet (F-11 pending).",
    ])})
    scene.join_meshes("Terrain_Showcase")
    scene.render_scales(cam, "reference-terrain-scene", samples=16)
    scene.collections["Terrain_Showcase"].hide_render = True
    # tile specimens sheet (add separate background collection and render with sheet camera)
    cam_t, sw, sh = build_tile_sheet(scene)
    scene.join_meshes("TileSpecimens")
    scene.render(cam_t, sw, sh, "reference-terrain-variants.png", samples=10)
    # hide previous collections for road sheet
    scene.collections["TileSpecimens"].hide_render = True
    cam_r, sw2, sh2 = build_road_sheet(scene)
    scene.join_meshes("RoadMasks")
    scene.render(cam_r, sw2, sh2, "reference-terrain-roads.png", samples=10)
    with open(os.path.join(HERE, "terrain-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump({
            "issue": 205, "blender": rc.BLENDER_VERSION_TESTED,
            "existingContentTerrains": [
                {"id": "base:grass", "variants": ["a", "b", "c", "d"], "walkable": True, "buildable": True, "tilePx2x": [256, 128]},
                {"id": "base:rock", "variants": ["a", "b"], "walkable": True, "buildable": True, "tilePx2x": [256, 128]},
                {"id": "base:water", "variants": ["p1", "p2", "p3", "p4"], "frames": 4, "walkable": False, "buildable": False, "tilePx2x": [256, 128]},
                {"id": "base:forest", "variants": ["a", "b"], "walkable": True, "buildable": False, "tilePx2x": [256, 128]},
            ],
            "documentedExtensionsNoContentKey": ["wheat_field", "plowed_soil", "shore_bank", "hedge", "orchard", "veg_patch", "road_dirt", "road_stone"],
            "roadStates": ["complete", "constructing", "planned"], "roadMasks": 16, "maskBits": {"N": 1, "E": 2, "S": 4, "W": 8},
            "tileUnit": "256x128 px @2x (128x64 @1x), anchor diamond centre (0.5,0.5)",
        }, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[terrain] done")

if __name__ == "__main__":
    main()
