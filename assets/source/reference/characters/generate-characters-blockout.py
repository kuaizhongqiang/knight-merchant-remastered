#!/usr/bin/env python3
"""Issue #204 / M8-02-0-C: all 25 unit roles - reference mannequins & proportions."""
from __future__ import annotations
import json, math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402

DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
DIR_ANG = {"S": 0.0, "SE": 35.0, "E": 90.0, "NE": 145.0, "N": 180.0, "NW": 215.0, "W": 270.0, "SW": 325.0}
# angle used for static turn sheets (canonical 45deg steps)
DIR_ANGLE = {"S": 0.0, "SE": 45.0, "E": 90.0, "NE": 135.0, "N": 180.0, "NW": 225.0, "W": 270.0, "SW": 315.0}

ROLES = [
    # id, zh name, group, cfg
    ("carrier", "搬运工", "civilian", {"tunic": "cloth_yellow", "hat": "cap", "pack": True}),
    ("builder", "建筑工", "civilian", {"tunic": "cloth_green", "hat": "hood", "tool": "mallet", "apron": "leather"}),
    ("stonemason", "石匠", "civilian", {"tunic": "stone_warm", "hat": "cap", "tool": "hammer", "apron": "linen"}),
    ("woodcutter", "伐木工", "civilian", {"tunic": "cloth_green", "hat": "cap", "tool": "axe", "apron": "leather"}),
    ("carpenter", "木匠", "civilian", {"tunic": "cloth_yellow", "hat": "cap", "tool": "saw", "apron": "leather"}),
    ("farmer", "农夫", "civilian", {"tunic": "cloth_yellow", "hat": "straw", "tool": "sickle"}),
    ("baker", "面包师", "civilian", {"tunic": "linen", "hat": "baker", "apron": "linen", "tool": "basket"}),
    ("animal_breeder", "饲养员", "civilian", {"tunic": "cloth_green", "hat": "straw", "tool": "staff"}),
    ("butcher", "屠夫", "civilian", {"tunic": "cloth_red", "hat": "cap", "apron": "linen", "tool": "cleaver"}),
    ("fisherman", "渔夫", "civilian", {"tunic": "cloth_blue", "hat": "straw", "tool": "rod", "pack": True}),
    ("metallurgist", "冶炼工", "civilian", {"tunic": "cloth_red", "hat": "cap", "apron": "leather", "tool": "tongs"}),
    ("blacksmith", "铁匠", "civilian", {"tunic": "slate", "hat": "cap", "apron": "leather", "tool": "hammer"}),
    ("miner", "矿工", "civilian", {"tunic": "slate", "hat": "helmet", "tool": "pick", "apron": "leather"}),
    ("recruit", "新兵", "civilian", {"tunic": "linen", "hat": "none"}),
    ("militia", "民兵", "military", {"tunic": "cloth_green", "hat": "cap", "tool": "sword", "shield": True}),
    ("axe_fighter", "斧兵", "military", {"tunic": "cloth_red", "hat": "cap", "tool": "axe"}),
    ("sword_fighter", "剑士", "military", {"tunic": "cloth_blue", "hat": "helmet", "tool": "sword", "shield": True}),
    ("bowman", "长弓手", "military", {"tunic": "cloth_green", "hat": "hood", "tool": "bow"}),
    ("crossbowman", "弩手", "military", {"tunic": "cloth_blue", "hat": "cap", "tool": "crossbow"}),
    ("lance_carrier", "长矛兵", "military", {"tunic": "cloth_yellow", "hat": "helmet", "tool": "lance", "shield": True}),
    ("pikeman", "长枪兵", "military", {"tunic": "slate", "hat": "helmet", "tool": "pike"}),
    ("scout", "斥候", "military", {"tunic": "cloth_green", "hat": "cap", "mounted": True, "horse": "leather", "tool": "staff"}),
    ("knight", "骑士", "military", {"tunic": "cloth_blue", "hat": "helmet", "mounted": True, "horse": "cloth_red", "tool": "sword", "shield": True}),
    ("soldier", "士兵", "compat", {"tunic": "slate", "hat": "helmet", "tool": "spear", "shield": True}),
    ("archer", "通用弓手", "compat", {"tunic": "cloth_green", "hat": "hood", "tool": "bow"}),
]
UNIT_ID = {r[0]: "base:" + r[0] for r in ROLES}


def sheet_char_cell(scene, coll, role, cfg, cell_left, cell_top, cell_w, cell_h, sheet_w, sheet_h, ppu, angle, foot_offset=34, label=None, label_size=10.5):
    foot_u = cell_left + cell_w / 2.0
    foot_v = cell_top + cell_h - foot_offset
    foot_world = rc.sheet_pixel_to_world(foot_u, foot_v, sheet_w, sheet_h, ppu)
    # Shift model via parent empty so sheet layout does not depend on world ground plane
    root = rc.build_character(scene, coll, f"Sheet_{role}_{angle:.0f}_{int(cell_left)}_{int(cell_top)}", cfg, foot_world, angle, "A")
    # guide markers
    scene.flat_rect(coll, f"GuideFoot_{role}_{angle}_{cell_left}_{cell_top}", cell_left + 6, foot_v - 0.5, cell_w - 12, 1.0, sheet_w, sheet_h, ppu, "#2DD4BF", emission=3.0, depth=6.0)
    if label:
        scene.sheet_text(coll, f"SheetLabel_{role}_{angle}_{cell_left}_{cell_top}", label, cell_left + cell_w / 2.0, cell_top + cell_h - 14, sheet_w, sheet_h, ppu, label_size, "#F4F1E8")
    return root


def build_showcase(scene):
    coll = "Characters_Showcase"
    scene.collection(coll)
    # ground 16x12
    w, h = 16, 12
    base = scene.flat("#1B2024", emission=0.0, name="chbase")
    scene.box_grid("Ch_Base", coll, -0.2, w + 0.2, -0.2, h + 0.2, -0.16, -0.04, base)
    for ty in range(h):
        for tx in range(w):
            mat = scene.mat("grass" if (tx + ty) % 2 == 0 else "grass_dark")
            scene.box_grid(f"Ch_Tile_{tx}_{ty}", coll, tx + 0.03, tx + 0.97, ty + 0.03, ty + 0.97, -0.04, 0.0, mat)
    road = scene.mat("road")
    for tx in range(2, 14):
        scene.box_grid(f"Ch_Road_{tx}", coll, tx + 0.02, tx + 0.98, 6.02, 6.98, 0.0, 0.03, road)
    # reference buildings: warehouse 3x3 at (1,1), farm 4x3 at (10,1)
    rc.build_house(scene, coll, "Ch_Warehouse", 1, 1, 3, 3, 1.65, 2.15, "A", style="warehouse")
    rc.build_house(scene, coll, "Ch_Farm", 10, 1, 4, 3, 1.3, 1.75, "A", style="farm")
    # 25 units in three ranks south of road
    idx = 0
    for row in range(3):
        for col in range(9):
            if idx >= len(ROLES):
                break
            role, zh, group, cfg = ROLES[idx]
            gx = 0.8 + col * 1.45
            gy = 8.15 + row * 1.25
            rc.build_character(scene, coll, f"Unit_{role}", cfg, rc.grid_to_world(gx, gy, 0.04), 0.0, "A")
            idx += 1
    rc.build_tree(scene, coll, "Ch_Tree", rc.grid_to_world(15.0, 9.5, 0.0), 1.7, "A")
    return w, h


def sheet_setup(scene, name, sw, sh, ppu):
    scene.collection(name)
    cam = scene.sheet_camera(name, f"Cam_{name}", sw, sh, ppu)
    scene.sheet_text(name, f"Title_{name}", "M8-02-0-C  ALL 25 UNITS - PROPORTION / VIEW REFERENCE (body height 1.10 units = 172.4 px @2x; mounted canvas 256x384)", sw / 2, 26, sw, sh, ppu, 14, "#F4F1E8")
    return cam


def main():
    scene = rc.RefScene(HERE, style="A")
    # save clean showcase + 50/100/200 renders
    build_showcase(scene)
    bpy.context.view_layer.update()
    min_r = min_u = float("inf"); max_r = max_u = float("-inf")
    for obj in scene.collections["Characters_Showcase"].objects:
        if obj.type != "MESH": continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    width_w, height_w = max_r - min_r, max_u - min_u
    ortho = max(14.2, width_w * 1.10, height_w * 1.10 * 16.0 / 9.0)
    cam = scene.iso_camera("Cam_Characters_Showcase", target, ortho)
    scene.save_blend("characters-blockout.blend", extra_text={"README_characters.txt": "\n".join([
        "M8-02-0-C (#204) all 25 unit roles - static mannequins & proportions",
        f"Blender {rc.BLENDER_VERSION_TESTED}; body height 1.10 world units; head-body ~1:5.5; mounted knight/scout ~1.94 units",
        "Reference only (planned/sample); runtime unit animations are separate (#195/#199).",
    ])})
    scene.join_meshes("Characters_Showcase")
    scene.render_scales(cam, "reference-characters-all-scene", samples=16)
    scene.collections["Characters_Showcase"].hide_render = True

    # ---- Line-up sheet (25 units, 9 columns x 3 rows, names + heights) ----
    sw, sh, ppu = 1700, 1010, 140.0
    coll = "Lineup"
    cam_l = sheet_setup(scene, coll, sw, sh, ppu)
    cols, cell_w, cell_h, margin, header = 9, 184, 300, 20, 70
    for i, (role, zh, group, cfg) in enumerate(ROLES):
        r, c = i // cols, i % cols
        x = margin + c * cell_w
        y = header + r * cell_h
        label = f"{role}\n[{group}] {'mounted' if cfg.get('mounted') else 'foot 1.10u'}"
        sheet_char_cell(scene, coll, role, cfg, x, y, cell_w, cell_h, sw, sh, ppu, 0.0, foot_offset=44, label=label, label_size=9.5)
    # height ruler on left edge: 1.10 units = 1.10*PX_PER_UNIT_Z*ppu/PPU2 px
    unit_px = rc.PX_PER_UNIT_Z_2X * ppu / rc.PPU_2X
    r_x = 8
    base_y = header + cell_h - 44
    scene.flat_rect(coll, "RulerLine", r_x, base_y - unit_px, 2.0, unit_px, sw, sh, ppu, "#FFE066", emission=3.0, depth=6.1)
    for val in (0.0, 0.55, 1.10):
        yy = base_y - val * unit_px
        scene.flat_rect(coll, f"RulerTick_{val}", r_x, yy, 12, 1.5, sw, sh, ppu, "#FFE066", emission=3.0, depth=6.1)
    scene.sheet_text(coll, "RulerLabel", "1.10u\n172.4px\n@2x", 32, base_y - unit_px - 8, sw, sh, ppu, 8.5, "#FFE066")
    scene.join_meshes(coll)
    scene.render(cam_l, sw, sh, "reference-characters-lineup.png", samples=12)
    scene.collections[coll].hide_render = True

    # ---- Three-view sheets (front S / side E / back N), 5x5 cells ----
    for view, angle in (("front-S", 0.0), ("side-E", 90.0), ("back-N", 180.0)):
        cname = f"ThreeView_{view}"
        sw3, sh3, ppu3 = 1320, 1660, 128.0
        cam3 = sheet_setup(scene, cname, sw3, sh3, ppu3)
        margin3, header3 = 70, 58
        cell_w3, cell_h3 = 236, 316
        for i, (role, zh, group, cfg) in enumerate(ROLES):
            r, c = i // 5, i % 5
            x = margin3 + c * cell_w3
            y = header3 + r * cell_h3
            sheet_char_cell(scene, cname, role, cfg, x, y, cell_w3, cell_h3, sw3, sh3, ppu3, angle, foot_offset=38, label=f"{role} [{group}]", label_size=9.0)
        scene.join_meshes(cname)
        scene.render(cam3, sw3, sh3, f"reference-characters-three-view-{view}.png", samples=8)
        scene.collections[cname].hide_render = True

    # ---- 8-direction static turn sheets: 5 units per sheet (5 rows x 8 columns) ----
    for sheet_idx in range(5):
        cname = f"EightDir_{sheet_idx}"
        sw8, sh8, ppu8 = 1026, 840, 88.0
        cam8 = sheet_setup(scene, cname, sw8, sh8, ppu8)
        chips = ROLES[sheet_idx * 5:(sheet_idx + 1) * 5]
        header8, left8 = 56, 82
        row_h, col_w = 150, 114
        for j, d in enumerate(DIRS):
            scene.sheet_text(cname, f"DirHead_{sheet_idx}_{j}", d, left8 + j * col_w + col_w / 2, header8 - 14, sw8, sh8, ppu8, 11, "#F4F1E8")
        for r, (role, zh, group, cfg) in enumerate(chips):
            top = header8 + r * row_h
            scene.sheet_text(cname, f"RowLabel_{sheet_idx}_{r}", f"{role}\n[{group}]", left8 / 2, top + row_h / 2, sw8, sh8, ppu8, 8.5, "#F4F1E8")
            for j, d in enumerate(DIRS):
                left = left8 + j * col_w
                sheet_char_cell(scene, cname, role, cfg, left, top, col_w, row_h, sw8, sh8, ppu8, DIR_ANGLE[d], foot_offset=22)
        scene.join_meshes(cname)
        scene.render(cam8, sw8, sh8, f"reference-characters-8dir-{sheet_idx + 1}.png", samples=4)
        scene.collections[cname].hide_render = True

    # measurements
    unit_px = rc.PX_PER_UNIT_Z_2X
    meas = {"issue": 204, "blender": rc.BLENDER_VERSION_TESTED, "units": []}
    for role, zh, group, cfg in ROLES:
        mounted = bool(cfg.get("mounted"))
        frame = [256, 384] if mounted else [192, 256]
        anchor_px = [frame[0] * 0.5, frame[1] * 0.921875]
        mount_lift = 0.82 if mounted else 0.0
        body_top_px = (0.82 + 1.10 if mounted else 1.10) * rc.PX_PER_UNIT_Z_2X
        crown_y = anchor_px[1] - body_top_px
        carry_z = mount_lift + 0.72
        carry_y = anchor_px[1] - carry_z * rc.PX_PER_UNIT_Z_2X
        head_y = anchor_px[1] - (body_top_px + 15.6)
        meas["units"].append({
            "role": role, "contentId": UNIT_ID[role], "zh": zh, "group": group,
            "mounted": mounted, "equipmentOrTool": cfg.get("tool"), "bodyHeightUnits": 1.10,
            "riderOnMountTotalHeightUnits": round(0.82 + 1.10, 2) if mounted else 1.10,
            "canvas": frame, "anchorPx": [round(anchor_px[0], 2), round(anchor_px[1], 2)],
            "anchorNorm": [0.5, 0.921875],
            "carryPx": [round(anchor_px[0], 2), round(carry_y, 2)],
            "carryNorm": [0.5, round(carry_y / frame[1], 4)],
            "headPx": [round(anchor_px[0], 2), round(head_y, 2)],
            "headNorm": [0.5, round(head_y / frame[1], 4)],
            "crownPxY": round(crown_y, 2),
        })
    with open(os.path.join(HERE, "characters-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump(meas, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[characters] done 25 units")

if __name__ == "__main__":
    main()
