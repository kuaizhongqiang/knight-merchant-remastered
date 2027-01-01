#!/usr/bin/env python3
"""Issue #207 / M8-02-0-F: all 30 goods world sprites, stacking/piles and carry overlays."""
from __future__ import annotations
import json, math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.dirname(HERE)
sys.path.insert(0, REF)
import reference_common as rc  # noqa: E402

GOODS = [
    ("wood", "木材", "icon-log", "walk_booty"), ("stone", "石料", "icon-stone", "walk_booty2"),
    ("plank", "木板", "icon-plank", "walk_booty"), ("wheat", "小麦", "icon-wheat", "walk_booty2"),
    ("flour", "面粉", "icon-flour", "walk_booty2"), ("bread", "面包", "icon-bread", "walk_booty"),
    ("gold_ore", "金矿石", "icon-gold-ore", "walk_booty2"), ("gold", "金币", "icon-gold", "walk_booty"),
    ("iron_ore", "铁矿石", "icon-iron-ore", "walk_booty2"), ("iron", "铁锭", "icon-iron", "walk_booty2"),
    ("weapon", "武器", "icon-sword", "walk_booty"), ("coal", "煤", "icon-coal", "walk_booty2"),
    ("wine", "葡萄酒", "icon-wine", "walk_booty"), ("leather", "皮革", "icon-leather", "walk_booty"),
    ("sausage", "香肠", "icon-sausage", "walk_booty"), ("pig", "猪", "icon-pig", "walk_booty2"),
    ("skin", "生皮", "icon-skin", "walk_booty"), ("wooden_shield", "木盾", "icon-shield", "walk_booty"),
    ("long_shield", "长盾", "icon-shield", "walk_booty"), ("leather_armor", "皮甲", "icon-leather-armor", "walk_booty"),
    ("iron_armament", "铁甲", "icon-iron-armament", "walk_booty2"), ("handaxe", "手斧", "icon-axe", "walk_booty"),
    ("longsword", "长剑", "icon-sword", "walk_booty"), ("lance", "长矛", "icon-lance", "walk_booty"),
    ("pike", "长枪", "icon-pike", "walk_booty"), ("longbow", "长弓", "icon-bow", "walk_booty"),
    ("crossbow", "弩", "icon-crossbow", "walk_booty"), ("horse", "马", "icon-horse", "walk_booty2"),
    ("fish", "鱼", "icon-fish", "walk_booty"), ("grapes", "葡萄", "icon-grapes", "walk_booty"),
]
ASSET_ID = {k: "good-" + k.replace("_", "-") for k, *_ in GOODS}


def build_good(scene, coll, prefix, kind, base, variant="A", scale=1.0, stacked=False):
    if stacked:
        for i, (dx, dy, sc) in enumerate([(-0.24, -0.08, 0.82), (0.22, 0.04, 0.76), (0.0, 0.24, 0.68)]):
            build_good(scene, coll, f"{prefix}_S{i}", kind, base + Vector((dx * scale, dy * scale, 0)), variant, scale * sc, False)
        return
    s = scale
    def P(dx, dy, dz):
        return base + Vector((dx * s, dy * s, dz * s))
    def B(n, dx, dy, dz, sx, sy, sz, mat, rot=(0, 0, 0)):
        return scene.box(f"{prefix}_{n}", coll, P(dx, dy, dz), (sx * s, sy * s, sz * s), mat, rotation=rot)
    def C(n, dx, dy, dz, r, h, mat, v=10, rt=None, rot=(0, 0, 0)):
        return scene.cylinder(f"{prefix}_{n}", coll, P(dx, dy, dz), r * s, h * s, mat, vertices=v, radius_top=None if rt is None else rt * s, rotation=rot)
    def S(n, dx, dy, dz, r, mat, sc=(1, 1, 1), seg=9, ring=5, rot=(0, 0, 0)):
        return scene.sphere(f"{prefix}_{n}", coll, P(dx, dy, dz), r * s, mat, scale=(sc[0] * s, sc[1] * s, sc[2] * s), segments=seg, rings=ring, rotation=rot)
    wood_l = scene.mat("wood_light", variant); wood_d = scene.mat("wood_dark", variant); trunk = scene.mat("trunk", variant)
    stone = scene.mat("stone", variant); stone_w = scene.mat("stone_warm", variant); paper = scene.mat("paper", variant)
    linen = scene.mat("linen", variant); leather = scene.mat("leather", variant); metal = scene.mat("iron", variant)
    gold = scene.mat("gold", variant); gold_ore = scene.mat("gold_ore", variant); iron_ore = scene.mat("iron_ore", variant)
    coal = scene.mat("coal", variant); wheat = scene.mat("wheat", variant); bread = scene.mat("bread", variant)
    fish = scene.mat("fish", variant); grape = scene.mat("grapes", variant); red = scene.mat("cloth_red", variant)
    blue = scene.mat("cloth_blue", variant); green = scene.mat("cloth_green", variant); yellow = scene.mat("cloth_yellow", variant)
    skin_m = scene.mat("skin", variant)

    if kind == "wood":
        for i in range(3):
            C(f"Log{i}", -0.1 + i * 0.1, 0.05 * (i % 2), 0.12 + (i // 2) * 0.18, 0.09, 0.52, trunk, v=8, rot=(0, 1.5708, 0.1 * i))
        C("Cut", 0.22, 0.02, 0.12, 0.075, 0.015, wood_l, v=8, rot=(0, 1.5708, 0.1))
    elif kind == "stone":
        for i, (dx, dy, dz, r) in enumerate([(-0.12, 0.08, 0.14, 0.16), (0.13, 0.04, 0.12, 0.15), (0.0, -0.1, 0.1, 0.13)]):
            S(f"Rock{i}", dx, dy, dz, r, stone_w if i % 2 else stone, sc=(1.2, 0.9, 0.75), seg=8, ring=4)
    elif kind == "plank":
        for i in range(4):
            B(f"Plank{i}", -0.04 * (i % 2), 0.03 * (i - 1.5), 0.05 + i * 0.055, 0.54, 0.2, 0.045, wood_l, rot=(0, 0, 0.04 * (i % 2)))
    elif kind == "wheat":
        for i in range(9):
            C(f"Stalk{i}", -0.14 + i * 0.035, 0.05 - (i % 2) * 0.08, 0.2, 0.02, 0.4, wheat, v=5, rt=0.006, rot=(0.05 * (i - 4), 0, 0))
        C("Band", 0.0, 0.02, 0.2, 0.115, 0.055, leather, v=9)
    elif kind == "flour":
        S("Sack", 0, 0, 0.19, 0.19, linen, sc=(0.95, 0.85, 1.05), seg=10, ring=5)
        C("Tie", 0, 0, 0.36, 0.055, 0.07, leather, v=8)
        B("Patch", 0, -0.15, 0.18, 0.14, 0.02, 0.12, paper)
    elif kind == "bread":
        C("Basket", 0, 0, 0.09, 0.22, 0.18, leather, v=12, rt=0.27)
        for i in range(3):
            S(f"Loaf{i}", -0.1 + i * 0.1, 0.0, 0.22, 0.11, bread, sc=(1.1, 0.75, 0.75), seg=9, ring=5)
    elif kind == "gold_ore":
        for i, (dx, dy, dz, r) in enumerate([(-0.12, 0.06, 0.16, 0.17), (0.14, 0.02, 0.13, 0.14), (0.0, -0.08, 0.11, 0.12)]):
            S(f"Ore{i}", dx, dy, dz, r, stone, sc=(1.1, 0.9, 0.8), seg=8, ring=4)
        for i in range(4):
            S(f"Nugget{i}", -0.12 + i * 0.08, -0.06 + (i % 2) * 0.1, 0.22 + (i % 2) * 0.07, 0.045, gold, seg=7, ring=4)
    elif kind == "gold":
        for i in range(3):
            for j in range(2):
                C(f"Coin{i}{j}", -0.1 + i * 0.09, (j - 0.5) * 0.08, 0.03 + j * 0.03, 0.07, 0.025, gold, v=12)
        S("Pouch", 0.16, 0.06, 0.1, 0.12, leather, sc=(0.9, 0.8, 1.0), seg=9, ring=4)
        C("PouchTie", 0.16, 0.06, 0.22, 0.04, 0.05, gold, v=8)
    elif kind == "iron_ore":
        for i, (dx, dy, dz, r) in enumerate([(-0.13, 0.05, 0.15, 0.17), (0.13, 0.0, 0.12, 0.14), (0.0, -0.08, 0.1, 0.13)]):
            S(f"Ore{i}", dx, dy, dz, r, iron_ore, sc=(1.15, 0.9, 0.8), seg=8, ring=4)
        for i in range(3):
            B(f"Band{i}", -0.1 + i * 0.1, -0.05 + (i % 2) * 0.1, 0.2, 0.14, 0.06, 0.05, metal, rot=(0.3 * i, 0.4, 0.3))
    elif kind == "iron":
        for i in range(3):
            for j in range(2):
                B(f"Ingot{i}{j}", -0.16 + i * 0.14, (j - 0.5) * 0.13, 0.06 + j * 0.09, 0.2, 0.1, 0.07, metal, rot=(0, 0, 0.1 * (i % 2)))
    elif kind == "weapon":
        for i in range(3):
            C(f"Shaft{i}", -0.12 + i * 0.12, 0.02 * (i - 1), 0.26, 0.018, 0.52, wood_l, v=6)
            B(f"Blade{i}", -0.12 + i * 0.12, 0.02 * (i - 1), 0.5, 0.05, 0.02, 0.16, metal)
    elif kind == "coal":
        for i, (dx, dy, dz, r) in enumerate([(-0.12, 0.06, 0.13, 0.16), (0.14, 0.02, 0.11, 0.15), (0.0, -0.08, 0.1, 0.13), (0.0, 0.06, 0.25, 0.1)]):
            S(f"Coal{i}", dx, dy, dz, r, coal, sc=(1.1, 0.9, 0.8), seg=7, ring=4)
    elif kind == "wine":
        for i in range(3):
            C(f"Barrel{i}", -0.16 + i * 0.16, 0.02 * (i % 2), 0.18, 0.1, 0.34, leather if i != 1 else wood_d, v=10, rt=0.095)
            C(f"Hoop{i}", -0.16 + i * 0.16, 0.02 * (i % 2), 0.18, 0.104, 0.05, metal, v=10)
    elif kind == "leather":
        for i in range(3):
            C(f"Roll{i}", -0.12 + i * 0.11, 0.05 * (i % 2), 0.09 + (i // 2) * 0.14, 0.07, 0.34, leather, v=9, rot=(0, 1.5708, 0.15 * i))
            C(f"End{i}", 0.06 - 0.02 * i, 0.05 * (i % 2), 0.09 + (i // 2) * 0.14, 0.055, 0.02, wood_l, v=9, rot=(0, 1.5708, 0.15 * i))
    elif kind == "sausage":
        C("Board", 0, 0, 0.04, 0.22, 0.05, wood_l, v=10)
        for i in range(4):
            S(f"Sausage{i}", -0.12 + i * 0.08, 0.03 * (i % 2), 0.11, 0.07, red, sc=(1.4, 0.55, 0.55), seg=8, ring=4)
    elif kind == "pig":
        S("Body", 0, 0.02, 0.22, 0.22, skin_m, sc=(1.25, 0.85, 0.8), seg=10, ring=5)
        S("Head", -0.24, 0.0, 0.26, 0.13, skin_m, sc=(1.0, 0.9, 0.9), seg=9, ring=4)
        S("Snout", -0.35, 0.0, 0.22, 0.055, red, sc=(0.8, 1, 0.7), seg=7, ring=4)
        for i, (dx, dy) in enumerate([(-0.15, 0.13), (0.18, 0.13), (-0.15, -0.11), (0.18, -0.11)]):
            C(f"Leg{i}", dx, dy, 0.06, 0.045, 0.14, skin_m, v=7)
        C("Tail", 0.28, 0.02, 0.3, 0.02, 0.14, red, v=5, rot=(0, 0.9, 0))
    elif kind == "skin":
        for i in range(3):
            B(f"Hide{i}", -0.04 * i, 0.04 * (i % 2), 0.04 + i * 0.05, 0.5, 0.34, 0.04, leather, rot=(0, 0, 0.15 * i))
        B("Edge", 0.02, 0.02, 0.18, 0.34, 0.22, 0.035, skin_m)
    elif kind == "wooden_shield":
        for i in range(3):
            C(f"Shield{i}", -0.14 + i * 0.06, 0.09 * i, 0.18 + (i // 2) * 0.02, 0.15, 0.04, wood_l, v=16, rot=(1.45, 0, 0.2 * i))
            S(f"Boss{i}", -0.14 + i * 0.06, 0.09 * i - 0.03, 0.18 + (i // 2) * 0.02, 0.04, metal, sc=(1, 0.6, 1), seg=7, ring=4)
    elif kind == "long_shield":
        for i in range(2):
            B(f"Shield{i}", -0.1 + i * 0.16, 0.05 * i, 0.24, 0.16, 0.05, 0.46, wood_d if i else wood_l, rot=(0.15, 0, 0.1 * i))
            B(f"Stripe{i}", -0.1 + i * 0.16, 0.03 * i - 0.03, 0.24, 0.07, 0.035, 0.42, red if i == 0 else blue, rot=(0.15, 0, 0.1 * i))
    elif kind == "leather_armor":
        B("Stand", 0, 0, 0.24, 0.32, 0.06, 0.44, leather)
        for i in range(2):
            B(f"Shoulder{i}", -0.19 + i * 0.38, 0, 0.38, 0.18, 0.16, 0.08, leather, rot=(0, 0, 0))
        B("Belt", 0, -0.03, 0.2, 0.32, 0.05, 0.05, wood_d)
    elif kind == "iron_armament":
        S("Cuirass", 0, 0, 0.28, 0.19, metal, sc=(1.1, 0.8, 1.0), seg=10, ring=5)
        for i in range(2):
            B(f"Pauldron{i}", -0.2 + i * 0.4, 0, 0.4, 0.16, 0.18, 0.08, metal, rot=(0, 0, 0.2))
        S("Helm", 0.0, -0.12, 0.5, 0.12, metal, sc=(1, 1, 0.8), seg=10, ring=4)
    elif kind == "handaxe":
        for i in range(2):
            C(f"Handle{i}", -0.1 + i * 0.16, 0.02 * i, 0.22, 0.022, 0.42, wood_d, v=6, rot=(0, 0, 0.2))
            B(f"Head{i}", -0.13 + i * 0.16, 0.08, 0.38, 0.16, 0.06, 0.12, metal, rot=(0, 0, 0.2))
    elif kind == "longsword":
        for i in range(2):
            B(f"Blade{i}", -0.08 + i * 0.16, 0.0, 0.34, 0.045, 0.02, 0.5, metal, rot=(0.08, 0, 0.15 * i))
            B(f"Guard{i}", -0.08 + i * 0.16, 0.0, 0.1, 0.16, 0.05, 0.04, gold, rot=(0.08, 0, 0.15 * i))
            C(f"Grip{i}", -0.08 + i * 0.16, -0.035, 0.04, 0.025, 0.14, leather, v=6)
    elif kind in ("lance", "pike"):
        for i in range(2):
            C(f"Shaft{i}", -0.06 + i * 0.12, 0.02 * i, 0.43, 0.02, 0.82 if kind == "pike" else 0.7, wood_d, v=6, rot=(0.12, 0.08 * i, 0))
            C(f"Tip{i}", -0.06 + i * 0.12, 0.02 * i - 0.05, 0.88 if kind == "pike" else 0.82, 0.05, 0.14, metal, v=4, rt=0.0, rot=(0.12, 0.08 * i, 0))
    elif kind == "longbow":
        for i in range(2):
            C(f"Bow{i}", -0.1 + i * 0.18, 0.02 * i, 0.32, 0.026, 0.62, wood_l, v=7, rot=(0.1 * i, 0.0, 0.3 * i))
            C(f"String{i}", -0.1 + i * 0.18, -0.07 + 0.02 * i, 0.32, 0.008, 0.58, paper, v=4, rot=(0.1 * i, 0.0, 0.3 * i))
    elif kind == "crossbow":
        for i in range(2):
            B(f"Stock{i}", -0.06 + i * 0.14, 0, 0.2, 0.06, 0.42, 0.06, wood_d, rot=(0.15, 0, 0.1 * i))
            B(f"Prod{i}", -0.06 + i * 0.14, 0.04, 0.34, 0.38, 0.05, 0.05, wood_l, rot=(0, 0, 0.05 * i))
            B(f"String{i}", -0.06 + i * 0.14, 0.02, 0.34, 0.32, 0.012, 0.012, paper)
    elif kind == "horse":
        # compact original horse-good model (scaled to fit reference world sprite)
        S("Body", 0, 0.02, 0.24, 0.18, leather, sc=(0.7, 1.35, 0.8), seg=10, ring=5)
        S("Neck", 0, -0.2, 0.34, 0.12, leather, sc=(0.7, 1.0, 1.1), seg=9, ring=4, rot=(0.5, 0, 0))
        B("Head", 0, -0.34, 0.4, 0.1, 0.22, 0.13, leather, rot=(0.35, 0, 0))
        B("Mane", 0, -0.1, 0.42, 0.05, 0.25, 0.1, wood_d, rot=(0.45, 0, 0))
        for i, (dx, dy) in enumerate([(-0.11, -0.14), (0.11, -0.14), (-0.11, 0.16), (0.11, 0.16)]):
            C(f"Leg{i}", dx, dy, 0.11, 0.035, 0.22, leather, v=6)
        C("Tail", 0, 0.29, 0.24, 0.025, 0.26, wood_d, v=5, rot=(-0.6, 0, 0))
    elif kind == "fish":
        for i in range(3):
            S(f"Fish{i}", -0.12 + i * 0.12, 0.02 * (i % 2), 0.08 + (i % 2) * 0.08, 0.1, fish, sc=(1.7, 0.5, 0.45), seg=9, ring=4, rot=(0, 0, 0.3 * i))
            C(f"Tail{i}", -0.24 + i * 0.12, 0.02 * (i % 2), 0.08 + (i % 2) * 0.08, 0.06, 0.02, fish, v=3, rt=0.0, rot=(1.57, 0, 0.3))
        C("Tray", 0, 0, 0.03, 0.24, 0.04, wood_l, v=12)
    elif kind == "grapes":
        C("Basket", 0, 0, 0.08, 0.2, 0.16, wood_l, v=12, rt=0.24)
        for i in range(6):
            a = i * 1.05
            S(f"Grape{i}", math.cos(a) * 0.11, math.sin(a) * 0.08, 0.2 + (i % 2) * 0.04, 0.055, grape, seg=7, ring=4)
        S("Leaf", 0.06, 0.08, 0.27, 0.08, green, sc=(1.1, 0.8, 0.3), seg=7, ring=3)
    else:
        raise KeyError(kind)


def build_yard(scene, variant="A"):
    coll = "Goods_Yard"
    scene.collection(coll)
    W, H = 16, 12
    base = scene.flat("#1B2024", emission=0.0, name="yardbase")
    scene.box_grid("Yard_Base", coll, -0.2, W + 0.2, -0.2, H + 0.2, -0.16, -0.04, base)
    for ty in range(H):
        for tx in range(W):
            mat = scene.mat("grass" if (tx + ty) % 2 == 0 else "grass_dark", variant)
            if 1 <= tx <= 14 and ty >= 4 and ty <= 10:
                mat = scene.mat("road", variant)
            scene.box_grid(f"Yard_Tile_{tx}_{ty}", coll, tx + 0.03, tx + 0.97, ty + 0.03, ty + 0.97, -0.04, 0.0, mat)
    rc.build_house(scene, coll, "Yard_Warehouse", 1, 1, 3, 3, 1.75, 2.35, variant, style="warehouse")
    rc.build_house(scene, coll, "Yard_Farm", 11, 1, 4, 3, 1.3, 1.75, variant, style="farm")
    # all 30 goods arranged in the yard (5 rows x 6 cols on road/yard area)
    for i, (kind, zh, icon, pose) in enumerate(GOODS):
        r, c = i // 6, i % 6
        gx = 1.8 + c * 2.05
        gy = 4.3 + r * 1.35
        build_good(scene, coll, f"Yard_{kind}", kind, rc.grid_to_world(gx, gy, 0.04), variant, scale=0.9, stacked=(i % 2 == 0))
    cfg = {"tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap", "pack": False}
    rc.build_character(scene, coll, "Yard_Carrier", cfg, rc.grid_to_world(8.0, 3.6, 0.04), 30.0, variant)
    cfg2 = {"tunic": "cloth_green", "trousers": "slate", "role": "builder", "hat": "hood", "tool": "mallet"}
    rc.build_character(scene, coll, "Yard_Builder", cfg2, rc.grid_to_world(9.4, 3.6, 0.04), -15.0, variant)
    return W, H


def build_world_sheet(scene, variant="A"):
    coll = "Goods_World_Sheet"
    scene.collection(coll)
    ppu = rc.PPU_2X  # 1:1 at 2x source pixels
    cell_w, cell_h = 136, 160
    cols, rows = 6, 5
    margin_left, header = 150, 64
    sw = margin_left + cols * cell_w + 24
    sh = header + rows * cell_h + 18
    scene.flat_rect(coll, "WorldBg", 0, 0, sw, sh, sw, sh, ppu, "#232A30", emission=0.0, depth=-2.0)
    cam = scene.sheet_camera(coll, "Cam_Goods_World", sw, sh, ppu)
    scene.sheet_text(coll, "WorldTitle", "M8-02-0-F  ALL 30 GOODS - WORLD SPRITE MOCKUPS (128x128 @2x frame, world anchor 0.45,0.82; UI icon symbol shown)", sw / 2, 22, sw, sh, ppu, 11.5, "#F4F1E8")
    for i, (kind, zh, icon, pose) in enumerate(GOODS):
        r, c = i // cols, i % cols
        left = margin_left + c * cell_w
        top = header + r * cell_h
        frame_w = 128
        # draw 128x128 frame border and anchor cross
        fx = left + 4; fy = top + 4
        for u, v, w, h in ((fx, fy, frame_w, 1.5), (fx, fy + frame_w - 1.5, frame_w, 1.5), (fx, fy, 1.5, frame_w), (fx + frame_w - 1.5, fy, 1.5, frame_w)):
            scene.flat_rect(coll, f"WF_{kind}_{u}_{v}", u, v, w, h, sw, sh, ppu, "#4FD1FF", emission=2.2, depth=5.0)
        # anchors: world (0.45,0.82) of 128 frame, UI (0.5,0.5)
        au = fx + 0.45 * frame_w; av = fy + 0.82 * frame_w
        scene.flat_rect(coll, f"AnchorH_{kind}", au - 4, av - 0.5, 8, 1.0, sw, sh, ppu, "#FF5CC8", emission=3.0, depth=5.2)
        scene.flat_rect(coll, f"AnchorV_{kind}", au - 0.5, av - 4, 1.0, 8, sw, sh, ppu, "#FF5CC8", emission=3.0, depth=5.2)
        foot_world = rc.sheet_pixel_to_world(au, av, sw, sh, ppu)
        build_good(scene, coll, f"WS_{kind}", kind, foot_world, variant, scale=1.0)
        scene.sheet_text(coll, f"WLabel_{kind}", f"{kind} | {icon}\n{pose}", left + cell_w / 2, top + cell_h - 9, sw, sh, ppu, 8.2, "#F4F1E8")
    return cam, sw, sh, coll


def build_pile_sheet(scene, variant="A"):
    coll = "Goods_Pile_Sheet"
    scene.collection(coll)
    ppu = 125.0
    cell_w, cell_h = 224, 220
    cols, rows = 6, 5
    margin_left, header = 90, 70
    sw = margin_left + cols * cell_w + 24
    sh = header + rows * cell_h + 18
    scene.flat_rect(coll, "PileBg", 0, 0, sw, sh, sw, sh, ppu, "#232A30", emission=0.0, depth=-2.0)
    cam = scene.sheet_camera(coll, "Cam_Goods_Pile", sw, sh, ppu)
    scene.sheet_text(coll, "PileTitle", "M8-02-0-F  GOODS STACK / PILE SHEET - all 30 goods (single unit + grouped pile tier II/III; 1 cell = 128x128 @2x target, 50% readable)", sw / 2, 24, sw, sh, ppu, 12.5, "#F4F1E8")
    for i, (kind, zh, icon, pose) in enumerate(GOODS):
        r, c = i // cols, i % cols
        left = margin_left + c * cell_w
        top = header + r * cell_h
        fu = left + cell_w / 2.0
        fv = top + cell_h - 36
        # tile diamond base
        tw = math.sqrt(2.0) * ppu
        pts = [(fu, fv - tw / 4), (fu + tw / 2, fv), (fu, fv + tw / 4), (fu - tw / 2, fv)]
        world_pts = [rc.sheet_pixel_to_world(u, v, sw, sh, ppu) - rc.CAM_DIR * 0.5 for u, v in pts]
        scene.mesh_object(f"PileDia_{kind}", coll, world_pts, [(0, 1, 2, 3)], [scene.flat("#3B4D49", emission=0.9, name="pileda")])
        base_w = rc.sheet_pixel_to_world(fu, fv, sw, sh, ppu)
        build_good(scene, coll, f"Pile_{kind}", kind, base_w + Vector((0, 0, 0.0)), variant, scale=0.86, stacked=(i % 3 != 0))
        scene.sheet_text(coll, f"PLabel_{kind}", f"{kind} [{pose}]", fu, top + cell_h - 14, sw, sh, ppu, 8.8, "#F4F1E8")
        scene.sheet_text(coll, f"PIdx_{kind}", f"icon {icon}", fu, top + cell_h - 2, sw, sh, ppu, 7.5, "#B6C2C8")
    return cam, sw, sh, coll


def build_carry_sheet(scene, variant="A"):
    coll = "Goods_Carry_Sheet"
    scene.collection(coll)
    ppu = 96.0
    cell_w, cell_h = 168, 220
    cols, rows = 6, 5
    margin_left, header = 120, 72
    sw = margin_left + cols * cell_w + 24
    sh = header + rows * cell_h + 18
    scene.flat_rect(coll, "CarryBg", 0, 0, sw, sh, sw, sh, ppu, "#232A30", emission=0.0, depth=-2.0)
    cam = scene.sheet_camera(coll, "Cam_Goods_Carry", sw, sh, ppu)
    scene.sheet_text(coll, "CarryTitle", "M8-02-0-F  CARRIER CARRY OVERLAY - 30 goods at carry hang point (0.5,0.4810) on 192x256 rig; walk_booty / walk_booty2 mapping", sw / 2, 22, sw, sh, ppu, 11.5, "#F4F1E8")
    cfg = {"tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap", "pack": False}
    for i, (kind, zh, icon, pose) in enumerate(GOODS):
        r, c = i // cols, i % cols
        left = margin_left + c * cell_w
        top = header + r * cell_h
        fu = left + cell_w / 2.0
        fv = top + cell_h - 26
        foot_world = rc.sheet_pixel_to_world(fu, fv, sw, sh, ppu)
        rc.build_character(scene, coll, f"Carry_{kind}", cfg, foot_world, 0.0, variant)
        # overlay good at shoulder/back point: local back +Y 0.2, height 0.78 -> world offset
        good_base = foot_world + Vector((0.02, 0.2, 0.62))
        build_good(scene, coll, f"CarryG_{kind}", kind, good_base, variant, scale=0.52)
        # carry hang guide line at projected 0.72 units above foot
        gu = fu; gv = fv - 0.72 * rc.PX_PER_UNIT_Z_2X * ppu / rc.PPU_2X
        scene.flat_rect(coll, f"CarryGuide_{kind}", left + 8, gv - 0.5, cell_w - 16, 1.0, sw, sh, ppu, "#FBBF24", emission=3.0, depth=6.0)
        scene.sheet_text(coll, f"CLabel_{kind}", f"{kind}\n{pose}", fu, top + cell_h - 12, sw, sh, ppu, 8.6, "#F4F1E8")
    return cam, sw, sh, coll


def main():
    scene = rc.RefScene(HERE, style="A")
    build_yard(scene)
    bpy.context.view_layer.update()
    min_r = min_u = float("inf"); max_r = max_u = float("-inf")
    for obj in scene.collections["Goods_Yard"].objects:
        if obj.type != "MESH": continue
        for corner in obj.bound_box:
            p = obj.matrix_world @ Vector(corner)
            r, u = p.dot(rc.RIGHT), p.dot(rc.UP)
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_u, max_u = min(min_u, u), max(max_u, u)
    target = rc.RIGHT * ((min_r + max_r) / 2.0) + rc.UP * ((min_u + max_u) / 2.0)
    width_w, height_w = max_r - min_r, max_u - min_u
    ortho = max(14.2, width_w * 1.10, height_w * 1.10 * 16.0 / 9.0)
    cam = scene.iso_camera("Cam_Goods_Yard", target, ortho)
    scene.save_blend("goods-blockout.blend", extra_text={"README_goods.txt": "\n".join([
        "M8-02-0-F (#207) all 30 goods - world sprites, stack/piles, carry overlay reference",
        f"Blender {rc.BLENDER_VERSION_TESTED}; original 3D pile models; 128x128 @2x target frame, world anchor (0.45,0.82), UI icon centre (0.5,0.5).",
        "Carry overlay: 30 goods at carry hang point (96,123.1)/(0.5,0.4810) with walk_booty/walk_booty2 mapping; F-20 final review remains with style samples.",
    ])})
    scene.join_meshes("Goods_Yard")
    scene.render_scales(cam, "reference-goods-scene", samples=16)
    scene.collections["Goods_Yard"].hide_render = True
    cam2, sw2, sh2, coll2 = build_world_sheet(scene)
    scene.join_meshes(coll2)
    scene.render(cam2, sw2, sh2, "reference-goods-world-sheet.png", samples=10)
    scene.collections[coll2].hide_render = True
    cam3, sw3, sh3, coll3 = build_pile_sheet(scene)
    scene.join_meshes(coll3)
    scene.render(cam3, sw3, sh3, "reference-goods-piles-sheet.png", samples=10)
    scene.collections[coll3].hide_render = True
    cam4, sw4, sh4, coll4 = build_carry_sheet(scene)
    scene.join_meshes(coll4)
    scene.render(cam4, sw4, sh4, "reference-goods-carry-sheet.png", samples=8)
    with open(os.path.join(HERE, "goods-measurements.json"), "w", encoding="utf-8") as fh:
        json.dump({
            "issue": 207, "blender": rc.BLENDER_VERSION_TESTED,
            "worldSpriteCanvas": [128, 128], "worldAnchorNorm": [0.45, 0.82], "uiIconAnchorNorm": [0.5, 0.5],
            "goods": [{"contentId": "base:" + k, "assetId": ASSET_ID[k], "zh": zh, "icon": icon, "carryPose": pose, "stackTiers": ["single", "pile"]} for k, zh, icon, pose in GOODS],
            "f20Note": "30 goods world overlays feasible at 128x128/2x reference; keep WalkBooty/WalkBooty2 + overlay pending final M8-02 style sample approval.",
        }, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print("[goods] done 30 goods")

if __name__ == "__main__":
    main()
